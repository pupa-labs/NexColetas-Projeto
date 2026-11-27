-- ============================================================================
-- NEXCOLETAS 2.0 — SCRIPT CONSOLIDADO OFICIAL (MIGRATIONS 0001 A 0008 + SEED)
-- 100% Idempotente e Nao-Destrutivo (sem DROP TABLE / sem TRUNCATE / sem FORCE RLS)
-- Execucao segura no Supabase SQL Editor (projeto unico dev/prod)
-- ============================================================================


-- >>> INICIO MIGRATION: 0001_extensions_and_enums.sql
-- ============================================================================
-- NEXCOLETAS 2.0 — MIGRATION 0001: EXTENSÕES E TIPOS ENUMERADOS (ENUMS)
-- Fase 01 — Fundação | Execução Segura e Idempotente (Não-Destrutiva)
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. Perfis de Acesso (RBAC)
DO $$ BEGIN
  CREATE TYPE public.app_role AS ENUM (
    'CUSTOMER',
    'NEXDRIVER',
    'NEXPARTNER',
    'BUSINESS',
    'SUPERADMIN',
    'ADMIN',
    'FINANCIAL',
    'OPERATIONAL',
    'SUPPORT',
    'ANALYST'
  );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- 2. Estados Cadastrais do Operador (NexDriver)
DO $$ BEGIN
  CREATE TYPE public.driver_status AS ENUM (
    'PENDENTE',
    'EM_ANALISE',
    'APROVADO',
    'ATIVO',
    'REPROVADO',
    'SUSPENSO',
    'BLOQUEADO'
  );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- 3. Fluxo de Execução de Coleta
DO $$ BEGIN
  CREATE TYPE public.service_status AS ENUM (
    'SOLICITADA',
    'AGUARDANDO_PAGAMENTO',
    'PAGAMENTO_CONFIRMADO',
    'AGUARDANDO_OPERADOR',
    'OFERTADA',
    'ACEITA',
    'A_CAMINHO_DA_ORIGEM',
    'CHEGOU_NA_ORIGEM',
    'COLETADA',
    'EM_TRANSITO',
    'CHEGOU_NO_DESTINO',
    'ENTREGUE',
    'CONCLUIDA',
    'RECUSADA',
    'EXPIRADA',
    'CANCELADA',
    'FALHA_NA_ENTREGA',
    'EM_DISPUTA'
  );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- 4. Fluxo de Verificação Documental (NexVerify)
DO $$ BEGIN
  CREATE TYPE public.verification_status AS ENUM (
    'ENVIADO',
    'EM_ANALISE',
    'APROVADO',
    'REPROVADO',
    'CORRECAO_SOLICITADA',
    'EXPIRADO',
    'SUSPENSO'
  );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- 5. Estados de Pagamento (NexPay / Mercado Pago)
DO $$ BEGIN
  CREATE TYPE public.payment_status AS ENUM (
    'PENDING',
    'APPROVED',
    'AUTHORIZED',
    'IN_PROCESS',
    'REJECTED',
    'CANCELLED',
    'REFUNDED',
    'CHARGED_BACK'
  );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- 6. Tipos de Carteira Independente (NexPay)
DO $$ BEGIN
  CREATE TYPE public.wallet_owner_type AS ENUM (
    'NEXDRIVER',
    'NEXPARTNER',
    'NEXCOLETAS'
  );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- 7. Modelos de Comissão de Afiliados (NexPartners)
DO $$ BEGIN
  CREATE TYPE public.commission_model AS ENUM (
    'CPA',
    'CTA',
    'REV',
    'HYBRID'
  );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- Função utilitária padrão para atualização automática de updated_at
CREATE OR REPLACE FUNCTION public.trigger_set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;
-- <<< FIM MIGRATION: 0001_extensions_and_enums.sql

-- >>> INICIO MIGRATION: 0002_identity_rbac_and_regions.sql
-- ============================================================================
-- NEXCOLETAS 2.0 — MIGRATION 0002: REGIÕES OPERACIONAIS, PERFIS, RBAC E CLIENTES
-- Fase 01 — Fundação | Execução Segura e Idempotente (Não-Destrutiva)
-- ============================================================================

-- 1. Bases Operacionais (Início: Manhuaçu - MG, raio configurável até 100 km)
CREATE TABLE IF NOT EXISTS public.operational_bases (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  city TEXT NOT NULL,
  state CHAR(2) NOT NULL DEFAULT 'MG',
  country CHAR(2) NOT NULL DEFAULT 'BR',
  latitude NUMERIC(10, 7) NOT NULL,
  longitude NUMERIC(10, 7) NOT NULL,
  max_radius_km INTEGER NOT NULL DEFAULT 100 CHECK (max_radius_km > 0 AND max_radius_km <= 500),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Municípios Habilitados (Não assumir cobertura automática apenas pelo raio)
CREATE TABLE IF NOT EXISTS public.covered_municipalities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  base_id UUID NOT NULL REFERENCES public.operational_bases(id) ON DELETE RESTRICT,
  name TEXT NOT NULL,
  state CHAR(2) NOT NULL DEFAULT 'MG',
  ibge_code TEXT NOT NULL UNIQUE,
  distance_from_base_km NUMERIC(6, 2) NOT NULL CHECK (distance_from_base_km >= 0),
  is_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  commercial_rules_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Perfis de Usuários (Vinculados diretamente ao Supabase Auth auth.users)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE RESTRICT,
  full_name TEXT NOT NULL,
  cpf TEXT UNIQUE,
  email TEXT NOT NULL UNIQUE,
  phone TEXT,
  avatar_storage_path TEXT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  terms_accepted_at TIMESTAMPTZ,
  privacy_accepted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Roles de Usuários (RBAC — Protegido contra escalonamento pelo frontend)
CREATE TABLE IF NOT EXISTS public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  assigned_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, role)
);

-- 5. Permissões Granulares por Role
CREATE TABLE IF NOT EXISTS public.role_permissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  role public.app_role NOT NULL,
  permission_key TEXT NOT NULL,
  description TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (role, permission_key)
);

-- 6. Endereços de Usuários
CREATE TABLE IF NOT EXISTS public.user_addresses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  label TEXT NOT NULL DEFAULT 'Principal',
  recipient_name TEXT,
  street TEXT NOT NULL,
  number TEXT NOT NULL,
  complement TEXT,
  neighborhood TEXT NOT NULL,
  city TEXT NOT NULL,
  state CHAR(2) NOT NULL DEFAULT 'MG',
  postal_code TEXT NOT NULL,
  latitude NUMERIC(10, 7),
  longitude NUMERIC(10, 7),
  access_instructions TEXT,
  is_favorite BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. Sessões Auditáveis de Usuários
CREATE TABLE IF NOT EXISTS public.user_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  device_info TEXT,
  ip_address TEXT,
  user_agent TEXT,
  last_seen_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 8. Clientes (Pessoa Física / Consumidor)
CREATE TABLE IF NOT EXISTS public.customers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES public.profiles(id) ON DELETE RESTRICT,
  default_address_id UUID REFERENCES public.user_addresses(id) ON DELETE SET NULL,
  total_requests_count INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 9. Vínculo Cliente <-> Empresas
CREATE TABLE IF NOT EXISTS public.customer_companies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id UUID NOT NULL REFERENCES public.customers(id) ON DELETE CASCADE,
  company_name TEXT NOT NULL,
  cnpj TEXT,
  role_in_company TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Trigger seguro para sincronizar novos cadastros do Supabase Auth em public.profiles
-- Atribui exclusivamente a role inicial CUSTOMER (impede escalonamento de privilégios)
CREATE OR REPLACE FUNCTION public.handle_new_auth_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, email, phone)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1)),
    NEW.email,
    NEW.raw_user_meta_data->>'phone'
  )
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.user_roles (user_id, role, is_active)
  VALUES (NEW.id, 'CUSTOMER', TRUE)
  ON CONFLICT (user_id, role) DO NOTHING;

  INSERT INTO public.customers (user_id)
  VALUES (NEW.id)
  ON CONFLICT (user_id) DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_auth_user();
-- <<< FIM MIGRATION: 0002_identity_rbac_and_regions.sql

-- >>> INICIO MIGRATION: 0003_drivers_businesses_and_verify.sql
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
-- <<< FIM MIGRATION: 0003_drivers_businesses_and_verify.sql

-- >>> INICIO MIGRATION: 0004_services_dispatch_and_tracking.sql
-- ============================================================================
-- NEXCOLETAS 2.0 — MIGRATION 0004: COLETAS, PRECIFICAÇÃO, NEXDISPATCH E RASTREAMENTO
-- Fase 01 — Fundação | Execução Segura e Idempotente (Não-Destrutiva)
-- ============================================================================

-- 1. Categorias Configuráveis de Serviços
CREATE TABLE IF NOT EXISTS public.service_categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  description TEXT,
  additional_fee_cents BIGINT NOT NULL DEFAULT 0 CHECK (additional_fee_cents >= 0),
  max_weight_kg NUMERIC(8, 2) NOT NULL DEFAULT 30.00,
  compatible_vehicles JSONB NOT NULL DEFAULT '["MOTO", "CARRO", "UTILITARIO"]'::jsonb,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Versões de Tabelas de Preços (Imutáveis após publicação para preservar histórico)
CREATE TABLE IF NOT EXISTS public.pricing_versions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  version_code TEXT NOT NULL UNIQUE,
  base_id UUID NOT NULL REFERENCES public.operational_bases(id) ON DELETE RESTRICT,
  minimum_price_cents BIGINT NOT NULL CHECK (minimum_price_cents > 0),
  base_fee_cents BIGINT NOT NULL CHECK (base_fee_cents >= 0),
  per_km_cents BIGINT NOT NULL CHECK (per_km_cents >= 0),
  per_kg_additional_cents BIGINT NOT NULL DEFAULT 0 CHECK (per_kg_additional_cents >= 0),
  urgency_multiplier_bps INTEGER NOT NULL DEFAULT 10000 CHECK (urgency_multiplier_bps >= 10000),
  rules_snapshot_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Solicitações de Coleta (Com Snapshot Imutável de Precificação em Centavos)
CREATE TABLE IF NOT EXISTS public.service_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  protocol_code TEXT NOT NULL UNIQUE,
  customer_user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  business_id UUID REFERENCES public.business_accounts(id) ON DELETE RESTRICT,
  category_id UUID NOT NULL REFERENCES public.service_categories(id) ON DELETE RESTRICT,
  pricing_version_id UUID NOT NULL REFERENCES public.pricing_versions(id) ON DELETE RESTRICT,
  modality TEXT NOT NULL DEFAULT 'PADRAO', -- PADRAO, EXPRESSA, AGENDADA, CORPORATIVA
  status public.service_status NOT NULL DEFAULT 'SOLICITADA',
  origin_address_json JSONB NOT NULL,
  destination_address_json JSONB NOT NULL,
  origin_latitude NUMERIC(10, 7) NOT NULL,
  origin_longitude NUMERIC(10, 7) NOT NULL,
  destination_latitude NUMERIC(10, 7) NOT NULL,
  destination_longitude NUMERIC(10, 7) NOT NULL,
  route_distance_km NUMERIC(8, 2) NOT NULL CHECK (route_distance_km >= 0),
  estimated_duration_minutes INTEGER NOT NULL CHECK (estimated_duration_minutes >= 0),
  total_amount_cents BIGINT NOT NULL CHECK (total_amount_cents > 0),
  platform_commission_cents BIGINT NOT NULL CHECK (platform_commission_cents >= 0),
  driver_net_amount_cents BIGINT NOT NULL CHECK (driver_net_amount_cents >= 0),
  pricing_snapshot_json JSONB NOT NULL,
  payment_method TEXT NOT NULL CHECK (payment_method IN ('PIX', 'CREDIT_CARD', 'CASH', 'CORPORATE_BILLING')),
  notes TEXT,
  confirmation_pin CHAR(4) NOT NULL,
  requested_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  completed_at TIMESTAMPTZ,
  cancelled_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Itens e Dimensões da Coleta
CREATE TABLE IF NOT EXISTS public.service_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  service_request_id UUID NOT NULL REFERENCES public.service_requests(id) ON DELETE CASCADE,
  description TEXT NOT NULL,
  weight_kg NUMERIC(8, 2) NOT NULL CHECK (weight_kg > 0),
  length_cm NUMERIC(8, 2),
  width_cm NUMERIC(8, 2),
  height_cm NUMERIC(8, 2),
  attachment_storage_path TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. Ofertas Enviadas aos Operadores (Separação entre Oferta, Aceite e Atribuição)
CREATE TABLE IF NOT EXISTS public.service_offers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  service_request_id UUID NOT NULL REFERENCES public.service_requests(id) ON DELETE CASCADE,
  driver_id UUID NOT NULL REFERENCES public.drivers(id) ON DELETE RESTRICT,
  offered_net_amount_cents BIGINT NOT NULL CHECK (offered_net_amount_cents >= 0),
  offer_status TEXT NOT NULL DEFAULT 'PENDING' CHECK (offer_status IN ('PENDING', 'ACCEPTED', 'REJECTED', 'EXPIRED', 'CANCELLED')),
  dispatch_mode TEXT NOT NULL DEFAULT 'AUTOMATIC' CHECK (dispatch_mode IN ('AUTOMATIC', 'CUSTOMER_FAVORITE', 'BUSINESS_PREFERRED', 'ADMIN_DIRECT')),
  expires_at TIMESTAMPTZ NOT NULL,
  responded_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. Atribuição Definitiva de Coleta ao Operador Elegível
CREATE TABLE IF NOT EXISTS public.service_assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  service_request_id UUID NOT NULL UNIQUE REFERENCES public.service_requests(id) ON DELETE RESTRICT,
  driver_id UUID NOT NULL REFERENCES public.drivers(id) ON DELETE RESTRICT,
  offer_id UUID REFERENCES public.service_offers(id) ON DELETE SET NULL,
  assigned_by_user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  assigned_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  is_active BOOLEAN NOT NULL DEFAULT TRUE
);

-- Regra Inegociável #8.2, #9.4 e #14: Impedir atribuição de coleta a operador não ATIVO
CREATE OR REPLACE FUNCTION public.enforce_active_driver_on_assignment()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_driver_status public.driver_status;
BEGIN
  SELECT status INTO v_driver_status
  FROM public.drivers
  WHERE id = NEW.driver_id;

  IF v_driver_status IS DISTINCT FROM 'ATIVO' THEN
    RAISE EXCEPTION 'Operador inelegível: apenas NexDrivers com status ATIVO podem receber atribuição definitiva de coleta (status atual: %).', v_driver_status;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_enforce_active_driver_assignment ON public.service_assignments;
CREATE TRIGGER trg_enforce_active_driver_assignment
  BEFORE INSERT OR UPDATE ON public.service_assignments
  FOR EACH ROW EXECUTE FUNCTION public.enforce_active_driver_on_assignment();

-- 7. Histórico Auditável de Transições de Status da Coleta
CREATE TABLE IF NOT EXISTS public.service_status_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  service_request_id UUID NOT NULL REFERENCES public.service_requests(id) ON DELETE RESTRICT,
  previous_status public.service_status,
  new_status public.service_status NOT NULL,
  actor_user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  latitude NUMERIC(10, 7),
  longitude NUMERIC(10, 7),
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 8. Comprovantes de Coleta e Entrega (Bucket privado delivery-proofs)
CREATE TABLE IF NOT EXISTS public.service_proofs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  service_request_id UUID NOT NULL REFERENCES public.service_requests(id) ON DELETE RESTRICT,
  driver_id UUID NOT NULL REFERENCES public.drivers(id) ON DELETE RESTRICT,
  proof_stage TEXT NOT NULL CHECK (proof_stage IN ('PICKUP', 'PACKAGE', 'DELIVERY')),
  storage_bucket TEXT NOT NULL DEFAULT 'delivery-proofs',
  storage_path TEXT NOT NULL,
  recipient_name TEXT,
  recipient_document TEXT,
  pin_validated BOOLEAN NOT NULL DEFAULT FALSE,
  latitude NUMERIC(10, 7),
  longitude NUMERIC(10, 7),
  recorded_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 9. Avaliações de Serviço (Impedir avaliações duplicadas para o mesmo serviço)
CREATE TABLE IF NOT EXISTS public.service_reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  service_request_id UUID NOT NULL REFERENCES public.service_requests(id) ON DELETE RESTRICT,
  reviewer_user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  driver_id UUID NOT NULL REFERENCES public.drivers(id) ON DELETE RESTRICT,
  service_rating INTEGER NOT NULL CHECK (service_rating BETWEEN 1 AND 5),
  punctuality_rating INTEGER NOT NULL CHECK (punctuality_rating BETWEEN 1 AND 5),
  experience_rating INTEGER NOT NULL CHECK (experience_rating BETWEEN 1 AND 5),
  driver_rating INTEGER NOT NULL CHECK (driver_rating BETWEEN 1 AND 5),
  comment TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (service_request_id, reviewer_user_id)
);

-- 10. NexDispatch — Regras de Distribuição Inteligente
CREATE TABLE IF NOT EXISTS public.dispatch_rules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  base_id UUID NOT NULL REFERENCES public.operational_bases(id) ON DELETE RESTRICT,
  max_search_radius_km INTEGER NOT NULL DEFAULT 25 CHECK (max_search_radius_km <= 100),
  offer_timeout_seconds INTEGER NOT NULL DEFAULT 45 CHECK (offer_timeout_seconds >= 15),
  prioritize_verified_badge BOOLEAN NOT NULL DEFAULT TRUE,
  min_driver_rating NUMERIC(3, 2) NOT NULL DEFAULT 4.20,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 11. NexDispatch — Direcionamentos e Atribuições do Motor
CREATE TABLE IF NOT EXISTS public.dispatch_assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  service_request_id UUID NOT NULL REFERENCES public.service_requests(id) ON DELETE CASCADE,
  driver_id UUID NOT NULL REFERENCES public.drivers(id) ON DELETE RESTRICT,
  dispatch_type TEXT NOT NULL CHECK (dispatch_type IN ('AUTO', 'FAVORITE', 'CORPORATE_PREF', 'ADMIN_MANUAL')),
  dispatched_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  status TEXT NOT NULL DEFAULT 'OFFERED',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 12. NexDispatch — Histórico de Distribuição
CREATE TABLE IF NOT EXISTS public.dispatch_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  service_request_id UUID NOT NULL REFERENCES public.service_requests(id) ON DELETE CASCADE,
  event_type TEXT NOT NULL,
  candidate_driver_id UUID REFERENCES public.drivers(id) ON DELETE SET NULL,
  details_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 13. NexDispatch — Operadores Favoritos (Cliente) e Preferenciais (Empresa)
CREATE TABLE IF NOT EXISTS public.operator_preferences (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  business_id UUID REFERENCES public.business_accounts(id) ON DELETE CASCADE,
  driver_id UUID NOT NULL REFERENCES public.drivers(id) ON DELETE CASCADE,
  preference_level TEXT NOT NULL DEFAULT 'FAVORITE' CHECK (preference_level IN ('FAVORITE', 'PREFERRED', 'BLOCKED')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 14. Rastreamento — Localizações do Operador em Serviço Ativo
CREATE TABLE IF NOT EXISTS public.driver_locations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  driver_id UUID NOT NULL REFERENCES public.drivers(id) ON DELETE CASCADE,
  service_request_id UUID REFERENCES public.service_requests(id) ON DELETE SET NULL,
  latitude NUMERIC(10, 7) NOT NULL,
  longitude NUMERIC(10, 7) NOT NULL,
  heading_degrees NUMERIC(5, 2),
  speed_kmh NUMERIC(5, 2),
  recorded_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 15. Rastreamento — Eventos Geográficos da Coleta
CREATE TABLE IF NOT EXISTS public.tracking_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  service_request_id UUID NOT NULL REFERENCES public.service_requests(id) ON DELETE CASCADE,
  driver_id UUID REFERENCES public.drivers(id) ON DELETE SET NULL,
  event_code TEXT NOT NULL,
  latitude NUMERIC(10, 7),
  longitude NUMERIC(10, 7),
  metadata_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
-- <<< FIM MIGRATION: 0004_services_dispatch_and_tracking.sql

-- >>> INICIO MIGRATION: 0005_nexpay_financial_core.sql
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
-- <<< FIM MIGRATION: 0005_nexpay_financial_core.sql

-- >>> INICIO MIGRATION: 0006_nexpartners_support_and_admin.sql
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
-- <<< FIM MIGRATION: 0006_nexpartners_support_and_admin.sql

-- >>> INICIO MIGRATION: 0007_rls_policies_and_storage.sql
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
-- <<< FIM MIGRATION: 0007_rls_policies_and_storage.sql

-- >>> INICIO MIGRATION: 0008_auth_rbac_rls_hardening.sql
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
-- <<< FIM MIGRATION: 0008_auth_rbac_rls_hardening.sql

-- >>> INICIO SEED: 0001_manhuacu_operational_base.sql
-- ============================================================================
-- NEXCOLETAS 2.0 — SEED 0001: BASE OPERACIONAL MANHUAÇU-MG E DADOS INICIAIS REAIS
-- Fase 01 — Fundação | Idempotente (ON CONFLICT DO NOTHING)
-- ============================================================================

-- 1. Base Operacional Oficial: Manhuaçu - MG (Raio até 100 km)
INSERT INTO public.operational_bases (code, name, city, state, country, latitude, longitude, max_radius_km, is_active)
VALUES (
  'BASE-MHU-MG-01',
  'Base Operacional Central — Manhuaçu',
  'Manhuaçu',
  'MG',
  'BR',
  -20.2572000,
  -42.0336000,
  100,
  TRUE
)
ON CONFLICT (code) DO NOTHING;

-- 2. Municípios da Região (Habilitação explícita conforme Seção 1.2)
WITH base AS (
  SELECT id FROM public.operational_bases WHERE code = 'BASE-MHU-MG-01' LIMIT 1
)
INSERT INTO public.covered_municipalities (base_id, name, state, ibge_code, distance_from_base_km, is_enabled)
SELECT
  base.id,
  m.name,
  'MG',
  m.ibge_code,
  m.distance_km,
  m.is_enabled
FROM base
CROSS JOIN (
  VALUES
    ('Manhuaçu', '3139409', 0.00, TRUE),
    ('Reduto', '3154150', 18.00, TRUE),
    ('Manhumirim', '3139508', 26.00, TRUE),
    ('Simonésia', '3167608', 28.00, TRUE),
    ('Matipó', '3140902', 43.00, TRUE),
    ('Abre Campo', '3100302', 64.00, TRUE),
    ('Caratinga', '3113404', 65.00, FALSE),
    ('Carangola', '3113305', 79.00, FALSE)
) AS m(name, ibge_code, distance_km, is_enabled)
ON CONFLICT (ibge_code) DO NOTHING;

-- 3. Categorias Iniciais de Serviços (Seção 7.3)
INSERT INTO public.service_categories (slug, name, description, additional_fee_cents, max_weight_kg, compatible_vehicles, is_active)
VALUES
  ('pequenas-encomendas', 'Pequenas encomendas', 'Pacotes leves, objetos pessoais e encomendas urbanas rápidas.', 0, 10.00, '["MOTO", "CARRO", "UTILITARIO"]'::jsonb, TRUE),
  ('documentos', 'Documentos', 'Malotes, contratos, notas fiscais e documentos com protocolo PIN.', 0, 2.00, '["MOTO", "BICICLETA", "CARRO"]'::jsonb, TRUE),
  ('produtos-comerciais', 'Produtos comerciais', 'Mercadorias de lojas, farmácias, autopeças e comércio local.', 200, 25.00, '["MOTO", "CARRO", "UTILITARIO"]'::jsonb, TRUE),
  ('coletas-empresariais', 'Coletas empresariais', 'Operações B2B programadas ou expressas para empresas cadastradas.', 500, 150.00, '["CARRO", "UTILITARIO", "CAMINHAO_LEVE"]'::jsonb, TRUE),
  ('entregas-locais', 'Entregas locais', 'Deslocamentos rápidos dentro do perímetro urbano de Manhuaçu.', 0, 15.00, '["MOTO", "CARRO"]'::jsonb, TRUE),
  ('servicos-personalizados', 'Serviços personalizados', 'Demandas logísticas especiais sob orçamento dinâmico regional.', 1000, 300.00, '["UTILITARIO", "CAMINHAO_LEVE"]'::jsonb, TRUE)
ON CONFLICT (slug) DO NOTHING;

-- 4. Departamentos Oficiais do NexSupport (Seção 13.1)
INSERT INTO public.support_departments (slug, name, description, is_active)
VALUES
  ('suporte-geral', 'Suporte Geral', 'Atendimento a clientes, dúvidas operacionais e acompanhamento de coletas.', TRUE),
  ('financeiro', 'Financeiro', 'Atendimento sobre NexPay, pagamentos PIX/cartão, conciliação e repasses.', TRUE),
  ('nexdriver', 'NexDriver', 'Suporte dedicado a operadores parceiros, aprovação documental e rotas.', TRUE),
  ('nexpartners', 'NexPartners', 'Suporte ao programa de afiliados, campanhas CPA/REV e saques semanais.', TRUE)
ON CONFLICT (slug) DO NOTHING;

-- 5. Versão Inicial da Tabela de Preços e Regras Financeiras Versionadas
WITH base AS (
  SELECT id FROM public.operational_bases WHERE code = 'BASE-MHU-MG-01' LIMIT 1
)
INSERT INTO public.pricing_versions (version_code, base_id, minimum_price_cents, base_fee_cents, per_km_cents, per_kg_additional_cents, urgency_multiplier_bps, is_active)
SELECT
  'PRC-MHU-2026-V1',
  base.id,
  1200, -- Preço mínimo: R$ 12,00 (1200 centavos)
  800,  -- Tarifa base: R$ 8,00 (800 centavos)
  220,  -- Por km: R$ 2,20 (220 centavos)
  50,   -- Adicional por kg acima da franquia: R$ 0,50
  10000,
  TRUE
FROM base
ON CONFLICT (version_code) DO NOTHING;

INSERT INTO public.commission_rules (rule_version, modality, platform_commission_bps, is_corporate, is_active)
VALUES
  ('COM-2026-V1-PADRAO', 'PADRAO', 1000, FALSE, TRUE), -- 10.00% (1000 bps)
  ('COM-2026-V1-B2B', 'CORPORATIVA', 800, TRUE, TRUE)  -- 8.00% (800 bps)
ON CONFLICT (rule_version) DO NOTHING;

INSERT INTO public.payout_rules (rule_version, target_wallet_type, min_withdrawal_cents, max_requests_per_week, reference_weekday, release_delay_hours, is_active)
VALUES
  ('PAYOUT-NEXPARTNER-V1', 'NEXPARTNER', 5000, 1, 1, 24, TRUE), -- Mínimo R$ 50,00 e 1 saque/semana
  ('PAYOUT-NEXDRIVER-V1', 'NEXDRIVER', 2000, 7, 1, 2, TRUE)
ON CONFLICT (rule_version) DO NOTHING;
-- <<< FIM SEED: 0001_manhuacu_operational_base.sql
