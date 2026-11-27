-- ============================================================================
-- NEXCOLETAS 2.0 — MIGRATION 0006: NEXPARTNERS, NEXSUPPORT, ADMIN E COMUNICAÇÃO
-- Fase 01 — Fundação | Execução Segura e Idempotente (Não-Destrutiva)
-- ============================================================================

-- 1. NexPartners — Cadastro de Afiliados
CREATE TABLE IF NOT EXISTS public.affiliates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES public.profiles(id) ON DELETE RESTRICT,
  document_cpf_cnpj TEXT NOT NULL UNIQUE,
  referral_code TEXT NOT NULL UNIQUE,
  custom_slug TEXT NOT NULL UNIQUE,
  pix_key_type TEXT NOT NULL,
  pix_key TEXT NOT NULL,
  status public.verification_status NOT NULL DEFAULT 'ENVIADO',
  approved_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  approved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. NexPartners — Campanhas de Afiliados (CPA, CTA, REV, Híbrido)
CREATE TABLE IF NOT EXISTS public.affiliate_campaigns (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  commission_model public.commission_model NOT NULL,
  cpa_fixed_cents BIGINT NOT NULL DEFAULT 0 CHECK (cpa_fixed_cents >= 0),
  cta_fixed_cents BIGINT NOT NULL DEFAULT 0 CHECK (cta_fixed_cents >= 0),
  rev_share_bps INTEGER NOT NULL DEFAULT 0 CHECK (rev_share_bps BETWEEN 0 AND 5000),
  attribution_window_days INTEGER NOT NULL DEFAULT 30 CHECK (attribution_window_days BETWEEN 1 AND 365),
  attribution_priority TEXT NOT NULL DEFAULT 'LAST_CLICK' CHECK (attribution_priority IN ('FIRST_CLICK', 'LAST_CLICK', 'COUPON_PRIORITY')),
  requires_completed_service BOOLEAN NOT NULL DEFAULT TRUE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. NexPartners — Cliques Rastreados
CREATE TABLE IF NOT EXISTS public.affiliate_clicks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  affiliate_id UUID NOT NULL REFERENCES public.affiliates(id) ON DELETE RESTRICT,
  campaign_id UUID REFERENCES public.affiliate_campaigns(id) ON DELETE SET NULL,
  visitor_fingerprint TEXT NOT NULL,
  utm_source TEXT,
  utm_medium TEXT,
  utm_campaign TEXT,
  referer_url TEXT,
  ip_hash TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. NexPartners — Atribuições Qualificadas (Proteção Antifraude e Duplicidade)
CREATE TABLE IF NOT EXISTS public.affiliate_attributions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  referred_user_id UUID NOT NULL UNIQUE REFERENCES public.profiles(id) ON DELETE RESTRICT,
  affiliate_id UUID NOT NULL REFERENCES public.affiliates(id) ON DELETE RESTRICT,
  campaign_id UUID NOT NULL REFERENCES public.affiliate_campaigns(id) ON DELETE RESTRICT,
  first_click_id UUID REFERENCES public.affiliate_clicks(id) ON DELETE SET NULL,
  last_click_id UUID REFERENCES public.affiliate_clicks(id) ON DELETE SET NULL,
  coupon_code TEXT,
  attributed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at TIMESTAMPTZ NOT NULL
);

-- 5. NexPartners — Indicações Cadastradas
CREATE TABLE IF NOT EXISTS public.affiliate_referrals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  affiliate_id UUID NOT NULL REFERENCES public.affiliates(id) ON DELETE RESTRICT,
  referred_user_id UUID NOT NULL UNIQUE REFERENCES public.profiles(id) ON DELETE RESTRICT,
  status TEXT NOT NULL DEFAULT 'REGISTERED' CHECK (status IN ('REGISTERED', 'QUALIFIED', 'FLAGGED_FRAUD')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. NexPartners — Conversões Qualificadas (Apenas após coleta concluída e paga)
CREATE TABLE IF NOT EXISTS public.affiliate_conversions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  attribution_id UUID NOT NULL REFERENCES public.affiliate_attributions(id) ON DELETE RESTRICT,
  affiliate_id UUID NOT NULL REFERENCES public.affiliates(id) ON DELETE RESTRICT,
  service_request_id UUID NOT NULL UNIQUE REFERENCES public.service_requests(id) ON DELETE RESTRICT,
  eligible_revenue_cents BIGINT NOT NULL CHECK (eligible_revenue_cents >= 0),
  conversion_type public.commission_model NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. NexPartners — Comissões Geradas
CREATE TABLE IF NOT EXISTS public.affiliate_commissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  affiliate_id UUID NOT NULL REFERENCES public.affiliates(id) ON DELETE RESTRICT,
  conversion_id UUID NOT NULL UNIQUE REFERENCES public.affiliate_conversions(id) ON DELETE RESTRICT,
  wallet_id UUID NOT NULL REFERENCES public.wallets(id) ON DELETE RESTRICT,
  amount_cents BIGINT NOT NULL CHECK (amount_cents > 0),
  status TEXT NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'APPROVED', 'AVAILABLE', 'CANCELLED')),
  approved_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  approved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 8. NexPartners — Solicitações de Saque PIX de Afiliado
-- Regra 12.5: 1 solicitação por semana de referência e valor mínimo de R$ 50,00 (5000 centavos)
CREATE TABLE IF NOT EXISTS public.affiliate_payout_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  affiliate_id UUID NOT NULL REFERENCES public.affiliates(id) ON DELETE RESTRICT,
  withdrawal_id UUID NOT NULL UNIQUE REFERENCES public.withdrawals(id) ON DELETE RESTRICT,
  reference_week_code TEXT NOT NULL,
  amount_cents BIGINT NOT NULL CHECK (amount_cents >= 5000),
  status TEXT NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'APPROVED', 'PAID', 'REJECTED')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (affiliate_id, reference_week_code)
);

-- 9. NexSupport — Departamentos de Atendimento
CREATE TABLE IF NOT EXISTS public.support_departments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE, -- GERAL, FINANCEIRO, NEXDRIVER, NEXPARTNERS
  name TEXT NOT NULL,
  description TEXT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 10. NexSupport — Atendentes Humanos
CREATE TABLE IF NOT EXISTS public.support_agents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES public.profiles(id) ON DELETE RESTRICT,
  department_id UUID NOT NULL REFERENCES public.support_departments(id) ON DELETE RESTRICT,
  is_online BOOLEAN NOT NULL DEFAULT FALSE,
  max_concurrent_chats INTEGER NOT NULL DEFAULT 5,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 11. NexSupport — Conversas e Protocolos Contextuais
CREATE TABLE IF NOT EXISTS public.support_conversations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  protocol_number TEXT NOT NULL UNIQUE,
  requester_user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  requester_role public.app_role NOT NULL,
  department_id UUID NOT NULL REFERENCES public.support_departments(id) ON DELETE RESTRICT,
  context_type TEXT CHECK (context_type IN ('SERVICE', 'PAYMENT', 'WITHDRAWAL', 'REGISTRATION', 'VERIFICATION', 'AFFILIATE', 'BUSINESS', 'GENERAL')),
  context_reference_id UUID,
  status TEXT NOT NULL DEFAULT 'OPEN_AI' CHECK (status IN ('OPEN_AI', 'WAITING_AGENT', 'IN_PROGRESS', 'RESOLVED', 'CLOSED')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  closed_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 12. NexSupport — Mensagens do Atendimento
CREATE TABLE IF NOT EXISTS public.support_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id UUID NOT NULL REFERENCES public.support_conversations(id) ON DELETE CASCADE,
  sender_type TEXT NOT NULL CHECK (sender_type IN ('USER', 'AI_ASSISTANT', 'HUMAN_AGENT', 'SYSTEM')),
  sender_user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  content TEXT NOT NULL,
  attachment_storage_path TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 13. NexSupport — Atribuição de Chamados a Atendentes
CREATE TABLE IF NOT EXISTS public.support_assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id UUID NOT NULL REFERENCES public.support_conversations(id) ON DELETE CASCADE,
  agent_id UUID NOT NULL REFERENCES public.support_agents(id) ON DELETE RESTRICT,
  assigned_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  transferred_at TIMESTAMPTZ,
  transfer_reason TEXT
);

-- 14. NexSupport — Sessões da IA Assistiva (Estritamente Somente-Leitura, Sem Poder Financeiro)
CREATE TABLE IF NOT EXISTS public.support_ai_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id UUID NOT NULL REFERENCES public.support_conversations(id) ON DELETE CASCADE,
  identified_intent TEXT,
  consulted_resources_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  escalated_to_human BOOLEAN NOT NULL DEFAULT FALSE,
  escalation_reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 15. NexSupport — Avaliação de Satisfação do Atendimento
CREATE TABLE IF NOT EXISTS public.support_satisfaction (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id UUID NOT NULL UNIQUE REFERENCES public.support_conversations(id) ON DELETE RESTRICT,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  feedback TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 16. Administração — Logs de Auditoria Imutáveis
CREATE TABLE IF NOT EXISTS public.admin_audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  actor_role public.app_role,
  action_key TEXT NOT NULL,
  target_table TEXT NOT NULL,
  target_record_id TEXT,
  previous_value_json JSONB,
  new_value_json JSONB,
  ip_address TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

DROP TRIGGER IF EXISTS trg_immutable_admin_audit_logs ON public.admin_audit_logs;
CREATE TRIGGER trg_immutable_admin_audit_logs
  BEFORE UPDATE OR DELETE ON public.admin_audit_logs
  FOR EACH ROW EXECUTE FUNCTION public.prevent_ledger_mutation();

-- 17. Administração — Central de Configurações com Histórico
CREATE TABLE IF NOT EXISTS public.system_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  setting_key TEXT NOT NULL UNIQUE,
  setting_group TEXT NOT NULL,
  value_json JSONB NOT NULL,
  previous_value_json JSONB,
  description TEXT NOT NULL,
  updated_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 18. Comunicação — Central de Notificações
CREATE TABLE IF NOT EXISTS public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  recipient_user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  notification_type TEXT NOT NULL,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  action_url TEXT,
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  read_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 19. Comunicação — Preferências de Notificação
CREATE TABLE IF NOT EXISTS public.notification_preferences (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES public.profiles(id) ON DELETE CASCADE,
  in_app_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  pwa_push_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  email_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  whatsapp_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 20. Comunicação — Logs de E-mails Transacionais
CREATE TABLE IF NOT EXISTS public.email_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  recipient_user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  recipient_email TEXT NOT NULL,
  template_key TEXT NOT NULL,
  subject TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'SENT',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 21. Marketing — Cupons
CREATE TABLE IF NOT EXISTS public.coupons (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT NOT NULL UNIQUE,
  affiliate_id UUID REFERENCES public.affiliates(id) ON DELETE SET NULL,
  discount_type TEXT NOT NULL CHECK (discount_type IN ('PERCENTAGE_BPS', 'FIXED_CENTS')),
  discount_value BIGINT NOT NULL CHECK (discount_value > 0),
  min_order_cents BIGINT NOT NULL DEFAULT 0,
  max_uses INTEGER,
  current_uses INTEGER NOT NULL DEFAULT 0,
  valid_until TIMESTAMPTZ,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 22. Marketing — Promoções Regionais
CREATE TABLE IF NOT EXISTS public.promotions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  base_id UUID REFERENCES public.operational_bases(id) ON DELETE SET NULL,
  rules_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  starts_at TIMESTAMPTZ NOT NULL,
  ends_at TIMESTAMPTZ NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 23. Marketing — Indicações Diretas
CREATE TABLE IF NOT EXISTS public.referrals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  referrer_user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  referred_user_id UUID NOT NULL UNIQUE REFERENCES public.profiles(id) ON DELETE RESTRICT,
  reward_status TEXT NOT NULL DEFAULT 'PENDING',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
