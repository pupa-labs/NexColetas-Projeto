-- ============================================================================
-- NEXCOLETAS 2.0 — MIGRATION 0007: ROW LEVEL SECURITY (RLS) E STORAGE POLICIES
-- Fase 01 — Fundação | Sem uso indiscriminado de FORCE ROW LEVEL SECURITY
-- ============================================================================

-- 1. Funções Auxiliares Seguras (SECURITY DEFINER com search_path fixo)
CREATE OR REPLACE FUNCTION public.has_role(target_role public.app_role)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = auth.uid()
      AND role = target_role
      AND is_active = TRUE
  );
$$;

CREATE OR REPLACE FUNCTION public.is_staff(allowed_roles public.app_role[])
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = auth.uid()
      AND role = ANY(allowed_roles)
      AND is_active = TRUE
  );
$$;

-- 2. Ativar RLS em todas as tabelas do domínio público (sem FORCE RLS indiscriminado)
DO $$
DECLARE
  t TEXT;
BEGIN
  FOR t IN
    SELECT tablename
    FROM pg_tables
    WHERE schemaname = 'public'
  LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY;', t);
  END LOOP;
END $$;

-- 3. Políticas de Regiões, Categorias e Precificação (Leitura Pública/Autenticada, Escrita Admin)
DROP POLICY IF EXISTS "public_read_operational_bases" ON public.operational_bases;
CREATE POLICY "public_read_operational_bases" ON public.operational_bases
  FOR SELECT USING (TRUE);

DROP POLICY IF EXISTS "admin_manage_operational_bases" ON public.operational_bases;
CREATE POLICY "admin_manage_operational_bases" ON public.operational_bases
  FOR ALL USING (public.is_staff(ARRAY['SUPERADMIN'::public.app_role, 'ADMIN'::public.app_role]));

DROP POLICY IF EXISTS "public_read_covered_municipalities" ON public.covered_municipalities;
CREATE POLICY "public_read_covered_municipalities" ON public.covered_municipalities
  FOR SELECT USING (TRUE);

DROP POLICY IF EXISTS "public_read_service_categories" ON public.service_categories;
CREATE POLICY "public_read_service_categories" ON public.service_categories
  FOR SELECT USING (TRUE);

DROP POLICY IF EXISTS "public_read_pricing_versions" ON public.pricing_versions;
CREATE POLICY "public_read_pricing_versions" ON public.pricing_versions
  FOR SELECT USING (TRUE);

-- 4. Políticas de Perfis, Roles e Endereços (Impedir Escalonamento de Privilégios)
DROP POLICY IF EXISTS "users_read_own_profile" ON public.profiles;
CREATE POLICY "users_read_own_profile" ON public.profiles
  FOR SELECT USING (
    auth.uid() = id
    OR public.is_staff(ARRAY['SUPERADMIN'::public.app_role, 'ADMIN'::public.app_role, 'OPERATIONAL'::public.app_role, 'SUPPORT'::public.app_role, 'FINANCIAL'::public.app_role])
  );

DROP POLICY IF EXISTS "users_update_own_profile" ON public.profiles;
CREATE POLICY "users_update_own_profile" ON public.profiles
  FOR UPDATE USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- Em user_roles: Usuário pode APENAS consultar suas próprias roles. NUNCA inserir/editar pelo frontend.
DROP POLICY IF EXISTS "users_read_own_roles" ON public.user_roles;
CREATE POLICY "users_read_own_roles" ON public.user_roles
  FOR SELECT USING (
    auth.uid() = user_id
    OR public.is_staff(ARRAY['SUPERADMIN'::public.app_role, 'ADMIN'::public.app_role])
  );

DROP POLICY IF EXISTS "superadmin_manage_user_roles" ON public.user_roles;
CREATE POLICY "superadmin_manage_user_roles" ON public.user_roles
  FOR ALL USING (public.is_staff(ARRAY['SUPERADMIN'::public.app_role]));

DROP POLICY IF EXISTS "users_manage_own_addresses" ON public.user_addresses;
CREATE POLICY "users_manage_own_addresses" ON public.user_addresses
  FOR ALL USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- 5. Políticas de Clientes e Operadores (NexDriver)
DROP POLICY IF EXISTS "customers_read_own" ON public.customers;
CREATE POLICY "customers_read_own" ON public.customers
  FOR SELECT USING (
    auth.uid() = user_id
    OR public.is_staff(ARRAY['SUPERADMIN'::public.app_role, 'ADMIN'::public.app_role, 'OPERATIONAL'::public.app_role, 'SUPPORT'::public.app_role])
  );

DROP POLICY IF EXISTS "drivers_read_own" ON public.drivers;
CREATE POLICY "drivers_read_own" ON public.drivers
  FOR SELECT USING (
    auth.uid() = user_id
    OR public.is_staff(ARRAY['SUPERADMIN'::public.app_role, 'ADMIN'::public.app_role, 'OPERATIONAL'::public.app_role, 'FINANCIAL'::public.app_role])
  );

DROP POLICY IF EXISTS "driver_documents_owner_select" ON public.driver_documents;
CREATE POLICY "driver_documents_owner_select" ON public.driver_documents
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.drivers d WHERE d.id = driver_documents.driver_id AND d.user_id = auth.uid())
    OR public.is_staff(ARRAY['SUPERADMIN'::public.app_role, 'ADMIN'::public.app_role, 'OPERATIONAL'::public.app_role])
  );

-- 6. Políticas do Sistema Financeiro NexPay (ESTRITAMENTE SOMENTE-LEITURA PARA FRONTEND)
-- Regra Inegociável: Nenhuma escrita financeira direta pelo cliente autenticado.
DROP POLICY IF EXISTS "wallets_owner_read_only" ON public.wallets;
CREATE POLICY "wallets_owner_read_only" ON public.wallets
  FOR SELECT USING (
    (owner_user_id = auth.uid() AND wallet_type IN ('NEXDRIVER', 'NEXPARTNER'))
    OR public.is_staff(ARRAY['SUPERADMIN'::public.app_role, 'FINANCIAL'::public.app_role])
  );

DROP POLICY IF EXISTS "wallet_transactions_owner_read_only" ON public.wallet_transactions;
CREATE POLICY "wallet_transactions_owner_read_only" ON public.wallet_transactions
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.wallets w WHERE w.id = wallet_transactions.wallet_id AND w.owner_user_id = auth.uid())
    OR public.is_staff(ARRAY['SUPERADMIN'::public.app_role, 'FINANCIAL'::public.app_role])
  );

DROP POLICY IF EXISTS "ledger_entries_owner_read_only" ON public.ledger_entries;
CREATE POLICY "ledger_entries_owner_read_only" ON public.ledger_entries
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.wallets w WHERE w.id = ledger_entries.wallet_id AND w.owner_user_id = auth.uid())
    OR public.is_staff(ARRAY['SUPERADMIN'::public.app_role, 'FINANCIAL'::public.app_role])
  );

DROP POLICY IF EXISTS "driver_debts_owner_read_only" ON public.driver_debts;
CREATE POLICY "driver_debts_owner_read_only" ON public.driver_debts
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.drivers d WHERE d.id = driver_debts.driver_id AND d.user_id = auth.uid())
    OR public.is_staff(ARRAY['SUPERADMIN'::public.app_role, 'FINANCIAL'::public.app_role])
  );

DROP POLICY IF EXISTS "withdrawals_owner_read_only" ON public.withdrawals;
CREATE POLICY "withdrawals_owner_read_only" ON public.withdrawals
  FOR SELECT USING (
    requester_user_id = auth.uid()
    OR public.is_staff(ARRAY['SUPERADMIN'::public.app_role, 'FINANCIAL'::public.app_role])
  );

-- 7. Políticas de Auditoria e Notificações
DROP POLICY IF EXISTS "audit_logs_staff_read_only" ON public.admin_audit_logs;
CREATE POLICY "audit_logs_staff_read_only" ON public.admin_audit_logs
  FOR SELECT USING (
    public.is_staff(ARRAY['SUPERADMIN'::public.app_role, 'ADMIN'::public.app_role, 'FINANCIAL'::public.app_role, 'ANALYST'::public.app_role])
  );

DROP POLICY IF EXISTS "notifications_recipient_isolation" ON public.notifications;
CREATE POLICY "notifications_recipient_isolation" ON public.notifications
  FOR SELECT USING (recipient_user_id = auth.uid());

-- 8. Provisionamento Idempotente dos 6 Buckets Privados no Supabase Storage
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  ('user-avatars', 'user-avatars', FALSE, 2097152, ARRAY['image/jpeg', 'image/png', 'image/webp']),
  ('driver-documents', 'driver-documents', FALSE, 10485760, ARRAY['image/jpeg', 'image/png', 'image/webp', 'application/pdf']),
  ('business-documents', 'business-documents', FALSE, 10485760, ARRAY['image/jpeg', 'image/png', 'image/webp', 'application/pdf']),
  ('service-attachments', 'service-attachments', FALSE, 8388608, ARRAY['image/jpeg', 'image/png', 'image/webp']),
  ('delivery-proofs', 'delivery-proofs', FALSE, 8388608, ARRAY['image/jpeg', 'image/png', 'image/webp']),
  ('support-attachments', 'support-attachments', FALSE, 10485760, ARRAY['image/jpeg', 'image/png', 'image/webp', 'application/pdf'])
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

-- Políticas de Isolamento em storage.objects por pasta do titular (auth.uid()::text)
DROP POLICY IF EXISTS "nex_storage_owner_read" ON storage.objects;
CREATE POLICY "nex_storage_owner_read" ON storage.objects
  FOR SELECT TO authenticated
  USING (
    bucket_id IN ('user-avatars', 'driver-documents', 'business-documents', 'service-attachments', 'delivery-proofs', 'support-attachments')
    AND (
      (storage.foldername(name))[1] = auth.uid()::text
      OR public.is_staff(ARRAY['SUPERADMIN'::public.app_role, 'ADMIN'::public.app_role, 'OPERATIONAL'::public.app_role, 'SUPPORT'::public.app_role])
    )
  );

DROP POLICY IF EXISTS "nex_storage_owner_insert" ON storage.objects;
CREATE POLICY "nex_storage_owner_insert" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id IN ('user-avatars', 'driver-documents', 'business-documents', 'service-attachments', 'delivery-proofs', 'support-attachments')
    AND (storage.foldername(name))[1] = auth.uid()::text
  );
