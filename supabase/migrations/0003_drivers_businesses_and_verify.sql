-- ============================================================================
-- NEXCOLETAS 2.0 — MIGRATION 0003: OPERADORES (NEXDRIVER), EMPRESAS B2B E NEXVERIFY
-- Fase 01 — Fundação | Execução Segura e Idempotente (Não-Destrutiva)
-- ============================================================================

-- 1. Operadores Parceiros (NexDriver)
CREATE TABLE IF NOT EXISTS public.drivers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES public.profiles(id) ON DELETE RESTRICT,
  cpf TEXT NOT NULL UNIQUE,
  birth_date DATE,
  cnh_number TEXT,
  cnh_category TEXT,
  pix_key_type TEXT NOT NULL,
  pix_key TEXT NOT NULL,
  status public.driver_status NOT NULL DEFAULT 'PENDENTE',
  contract_accepted_at TIMESTAMPTZ,
  approved_at TIMESTAMPTZ,
  approved_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  rating_average NUMERIC(3, 2) NOT NULL DEFAULT 5.00,
  completed_services_count INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Documentos de Operadores (Armazenados no bucket privado driver-documents)
CREATE TABLE IF NOT EXISTS public.driver_documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  driver_id UUID NOT NULL REFERENCES public.drivers(id) ON DELETE RESTRICT,
  document_type TEXT NOT NULL, -- CPF, CNH, SELFIE, COMPROVANTE_ENDERECO, CRLV
  storage_bucket TEXT NOT NULL DEFAULT 'driver-documents',
  storage_path TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  file_size_bytes INTEGER NOT NULL,
  status public.verification_status NOT NULL DEFAULT 'ENVIADO',
  expires_at TIMESTAMPTZ,
  reviewed_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  reviewed_at TIMESTAMPTZ,
  review_notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Veículos do Operador
CREATE TABLE IF NOT EXISTS public.driver_vehicles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  driver_id UUID NOT NULL REFERENCES public.drivers(id) ON DELETE RESTRICT,
  vehicle_category TEXT NOT NULL, -- MOTO, UTILITARIO, CARRO, CAMINHAO_LEVE, BICICLETA
  brand TEXT NOT NULL,
  model TEXT NOT NULL,
  year INTEGER,
  color TEXT,
  license_plate TEXT NOT NULL,
  max_weight_kg NUMERIC(8, 2) NOT NULL DEFAULT 20.00,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  is_approved BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Disponibilidade em Tempo Real do Operador
CREATE TABLE IF NOT EXISTS public.driver_availability (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  driver_id UUID NOT NULL UNIQUE REFERENCES public.drivers(id) ON DELETE CASCADE,
  is_online BOOLEAN NOT NULL DEFAULT FALSE,
  is_busy BOOLEAN NOT NULL DEFAULT FALSE,
  current_municipality_id UUID REFERENCES public.covered_municipalities(id) ON DELETE SET NULL,
  current_latitude NUMERIC(10, 7),
  current_longitude NUMERIC(10, 7),
  last_heartbeat_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. Preferências Operacionais do Operador
CREATE TABLE IF NOT EXISTS public.driver_preferences (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  driver_id UUID NOT NULL UNIQUE REFERENCES public.drivers(id) ON DELETE CASCADE,
  max_distance_km INTEGER NOT NULL DEFAULT 50 CHECK (max_distance_km <= 100),
  accepts_cash_payments BOOLEAN NOT NULL DEFAULT TRUE,
  preferred_categories JSONB NOT NULL DEFAULT '[]'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. Contas Empresariais B2B (NexColetas Empresas)
CREATE TABLE IF NOT EXISTS public.business_accounts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  legal_name TEXT NOT NULL,
  trade_name TEXT NOT NULL,
  cnpj TEXT NOT NULL UNIQUE,
  state_registration TEXT,
  corporate_email TEXT NOT NULL,
  corporate_phone TEXT NOT NULL,
  verification_status public.verification_status NOT NULL DEFAULT 'ENVIADO',
  is_active BOOLEAN NOT NULL DEFAULT FALSE,
  approved_at TIMESTAMPTZ,
  approved_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. Membros e Representantes da Empresa B2B
CREATE TABLE IF NOT EXISTS public.business_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES public.business_accounts(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  member_role TEXT NOT NULL DEFAULT 'REQUESTER', -- OWNER, MANAGER, REQUESTER, FINANCIAL
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (business_id, user_id)
);

-- 8. Documentos Empresariais (Armazenados no bucket privado business-documents)
CREATE TABLE IF NOT EXISTS public.business_documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES public.business_accounts(id) ON DELETE RESTRICT,
  document_type TEXT NOT NULL, -- CNPJ, CONTRATO_SOCIAL, DOC_REPRESENTANTE, COMPROVANTE_COMERCIAL
  storage_bucket TEXT NOT NULL DEFAULT 'business-documents',
  storage_path TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  file_size_bytes INTEGER NOT NULL,
  status public.verification_status NOT NULL DEFAULT 'ENVIADO',
  reviewed_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  reviewed_at TIMESTAMPTZ,
  review_notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 9. Tabelas e Condições Comerciais B2B (Valores em centavos inteiros)
CREATE TABLE IF NOT EXISTS public.business_pricing (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES public.business_accounts(id) ON DELETE CASCADE,
  base_fee_cents BIGINT NOT NULL CHECK (base_fee_cents >= 0),
  per_km_cents BIGINT NOT NULL CHECK (per_km_cents >= 0),
  platform_commission_bps INTEGER NOT NULL DEFAULT 1000 CHECK (platform_commission_bps BETWEEN 0 AND 10000),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  approved_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 10. NexVerify — Solicitações de Verificação Documental
CREATE TABLE IF NOT EXISTS public.verification_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  entity_type TEXT NOT NULL CHECK (entity_type IN ('NEXDRIVER', 'BUSINESS', 'NEXPARTNER')),
  entity_id UUID NOT NULL,
  requester_user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  status public.verification_status NOT NULL DEFAULT 'ENVIADO',
  submitted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  reviewed_at TIMESTAMPTZ,
  reviewed_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 11. NexVerify — Documentos Vinculados à Solicitação
CREATE TABLE IF NOT EXISTS public.verification_documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  verification_request_id UUID NOT NULL REFERENCES public.verification_requests(id) ON DELETE CASCADE,
  document_category TEXT NOT NULL,
  storage_bucket TEXT NOT NULL,
  storage_path TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  file_size_bytes INTEGER NOT NULL,
  status public.verification_status NOT NULL DEFAULT 'ENVIADO',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 12. NexVerify — Pareceres de Análise Documental
CREATE TABLE IF NOT EXISTS public.verification_reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  verification_request_id UUID NOT NULL REFERENCES public.verification_requests(id) ON DELETE CASCADE,
  reviewer_user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  decision public.verification_status NOT NULL,
  notes TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 13. NexVerify — Selo Oficial NexColetas
CREATE TABLE IF NOT EXISTS public.verification_badges (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  entity_type TEXT NOT NULL CHECK (entity_type IN ('NEXDRIVER', 'BUSINESS')),
  entity_id UUID NOT NULL,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  issued_by UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  issued_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  valid_until TIMESTAMPTZ NOT NULL,
  revoked_at TIMESTAMPTZ,
  revoked_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  revocation_reason TEXT,
  UNIQUE (entity_type, entity_id)
);

-- 14. NexVerify — Histórico Imutável de Verificação
CREATE TABLE IF NOT EXISTS public.verification_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  verification_request_id UUID NOT NULL REFERENCES public.verification_requests(id) ON DELETE RESTRICT,
  previous_status public.verification_status,
  new_status public.verification_status NOT NULL,
  actor_user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
