-- ============================================================================
-- NEXCOLETAS 2.0 — MIGRATION 0008 (ETAPA C — LOGIN, CADASTRO, RBAC E RLS)
-- Endurecimento de Políticas Row Level Security (RLS), Proteção Contra
-- Escalonamento de Privilégios, Isolamento Multi-Perfil e Índices de Desempenho
-- Estratégia: 100% Idempotente e Não-Destrutiva (sem DROP TABLE/TRUNCATE)
-- Requer: Migrations 0001 a 0007 previamente aplicadas
-- ============================================================================

-- 1. Índices de desempenho para autenticação, RBAC, sessões e consultas por proprietário
CREATE INDEX IF NOT EXISTS idx_user_roles_user_active
  ON public.user_roles (user_id, is_active);

CREATE INDEX IF NOT EXISTS idx_user_sessions_user_last_seen
  ON public.user_sessions (user_id, last_seen_at DESC);

CREATE INDEX IF NOT EXISTS idx_business_accounts_owner_user_id
  ON public.business_accounts (owner_user_id);

CREATE INDEX IF NOT EXISTS idx_business_members_user_active
  ON public.business_members (user_id, is_active);

CREATE INDEX IF NOT EXISTS idx_business_members_business_id
  ON public.business_members (business_id);

CREATE INDEX IF NOT EXISTS idx_drivers_user_id
  ON public.drivers (user_id);

CREATE INDEX IF NOT EXISTS idx_affiliates_user_id
  ON public.affiliates (user_id);

CREATE INDEX IF NOT EXISTS idx_service_requests_customer_user_id
  ON public.service_requests (customer_user_id);

-- 2. Funções auxiliares SECURITY DEFINER (search_path fixo) para evitar recursão RLS (42P17)
CREATE OR REPLACE FUNCTION public.is_business_member(target_business_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.business_members bm
    WHERE bm.business_id = target_business_id
      AND bm.user_id = auth.uid()
      AND bm.is_active = TRUE
  );
$$;

CREATE OR REPLACE FUNCTION public.is_business_owner(target_business_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.business_accounts ba
    WHERE ba.id = target_business_id
      AND ba.owner_user_id = auth.uid()
  );
$$;

CREATE OR REPLACE FUNCTION public.is_driver_owner(target_driver_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.drivers d
    WHERE d.id = target_driver_id
      AND d.user_id = auth.uid()
  );
$$;

CREATE OR REPLACE FUNCTION public.is_affiliate_owner(target_affiliate_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.affiliates a
    WHERE a.id = target_affiliate_id
      AND a.user_id = auth.uid()
  );
$$;

CREATE OR REPLACE FUNCTION public.is_assigned_driver_for_service(target_service_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.service_assignments sa
    JOIN public.drivers d ON d.id = sa.driver_id
    WHERE sa.service_request_id = target_service_id
      AND sa.is_active = TRUE
      AND d.user_id = auth.uid()
  );
$$;

CREATE OR REPLACE FUNCTION public.can_access_support_conversation(target_conversation_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.support_conversations sc
    WHERE sc.id = target_conversation_id
      AND (
        sc.requester_user_id = auth.uid()
        OR public.is_staff(ARRAY['SUPERADMIN'::public.app_role, 'ADMIN'::public.app_role, 'SUPPORT'::public.app_role])
      )
  );
$$;

-- 3. Trigger anti-adulteração em public.profiles
-- Impede que usuário comum altere is_active ou email diretamente pelo PostgREST.
-- Operações administrativas do backend com service_role possuem auth.uid() IS NULL.
CREATE OR REPLACE FUNCTION public.prevent_profile_privilege_tampering()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NOT NULL THEN
    IF NEW.is_active IS DISTINCT FROM OLD.is_active THEN
      IF NOT public.is_staff(ARRAY['SUPERADMIN'::public.app_role, 'ADMIN'::public.app_role]) THEN
        RAISE EXCEPTION 'Acesso negado: apenas administradores podem alterar o status ativo do perfil.';
      END IF;
    END IF;

    IF NEW.email IS DISTINCT FROM OLD.email THEN
      IF NOT public.is_staff(ARRAY['SUPERADMIN'::public.app_role, 'ADMIN'::public.app_role]) THEN
        RAISE EXCEPTION 'Acesso negado: o e-mail do perfil deve ser alterado exclusivamente via fluxo oficial do Supabase Auth.';
      END IF;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_prevent_profile_privilege_tampering ON public.profiles;
CREATE TRIGGER trg_prevent_profile_privilege_tampering
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_profile_privilege_tampering();

-- 4. Endurecimento explícito de public.user_roles e public.role_permissions
-- Substitui política anterior sem WITH CHECK explícito para bloquear auto-escalonamento em INSERT/UPDATE/DELETE
DROP POLICY IF EXISTS "superadmin_manage_user_roles" ON public.user_roles;
DROP POLICY IF EXISTS user_roles_superadmin_manage ON public.user_roles;
CREATE POLICY user_roles_superadmin_manage ON public.user_roles
  FOR ALL
  TO authenticated
  USING (public.has_role('SUPERADMIN'::public.app_role))
  WITH CHECK (public.has_role('SUPERADMIN'::public.app_role));

DROP POLICY IF EXISTS role_permissions_authenticated_read ON public.role_permissions;
CREATE POLICY role_permissions_authenticated_read ON public.role_permissions
  FOR SELECT
  TO authenticated
  USING (TRUE);

DROP POLICY IF EXISTS role_permissions_superadmin_manage ON public.role_permissions;
CREATE POLICY role_permissions_superadmin_manage ON public.role_permissions
  FOR ALL
  TO authenticated
  USING (public.has_role('SUPERADMIN'::public.app_role))
  WITH CHECK (public.has_role('SUPERADMIN'::public.app_role));

-- 5. Isolamento de sessões (public.user_sessions)
DROP POLICY IF EXISTS user_sessions_owner_select ON public.user_sessions;
CREATE POLICY user_sessions_owner_select ON public.user_sessions
  FOR SELECT
  TO authenticated
  USING (
    auth.uid() = user_id
    OR public.is_staff(ARRAY['SUPERADMIN'::public.app_role, 'ADMIN'::public.app_role])
  );

-- 6. Isolamento de Operadores NexDriver (veículos, disponibilidade e preferências)
DROP POLICY IF EXISTS driver_vehicles_owner_select ON public.driver_vehicles;
CREATE POLICY driver_vehicles_owner_select ON public.driver_vehicles
  FOR SELECT
  TO authenticated
  USING (
    public.is_driver_owner(driver_id)
    OR public.is_staff(ARRAY['SUPERADMIN'::public.app_role, 'ADMIN'::public.app_role, 'OPERATIONAL'::public.app_role])
  );

DROP POLICY IF EXISTS driver_availability_owner_select ON public.driver_availability;
CREATE POLICY driver_availability_owner_select ON public.driver_availability
  FOR SELECT
  TO authenticated
  USING (
    public.is_driver_owner(driver_id)
    OR public.is_staff(ARRAY['SUPERADMIN'::public.app_role, 'ADMIN'::public.app_role, 'OPERATIONAL'::public.app_role])
  );

DROP POLICY IF EXISTS driver_preferences_owner_select ON public.driver_preferences;
CREATE POLICY driver_preferences_owner_select ON public.driver_preferences
  FOR SELECT
  TO authenticated
  USING (
    public.is_driver_owner(driver_id)
    OR public.is_staff(ARRAY['SUPERADMIN'::public.app_role, 'ADMIN'::public.app_role, 'OPERATIONAL'::public.app_role])
  );

-- 7. Isolamento de Empresas B2B (sem recursão RLS via funções SECURITY DEFINER)
DROP POLICY IF EXISTS business_accounts_owner_or_member_select ON public.business_accounts;
CREATE POLICY business_accounts_owner_or_member_select ON public.business_accounts
  FOR SELECT
  TO authenticated
  USING (
    owner_user_id = auth.uid()
    OR public.is_business_member(id)
    OR public.is_staff(ARRAY['SUPERADMIN'::public.app_role, 'ADMIN'::public.app_role, 'OPERATIONAL'::public.app_role, 'FINANCIAL'::public.app_role, 'SUPPORT'::public.app_role])
  );

DROP POLICY IF EXISTS business_members_self_or_owner_select ON public.business_members;
CREATE POLICY business_members_self_or_owner_select ON public.business_members
  FOR SELECT
  TO authenticated
  USING (
    user_id = auth.uid()
    OR public.is_business_owner(business_id)
    OR public.is_staff(ARRAY['SUPERADMIN'::public.app_role, 'ADMIN'::public.app_role])
  );

DROP POLICY IF EXISTS business_documents_owner_or_member_select ON public.business_documents;
CREATE POLICY business_documents_owner_or_member_select ON public.business_documents
  FOR SELECT
  TO authenticated
  USING (
    public.is_business_owner(business_id)
    OR public.is_business_member(business_id)
    OR public.is_staff(ARRAY['SUPERADMIN'::public.app_role, 'ADMIN'::public.app_role, 'OPERATIONAL'::public.app_role])
  );

DROP POLICY IF EXISTS business_pricing_owner_or_member_select ON public.business_pricing;
CREATE POLICY business_pricing_owner_or_member_select ON public.business_pricing
  FOR SELECT
  TO authenticated
  USING (
    public.is_business_owner(business_id)
    OR public.is_business_member(business_id)
    OR public.is_staff(ARRAY['SUPERADMIN'::public.app_role, 'ADMIN'::public.app_role, 'FINANCIAL'::public.app_role])
  );

-- 8. Isolamento de Afiliados NexPartners e seus dados financeiros (SUPPORT explicitamente excluído)
DROP POLICY IF EXISTS affiliates_owner_select ON public.affiliates;
CREATE POLICY affiliates_owner_select ON public.affiliates
  FOR SELECT
  TO authenticated
  USING (
    user_id = auth.uid()
    OR public.is_staff(ARRAY['SUPERADMIN'::public.app_role, 'ADMIN'::public.app_role, 'FINANCIAL'::public.app_role, 'ANALYST'::public.app_role])
  );

DROP POLICY IF EXISTS affiliate_referrals_owner_select ON public.affiliate_referrals;
CREATE POLICY affiliate_referrals_owner_select ON public.affiliate_referrals
  FOR SELECT
  TO authenticated
  USING (
    public.is_affiliate_owner(affiliate_id)
    OR public.is_staff(ARRAY['SUPERADMIN'::public.app_role, 'ADMIN'::public.app_role, 'FINANCIAL'::public.app_role, 'ANALYST'::public.app_role])
  );

DROP POLICY IF EXISTS affiliate_conversions_owner_select ON public.affiliate_conversions;
CREATE POLICY affiliate_conversions_owner_select ON public.affiliate_conversions
  FOR SELECT
  TO authenticated
  USING (
    public.is_affiliate_owner(affiliate_id)
    OR public.is_staff(ARRAY['SUPERADMIN'::public.app_role, 'ADMIN'::public.app_role, 'FINANCIAL'::public.app_role, 'ANALYST'::public.app_role])
  );

DROP POLICY IF EXISTS affiliate_commissions_owner_select ON public.affiliate_commissions;
CREATE POLICY affiliate_commissions_owner_select ON public.affiliate_commissions
  FOR SELECT
  TO authenticated
  USING (
    public.is_affiliate_owner(affiliate_id)
    OR public.is_staff(ARRAY['SUPERADMIN'::public.app_role, 'FINANCIAL'::public.app_role, 'ANALYST'::public.app_role])
  );

DROP POLICY IF EXISTS affiliate_payout_requests_owner_select ON public.affiliate_payout_requests;
CREATE POLICY affiliate_payout_requests_owner_select ON public.affiliate_payout_requests
  FOR SELECT
  TO authenticated
  USING (
    public.is_affiliate_owner(affiliate_id)
    OR public.is_staff(ARRAY['SUPERADMIN'::public.app_role, 'FINANCIAL'::public.app_role])
  );

-- 9. Isolamento de Coletas (service_requests e service_items)
DROP POLICY IF EXISTS service_requests_participant_select ON public.service_requests;
CREATE POLICY service_requests_participant_select ON public.service_requests
  FOR SELECT
  TO authenticated
  USING (
    customer_user_id = auth.uid()
    OR (business_id IS NOT NULL AND (public.is_business_owner(business_id) OR public.is_business_member(business_id)))
    OR public.is_assigned_driver_for_service(id)
    OR public.is_staff(ARRAY['SUPERADMIN'::public.app_role, 'ADMIN'::public.app_role, 'OPERATIONAL'::public.app_role, 'SUPPORT'::public.app_role, 'FINANCIAL'::public.app_role])
  );

DROP POLICY IF EXISTS service_items_participant_select ON public.service_items;
CREATE POLICY service_items_participant_select ON public.service_items
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.service_requests sr
      WHERE sr.id = service_items.service_request_id
        AND (
          sr.customer_user_id = auth.uid()
          OR (sr.business_id IS NOT NULL AND (public.is_business_owner(sr.business_id) OR public.is_business_member(sr.business_id)))
          OR public.is_assigned_driver_for_service(sr.id)
          OR public.is_staff(ARRAY['SUPERADMIN'::public.app_role, 'ADMIN'::public.app_role, 'OPERATIONAL'::public.app_role, 'SUPPORT'::public.app_role])
        )
    )
  );

-- 10. Isolamento e limites do NexSupport (Equipe SUPPORT acessa suporte sem acessar financeiro/admin/roles)
DROP POLICY IF EXISTS support_departments_authenticated_read ON public.support_departments;
CREATE POLICY support_departments_authenticated_read ON public.support_departments
  FOR SELECT
  TO authenticated
  USING (TRUE);

DROP POLICY IF EXISTS support_conversations_participant_select ON public.support_conversations;
CREATE POLICY support_conversations_participant_select ON public.support_conversations
  FOR SELECT
  TO authenticated
  USING (
    requester_user_id = auth.uid()
    OR public.is_staff(ARRAY['SUPERADMIN'::public.app_role, 'ADMIN'::public.app_role, 'SUPPORT'::public.app_role])
  );

DROP POLICY IF EXISTS support_messages_participant_select ON public.support_messages;
CREATE POLICY support_messages_participant_select ON public.support_messages
  FOR SELECT
  TO authenticated
  USING (public.can_access_support_conversation(conversation_id));
