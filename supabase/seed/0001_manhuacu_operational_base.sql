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
