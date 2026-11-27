# NEXCOLETAS 2.0 — MODELAGEM DE BANCO DE DADOS (SUPABASE POSTGRESQL)

**Fase:** 01 — Fundação  
**Total de Tabelas Planejadas:** 76 tabelas distribuídas em 7 migrations versionadas  
**Política de Ambiente Único:** Todas as migrations utilizam `CREATE TABLE IF NOT EXISTS`, blocos `DO $$ ... EXCEPTION WHEN duplicate_object` e `ON CONFLICT DO NOTHING` para impedir qualquer perda de dados em ambiente compartilhado.

---

## 1. Regras Fundamentais de Modelagem

1. **Valores Monetários em Centavos Inteiros (`BIGINT`)**:
   - Nenhum valor financeiro utiliza `FLOAT`, `REAL` ou ponto flutuante.
   - Colunas como `available_balance_cents`, `total_amount_cents`, `platform_commission_cents`, `cash_received_cents` e `min_withdrawal_cents` armazenam valores em centavos inteiros (`R$ 50,00 = 5000`).
2. **Imutabilidade do Ledger e Auditoria**:
   - As tabelas `public.ledger_entries`, `public.wallet_transactions` e `public.admin_audit_logs` possuem a trigger `public.prevent_ledger_mutation()`, que bloqueia qualquer comando `UPDATE` ou `DELETE` diretamente no motor PostgreSQL.
3. **Versionamento de Regras Comerciais**:
   - Alterações em `pricing_versions`, `commission_rules`, `fee_rules` e `payout_rules` geram novas versões e nunca alteram coletas ou transações já consolidadas (`service_requests` armazena `pricing_version_id` e `pricing_snapshot_json`).
4. **Trava de Elegibilidade Operacional**:
   - A trigger `public.enforce_active_driver_on_assignment()` na tabela `public.service_assignments` bloqueia no nível do banco qualquer tentativa de atribuir uma coleta a um operador cujo `status` em `public.drivers` seja diferente de `'ATIVO'`.

---

## 2. Catálogo de Migrations Versionadas (`supabase/migrations/`)

| Ordem | Arquivo | Escopo Principal |
| :--- | :--- | :--- |
| `0001` | `0001_extensions_and_enums.sql` | Extensões `uuid-ossp`, `pgcrypto` e 7 Enums (`app_role`, `driver_status`, `service_status`, `verification_status`, `payment_status`, `wallet_owner_type`, `commission_model`). |
| `0002` | `0002_identity_rbac_and_regions.sql` | `operational_bases`, `covered_municipalities`, `profiles`, `user_roles`, `role_permissions`, `user_addresses`, `user_sessions`, `customers`, `customer_companies` + Trigger `on_auth_user_created`. |
| `0003` | `0003_drivers_businesses_and_verify.sql` | `drivers`, `driver_documents`, `driver_vehicles`, `driver_availability`, `driver_preferences`, `business_accounts`, `business_members`, `business_documents`, `business_pricing` e módulo `NexVerify` (`verification_requests`, `verification_documents`, `verification_reviews`, `verification_badges`, `verification_history`). |
| `0004` | `0004_services_dispatch_and_tracking.sql` | `service_categories`, `pricing_versions`, `service_requests`, `service_items`, `service_offers`, `service_assignments`, `service_status_history`, `service_proofs`, `service_reviews`, `dispatch_rules`, `dispatch_assignments`, `dispatch_history`, `operator_preferences`, `driver_locations`, `tracking_events`. |
| `0005` | `0005_nexpay_financial_core.sql` | `commission_rules`, `fee_rules`, `payout_rules`, `wallets`, `wallet_transactions`, `ledger_entries`, `wallet_reservations`, `driver_debts`, `debt_compensations`, `payments`, `payment_webhooks`, `refunds`, `withdrawals`, `settlements`, `payment_reconciliations`. |
| `0006` | `0006_nexpartners_support_and_admin.sql` | `affiliates`, `affiliate_campaigns`, `affiliate_clicks`, `affiliate_attributions`, `affiliate_referrals`, `affiliate_conversions`, `affiliate_commissions`, `affiliate_payout_requests`, `support_departments`, `support_agents`, `support_conversations`, `support_messages`, `support_assignments`, `support_ai_sessions`, `support_satisfaction`, `admin_audit_logs`, `system_settings`, `notifications`, `notification_preferences`, `email_logs`, `coupons`, `promotions`, `referrals`. |
| `0007` | `0007_rls_policies_and_storage.sql` | Funções `has_role` e `is_staff`, ativação de RLS em todas as tabelas e políticas para os 6 buckets privados do Supabase Storage. |
