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
