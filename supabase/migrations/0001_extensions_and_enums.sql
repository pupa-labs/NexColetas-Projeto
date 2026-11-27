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
