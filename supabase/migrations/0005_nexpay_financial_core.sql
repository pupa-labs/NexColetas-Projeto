-- ============================================================================
-- NEXCOLETAS 2.0 — MIGRATION 0005: NEXPAY — SISTEMA FINANCEIRO CENTRAL
-- Fase 01 — Fundação | Valores em Centavos Inteiros (BIGINT) & Ledger Imutável
-- ============================================================================

-- 1. Regras Versionadas de Comissão (Alterações não modificam transações consolidadas)
CREATE TABLE IF NOT EXISTS public.commission_rules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  rule_version TEXT NOT NULL UNIQUE,
  modality TEXT NOT NULL DEFAULT 'PADRAO',
  category_id UUID REFERENCES public.service_categories(id) ON DELETE SET NULL,
  platform_commission_bps INTEGER NOT NULL CHECK (platform_commission_bps BETWEEN 0 AND 10000),
  is_corporate BOOLEAN NOT NULL DEFAULT FALSE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Regras Versionadas de Taxas Adicionais, Processamento e Saque
CREATE TABLE IF NOT EXISTS public.fee_rules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  rule_version TEXT NOT NULL UNIQUE,
  pix_processing_fee_bps INTEGER NOT NULL DEFAULT 0 CHECK (pix_processing_fee_bps >= 0),
  card_processing_fee_bps INTEGER NOT NULL DEFAULT 399 CHECK (card_processing_fee_bps >= 0),
  withdrawal_fee_cents BIGINT NOT NULL DEFAULT 0 CHECK (withdrawal_fee_cents >= 0),
  max_driver_debt_limit_cents BIGINT NOT NULL DEFAULT 15000 CHECK (max_driver_debt_limit_cents >= 0),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Políticas Versionadas de Repasse e Saque (NexDriver & NexPartners)
CREATE TABLE IF NOT EXISTS public.payout_rules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  rule_version TEXT NOT NULL UNIQUE,
  target_wallet_type public.wallet_owner_type NOT NULL,
  min_withdrawal_cents BIGINT NOT NULL DEFAULT 5000 CHECK (min_withdrawal_cents >= 0), -- R$ 50,00 = 5000 centavos
  max_requests_per_week INTEGER NOT NULL DEFAULT 1 CHECK (max_requests_per_week >= 1),
  reference_weekday INTEGER NOT NULL DEFAULT 1 CHECK (reference_weekday BETWEEN 0 AND 6), -- 1 = Segunda-feira
  release_delay_hours INTEGER NOT NULL DEFAULT 24 CHECK (release_delay_hours >= 0),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Carteiras Independentes (NexDriver Wallet, NexPartner Wallet, NexColetas Wallet)
-- Separação rigorosa entre saldo contábil, pendente, reservado e saldo devedor
CREATE TABLE IF NOT EXISTS public.wallets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  wallet_type public.wallet_owner_type NOT NULL,
  owner_user_id UUID REFERENCES public.profiles(id) ON DELETE RESTRICT,
  currency CHAR(3) NOT NULL DEFAULT 'BRL',
  available_balance_cents BIGINT NOT NULL DEFAULT 0 CHECK (available_balance_cents >= 0),
  pending_balance_cents BIGINT NOT NULL DEFAULT 0 CHECK (pending_balance_cents >= 0),
  reserved_balance_cents BIGINT NOT NULL DEFAULT 0 CHECK (reserved_balance_cents >= 0),
  debt_balance_cents BIGINT NOT NULL DEFAULT 0 CHECK (debt_balance_cents >= 0),
  bank_confirmed_settled_cents BIGINT NOT NULL DEFAULT 0 CHECK (bank_confirmed_settled_cents >= 0),
  is_locked BOOLEAN NOT NULL DEFAULT FALSE,
  lock_reason TEXT,
  version_number BIGINT NOT NULL DEFAULT 1, -- Controle otimista de concorrência
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (wallet_type, owner_user_id)
);

-- 5. Transações de Carteira (Atômicas e Idempotentes)
CREATE TABLE IF NOT EXISTS public.wallet_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  idempotency_key TEXT NOT NULL UNIQUE,
  wallet_id UUID NOT NULL REFERENCES public.wallets(id) ON DELETE RESTRICT,
  transaction_type TEXT NOT NULL CHECK (transaction_type IN (
    'SERVICE_EARNING',
    'PLATFORM_COMMISSION',
    'CASH_DEBT_RECOGNITION',
    'DEBT_COMPENSATION',
    'WITHDRAWAL_RESERVE',
    'WITHDRAWAL_SETTLEMENT',
    'WITHDRAWAL_RELEASE',
    'AFFILIATE_COMMISSION',
    'REFUND_REVERSAL',
    'ADMIN_AUDIT_ADJUSTMENT'
  )),
  amount_cents BIGINT NOT NULL CHECK (amount_cents > 0),
  direction TEXT NOT NULL CHECK (direction IN ('CREDIT', 'DEBIT')),
  reference_type TEXT NOT NULL,
  reference_id UUID,
  commission_rule_id UUID REFERENCES public.commission_rules(id) ON DELETE RESTRICT,
  fee_rule_id UUID REFERENCES public.fee_rules(id) ON DELETE RESTRICT,
  description TEXT NOT NULL,
  metadata_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. Razão Contábil Imutável (Ledger Entries — Proibido UPDATE ou DELETE)
CREATE TABLE IF NOT EXISTS public.ledger_entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  transaction_id UUID NOT NULL REFERENCES public.wallet_transactions(id) ON DELETE RESTRICT,
  wallet_id UUID NOT NULL REFERENCES public.wallets(id) ON DELETE RESTRICT,
  entry_direction TEXT NOT NULL CHECK (entry_direction IN ('DEBIT', 'CREDIT')),
  bucket_affected TEXT NOT NULL CHECK (bucket_affected IN ('AVAILABLE', 'PENDING', 'RESERVED', 'DEBT', 'SETTLED')),
  amount_cents BIGINT NOT NULL CHECK (amount_cents > 0),
  balance_before_cents BIGINT NOT NULL,
  balance_after_cents BIGINT NOT NULL,
  immutable_hash TEXT NOT NULL,
  recorded_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Trigger de Imutabilidade Absoluta do Ledger (Regra Inegociável #8 e #11.2)
CREATE OR REPLACE FUNCTION public.prevent_ledger_mutation()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  RAISE EXCEPTION 'Operação bloqueada pelo NexPay: lançamentos do ledger contábil (% / ID %) são estritamente imutáveis.', TG_TABLE_NAME, OLD.id;
END;
$$;

DROP TRIGGER IF EXISTS trg_immutable_ledger_entries ON public.ledger_entries;
CREATE TRIGGER trg_immutable_ledger_entries
  BEFORE UPDATE OR DELETE ON public.ledger_entries
  FOR EACH ROW EXECUTE FUNCTION public.prevent_ledger_mutation();

DROP TRIGGER IF EXISTS trg_immutable_wallet_transactions ON public.wallet_transactions;
CREATE TRIGGER trg_immutable_wallet_transactions
  BEFORE UPDATE OR DELETE ON public.wallet_transactions
  FOR EACH ROW EXECUTE FUNCTION public.prevent_ledger_mutation();

-- 7. Reserva de Saldo (Proteção contra saques simultâneos e saldo insuficiente)
CREATE TABLE IF NOT EXISTS public.wallet_reservations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  wallet_id UUID NOT NULL REFERENCES public.wallets(id) ON DELETE RESTRICT,
  idempotency_key TEXT NOT NULL UNIQUE,
  reserved_amount_cents BIGINT NOT NULL CHECK (reserved_amount_cents > 0),
  purpose TEXT NOT NULL CHECK (purpose IN ('WITHDRAWAL', 'DISPUTE', 'REFUND_HOLD')),
  status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'CONSUMED', 'RELEASED')),
  expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 8. Dívidas de Operadores por Pagamentos Recebidos em Dinheiro (Seção 11.3)
CREATE TABLE IF NOT EXISTS public.driver_debts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  driver_id UUID NOT NULL REFERENCES public.drivers(id) ON DELETE RESTRICT,
  wallet_id UUID NOT NULL REFERENCES public.wallets(id) ON DELETE RESTRICT,
  service_request_id UUID NOT NULL UNIQUE REFERENCES public.service_requests(id) ON DELETE RESTRICT,
  cash_received_cents BIGINT NOT NULL CHECK (cash_received_cents > 0),
  commission_due_cents BIGINT NOT NULL CHECK (commission_due_cents > 0),
  remaining_debt_cents BIGINT NOT NULL CHECK (remaining_debt_cents >= 0),
  status TEXT NOT NULL DEFAULT 'OPEN' CHECK (status IN ('OPEN', 'PARTIALLY_COMPENSATED', 'SETTLED')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 9. Compensações de Dívidas com Ganhos Digitais Futuros
CREATE TABLE IF NOT EXISTS public.debt_compensations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  driver_debt_id UUID NOT NULL REFERENCES public.driver_debts(id) ON DELETE RESTRICT,
  source_transaction_id UUID NOT NULL REFERENCES public.wallet_transactions(id) ON DELETE RESTRICT,
  compensated_amount_cents BIGINT NOT NULL CHECK (compensated_amount_cents > 0),
  debt_before_cents BIGINT NOT NULL,
  debt_after_cents BIGINT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 10. Pagamentos (Mercado Pago PIX, Cartão e Dinheiro)
CREATE TABLE IF NOT EXISTS public.payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  idempotency_key TEXT NOT NULL UNIQUE,
  service_request_id UUID NOT NULL REFERENCES public.service_requests(id) ON DELETE RESTRICT,
  payer_user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  provider TEXT NOT NULL DEFAULT 'MERCADOPAGO' CHECK (provider IN ('MERCADOPAGO', 'CASH_DIRECT')),
  external_payment_id TEXT UNIQUE,
  payment_method TEXT NOT NULL CHECK (payment_method IN ('PIX', 'CREDIT_CARD', 'CASH')),
  amount_cents BIGINT NOT NULL CHECK (amount_cents > 0),
  platform_fee_cents BIGINT NOT NULL CHECK (platform_fee_cents >= 0),
  driver_share_cents BIGINT NOT NULL CHECK (driver_share_cents >= 0),
  status public.payment_status NOT NULL DEFAULT 'PENDING',
  pix_qr_code TEXT,
  pix_copy_paste TEXT,
  confirmed_via_webhook_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 11. Webhooks de Pagamento (Idempotentes)
CREATE TABLE IF NOT EXISTS public.payment_webhooks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  provider TEXT NOT NULL DEFAULT 'MERCADOPAGO',
  external_event_id TEXT NOT NULL,
  event_Action TEXT NOT NULL,
  resource_id TEXT NOT NULL,
  signature_verified BOOLEAN NOT NULL DEFAULT FALSE,
  payload_json JSONB NOT NULL,
  processing_status TEXT NOT NULL DEFAULT 'RECEIVED' CHECK (processing_status IN ('RECEIVED', 'PROCESSED', 'IGNORED_DUPLICATE', 'FAILED')),
  processed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (provider, external_event_id)
);

-- 12. Estornos e Reembolsos
CREATE TABLE IF NOT EXISTS public.refunds (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  payment_id UUID NOT NULL REFERENCES public.payments(id) ON DELETE RESTRICT,
  idempotency_key TEXT NOT NULL UNIQUE,
  external_refund_id TEXT,
  amount_cents BIGINT NOT NULL CHECK (amount_cents > 0),
  reason TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'APPROVED', 'REJECTED')),
  requested_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 13. Solicitações de Saque PIX (NexDrivers & NexPartners)
CREATE TABLE IF NOT EXISTS public.withdrawals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  idempotency_key TEXT NOT NULL UNIQUE,
  wallet_id UUID NOT NULL REFERENCES public.wallets(id) ON DELETE RESTRICT,
  requester_user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  reservation_id UUID NOT NULL REFERENCES public.wallet_reservations(id) ON DELETE RESTRICT,
  amount_cents BIGINT NOT NULL CHECK (amount_cents > 0),
  fee_cents BIGINT NOT NULL DEFAULT 0 CHECK (fee_cents >= 0),
  net_payout_cents BIGINT NOT NULL CHECK (net_payout_cents > 0),
  pix_key_type TEXT NOT NULL,
  pix_key TEXT NOT NULL,
  reference_week_code TEXT NOT NULL, -- Ex: '2026-W47'
  status TEXT NOT NULL DEFAULT 'REQUESTED' CHECK (status IN ('REQUESTED', 'APPROVED', 'PROCESSING', 'PAID', 'REJECTED', 'CANCELLED')),
  approved_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  approved_at TIMESTAMPTZ,
  paid_at TIMESTAMPTZ,
  rejection_reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 14. Repasses Bancários Efetivos (Settlements — Dinheiro Realmente Transferido)
CREATE TABLE IF NOT EXISTS public.settlements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  withdrawal_id UUID REFERENCES public.withdrawals(id) ON DELETE RESTRICT,
  payment_id UUID REFERENCES public.payments(id) ON DELETE RESTRICT,
  destination_wallet_id UUID NOT NULL REFERENCES public.wallets(id) ON DELETE RESTRICT,
  external_transfer_id TEXT UNIQUE,
  settled_amount_cents BIGINT NOT NULL CHECK (settled_amount_cents > 0),
  bank_confirmation_status TEXT NOT NULL DEFAULT 'PENDING' CHECK (bank_confirmation_status IN ('PENDING', 'CONFIRMED', 'FAILED')),
  confirmed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 15. Conciliação Financeira
CREATE TABLE IF NOT EXISTS public.payment_reconciliations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reconciliation_date DATE NOT NULL,
  provider TEXT NOT NULL DEFAULT 'MERCADOPAGO',
  expected_total_cents BIGINT NOT NULL,
  provider_reported_cents BIGINT NOT NULL,
  discrepancy_cents BIGINT NOT NULL,
  status TEXT NOT NULL DEFAULT 'MATCHED' CHECK (status IN ('MATCHED', 'DISCREPANCY_FOUND', 'RESOLVED')),
  audited_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
