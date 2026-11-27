/**
 * NEXCOLETAS 2.0 — SERVIÇO DE INSPEÇÃO DE MIGRATIONS E DOCUMENTAÇÃO OFICIAL
 * Fase 01 — Fundação
 */

import fs from 'fs';
import path from 'path';
import { PLANNED_DATABASE_TABLES } from '../../../shared/constants/index.ts';
import { MigrationFileSpec, PlannedTableSpec } from '../../../shared/types/index.ts';
import { executeRealSupabaseHealthCheck } from './healthService.ts';

const MIGRATION_CATALOG: Omit<MigrationFileSpec, 'sqlContent'>[] = [
  {
    id: '0001',
    filename: '0001_extensions_and_enums.sql',
    title: '0001 — Extensões PostgreSQL e Enums de Domínio',
    description: 'Habilita uuid-ossp, pgcrypto e declara os 7 tipos enumerados oficiais (app_role, driver_status, service_status, verification_status, payment_status, wallet_owner_type, commission_model).',
    tablesCreated: [],
  },
  {
    id: '0002',
    filename: '0002_identity_rbac_and_regions.sql',
    title: '0002 — Regiões Operacionais, Identidade, RBAC e Clientes',
    description: 'Cria bases operacionais (Manhuaçu-MG), municípios habilitados, profiles sincronizados via trigger com auth.users, user_roles, role_permissions, endereços, sessões e clientes.',
    tablesCreated: [
      'operational_bases',
      'covered_municipalities',
      'profiles',
      'user_roles',
      'role_permissions',
      'user_addresses',
      'user_sessions',
      'customers',
      'customer_companies',
    ],
  },
  {
    id: '0003',
    filename: '0003_drivers_businesses_and_verify.sql',
    title: '0003 — Operadores (NexDriver), Empresas B2B e NexVerify',
    description: 'Estrutura completa de operadores parceiros, veículos, disponibilidade online/offline, contas empresariais CNPJ e módulo NexVerify com Selo Oficial NexColetas.',
    tablesCreated: [
      'drivers',
      'driver_documents',
      'driver_vehicles',
      'driver_availability',
      'driver_preferences',
      'business_accounts',
      'business_members',
      'business_documents',
      'business_pricing',
      'verification_requests',
      'verification_documents',
      'verification_reviews',
      'verification_badges',
      'verification_history',
    ],
  },
  {
    id: '0004',
    filename: '0004_services_dispatch_and_tracking.sql',
    title: '0004 — Coletas, Precificação Versionada, NexDispatch e Rastreamento',
    description: 'Tabelas de solicitações de coleta com snapshot imutável de preço, separação entre oferta e atribuição (com trigger que bloqueia operadores não ativos), comprovantes, avaliações únicas e rastreamento.',
    tablesCreated: [
      'service_categories',
      'pricing_versions',
      'service_requests',
      'service_items',
      'service_offers',
      'service_assignments',
      'service_status_history',
      'service_proofs',
      'service_reviews',
      'dispatch_rules',
      'dispatch_assignments',
      'dispatch_history',
      'operator_preferences',
      'driver_locations',
      'tracking_events',
    ],
  },
  {
    id: '0005',
    filename: '0005_nexpay_financial_core.sql',
    title: '0005 — NexPay: Carteiras em Centavos, Ledger Imutável e Conciliação',
    description: 'Motor financeiro central com carteiras independentes (BIGINT centavos), ledger protegido por trigger contra UPDATE/DELETE, dívidas em dinheiro, compensações, pagamentos Mercado Pago e saques.',
    tablesCreated: [
      'commission_rules',
      'fee_rules',
      'payout_rules',
      'wallets',
      'wallet_transactions',
      'ledger_entries',
      'wallet_reservations',
      'driver_debts',
      'debt_compensations',
      'payments',
      'payment_webhooks',
      'refunds',
      'withdrawals',
      'settlements',
      'payment_reconciliations',
    ],
  },
  {
    id: '0006',
    filename: '0006_nexpartners_support_and_admin.sql',
    title: '0006 — NexPartners (Afiliados), NexSupport, Auditoria e Comunicação',
    description: 'Sistema de afiliados CPA/CTA/REV com saque semanal mínimo de R$ 50,00, atendimento online com IA somente-leitura, logs de auditoria imutáveis, configurações e notificações.',
    tablesCreated: [
      'affiliates',
      'affiliate_campaigns',
      'affiliate_clicks',
      'affiliate_attributions',
      'affiliate_referrals',
      'affiliate_conversions',
      'affiliate_commissions',
      'affiliate_payout_requests',
      'support_departments',
      'support_agents',
      'support_conversations',
      'support_messages',
      'support_assignments',
      'support_ai_sessions',
      'support_satisfaction',
      'admin_audit_logs',
      'system_settings',
      'notifications',
      'notification_preferences',
      'email_logs',
      'coupons',
      'promotions',
      'referrals',
    ],
  },
  {
    id: '0007',
    filename: '0007_rls_policies_and_storage.sql',
    title: '0007 — Políticas Row Level Security (RLS) e Storage Privado',
    description: 'Habilita RLS em todas as tabelas com funções SECURITY DEFINER seguras, bloqueia escrita financeira pelo frontend e configura políticas de isolamento para os 6 buckets privados.',
    tablesCreated: [],
  },
  {
    id: '0008',
    filename: '0008_auth_rbac_rls_hardening.sql',
    title: '0008 — Endurecimento RLS de Autenticação, Perfis, Empresas, Afiliados e RBAC (Etapa C)',
    description: 'Adiciona políticas RLS de leitura isolada para user_sessions, business_accounts, business_members, affiliates e role_permissions, trigger anti-adulteração em profiles, guarda de escrita em user_roles e índices de sessão/RBAC.',
    tablesCreated: [],
  },
];

function safeReadFile(relativePath: string): string {
  try {
    const fullPath = path.resolve(process.cwd(), relativePath);
    if (fs.existsSync(fullPath)) {
      return fs.readFileSync(fullPath, 'utf8');
    }
  } catch {
    // fallback vazio se não encontrado
  }
  return '';
}

export async function getMigrationsAndSchemaStatus(): Promise<{
  migrations: MigrationFileSpec[];
  seedSql: string;
  consolidatedSql: string;
  tables: PlannedTableSpec[];
  summary: {
    totalMigrations: number;
    totalPlannedTables: number;
    deployedTablesCount: number;
    isSchemaFullyDeployed: boolean;
  };
}> {
  const health = await executeRealSupabaseHealthCheck();
  const remoteTables = new Set(health.supabase.exposedTables);

  const migrations: MigrationFileSpec[] = MIGRATION_CATALOG.map((item) => ({
    ...item,
    sqlContent: safeReadFile(`supabase/migrations/${item.filename}`),
  }));

  const seedSql = safeReadFile('supabase/seed/0001_manhuacu_operational_base.sql');

  const consolidatedSql = [
    '-- ============================================================================',
    '-- NEXCOLETAS 2.0 — SCRIPT CONSOLIDADO NÃO-DESTRUTIVO (FASE 01 — FUNDAÇÃO)',
    '-- Compatível com execução direta no Supabase SQL Editor (Idempotente)',
    '-- ============================================================================\n',
    ...migrations.map((m) => m.sqlContent || ''),
    '\n-- SEED INICIAL: BASE OPERACIONAL MANHUAÇU - MG',
    seedSql,
  ].join('\n\n');

  const tables: PlannedTableSpec[] = PLANNED_DATABASE_TABLES.map((t) => ({
    ...t,
    existsInRemote: remoteTables.has(t.tableName),
  }));

  const deployedTablesCount = tables.filter((t) => t.existsInRemote).length;

  return {
    migrations,
    seedSql,
    consolidatedSql,
    tables,
    summary: {
      totalMigrations: migrations.length,
      totalPlannedTables: tables.length,
      deployedTablesCount,
      isSchemaFullyDeployed: deployedTablesCount === tables.length,
    },
  };
}

export function getOfficialDocumentationFiles(): Array<{
  id: string;
  filename: string;
  title: string;
  content: string;
}> {
  const docsCatalog = [
    { id: 'architecture', filename: 'ARCHITECTURE.md', title: 'Arquitetura Geral do Sistema' },
    { id: 'database', filename: 'DATABASE.md', title: 'Modelagem de Banco de Dados Supabase' },
    { id: 'security', filename: 'SECURITY.md', title: 'Segurança, RBAC, RLS e LGPD' },
    { id: 'api', filename: 'API.md', title: 'Especificação da API REST Backend' },
    { id: 'deployment', filename: 'DEPLOYMENT.md', title: 'Guia de Deploy (Hostinger + Supabase)' },
    { id: 'testing', filename: 'TESTING.md', title: 'Estratégia de Testes e Qualidade' },
  ];

  return docsCatalog.map((doc) => ({
    ...doc,
    content: safeReadFile(`docs/${doc.filename}`),
  }));
}
