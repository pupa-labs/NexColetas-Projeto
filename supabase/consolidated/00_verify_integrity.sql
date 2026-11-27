-- ============================================================================
-- NEXCOLETAS 2.0 — VERIFICACAO DE INTEGRIDADE POS-IMPLANTACAO (SOMENTE LEITURA)
-- Execute no Supabase SQL Editor APOS aplicar nexcoletas_0001_0008_plus_seed.sql
-- ============================================================================

-- 1. Total de tabelas implantadas no schema public (esperado: 76)
SELECT
  COUNT(*) AS total_tabelas_public,
  COUNT(*) FILTER (WHERE rowsecurity = TRUE) AS total_tabelas_com_rls_ativo
FROM pg_tables
WHERE schemaname = 'public';

-- 2. Verificar se ha alguma tabela sem RLS ativo (esperado: 0 linhas)
SELECT tablename AS tabela_sem_rls
FROM pg_tables
WHERE schemaname = 'public'
  AND rowsecurity = FALSE
ORDER BY tablename;

-- 3. Contagem de politicas RLS, funcoes SECURITY DEFINER e triggers de seguranca
SELECT
  (SELECT COUNT(*) FROM pg_policies WHERE schemaname = 'public') AS total_politicas_rls_public,
  (SELECT COUNT(*) FROM pg_policies WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname LIKE 'nex_storage_%') AS total_politicas_storage,
  (SELECT COUNT(*) FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace WHERE n.nspname = 'public' AND p.proname IN ('has_role', 'is_staff', 'is_business_member', 'is_business_owner', 'is_driver_owner', 'is_affiliate_owner', 'is_assigned_driver_for_service', 'can_access_support_conversation', 'prevent_profile_privilege_tampering', 'prevent_ledger_mutation', 'validate_driver_active_before_assignment')) AS total_funcoes_criticas_esperado_11;

-- 4. Verificar os 6 buckets privados no Supabase Storage (esperado: 6 linhas com public = false)
SELECT id, public, file_size_limit
FROM storage.buckets
WHERE id IN (
  'user-avatars',
  'driver-documents',
  'business-documents',
  'service-attachments',
  'delivery-proofs',
  'support-attachments'
)
ORDER BY id;

-- 5. Verificar seed operacional de Manhuacu - MG (esperado: 1 base, 14 municipios, 10 permissoes/categorias/regras)
SELECT
  (SELECT COUNT(*) FROM public.operational_bases) AS bases_operacionais,
  (SELECT COUNT(*) FROM public.covered_municipalities) AS municipios_cobertura,
  (SELECT COUNT(*) FROM public.service_categories) AS categorias_servico,
  (SELECT COUNT(*) FROM public.support_departments) AS departamentos_suporte,
  (SELECT COUNT(*) FROM public.system_settings) AS configuracoes_sistema;

-- 6. Verificar se ha registros financeiros ficticios (esperado: todos 0)
SELECT
  (SELECT COUNT(*) FROM public.wallets) AS wallets,
  (SELECT COUNT(*) FROM public.wallet_transactions) AS wallet_transactions,
  (SELECT COUNT(*) FROM public.ledger_entries) AS ledger_entries,
  (SELECT COUNT(*) FROM public.payments) AS payments,
  (SELECT COUNT(*) FROM public.withdrawals) AS withdrawals;
