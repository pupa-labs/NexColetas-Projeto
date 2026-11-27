/**
 * NEXCOLETAS 2.0 — AUDITORIA ESTRUTURAL DE MIGRATIONS E TESTES REAIS DE RLS POSTGRESQL (ETAPA C)
 *
 * Parte 1: Auditoria estática e estrutural completa das migrations 0001–0008, seed e contrato backend.
 * Parte 2: Isolamento real de Service Role (nunca exposta no frontend).
 * Parte 3: Testes reais de isolamento RLS diretamente no PostgreSQL via PostgREST + JWT do Supabase Auth
 *          (sem depender da UI ou do middleware Express), cobrindo as 8 regras obrigatórias da Etapa C.
 *          - Quando 76/76 tabelas estiverem implantadas no Supabase remoto, executa os 8 testes reais com
 *            usuários efêmeros e realiza limpeza total no bloco finally.
 *          - Quando o banco remoto estiver em 0/76 tabelas (pendente execução no SQL Editor), reporta
 *            honestamente o estado real (fail-closed) e marca os testes de linha como skipped sem mascarar falha.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';
import { createClient } from '@supabase/supabase-js';
import { PLANNED_DATABASE_TABLES } from '../shared/constants/index.ts';
import { executeRealSupabaseHealthCheck } from '../apps/api/services/healthService.ts';
import { getSupabaseAdminClient } from '../apps/api/lib/supabaseAdmin.ts';

dotenv.config();

const MIGRATIONS_DIR = path.resolve(process.cwd(), 'supabase/migrations');
const CONSOLIDATED_FILE = path.resolve(process.cwd(), 'supabase/consolidated/nexcoletas_0001_0008_plus_seed.sql');

const EXPECTED_MIGRATIONS = [
  '0001_extensions_and_enums.sql',
  '0002_identity_rbac_and_regions.sql',
  '0003_drivers_businesses_and_verify.sql',
  '0004_services_dispatch_and_tracking.sql',
  '0005_nexpay_financial_core.sql',
  '0006_nexpartners_support_and_admin.sql',
  '0007_rls_policies_and_storage.sql',
  '0008_auth_rbac_rls_hardening.sql',
];

function walkFiles(dir: string): string[] {
  if (!fs.existsSync(dir)) return [];
  const results: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkFiles(full));
    } else if (/\.(ts|tsx|js|jsx)$/.test(entry.name)) {
      results.push(full);
    }
  }
  return results;
}

test('R1 — Auditoria Estrutural Completa das Migrations 0001–0008 (76 tabelas, FKs, funções, zero SQL destrutivo)', () => {
  const actualFiles = fs.readdirSync(MIGRATIONS_DIR).filter((f) => f.endsWith('.sql')).sort();
  assert.deepEqual(actualFiles, EXPECTED_MIGRATIONS, 'Lista de migrations 0001–0008 deve estar completa e ordenada');

  const createdTables = new Set<string>();
  const definedFunctions = new Set<string>();
  const migrationContents: Record<string, string> = {};

  for (const file of EXPECTED_MIGRATIONS) {
    const sql = fs.readFileSync(path.join(MIGRATIONS_DIR, file), 'utf8');
    migrationContents[file] = sql;

    const executableSql = sql
      .replace(/--.*$/gm, '')
      .replace(/\/\*[\s\S]*?\*\//g, '');

    // 1. Nenhuma operação destrutiva permitida no SQL executável
    assert.equal(/\bDROP\s+TABLE\b/i.test(executableSql), false, `${file} não pode conter DROP TABLE`);
    assert.equal(/\bTRUNCATE\s+/i.test(executableSql), false, `${file} não pode conter TRUNCATE`);
    assert.equal(/\bFORCE\s+ROW\s+LEVEL\s+SECURITY\b/i.test(executableSql), false, `${file} não pode usar FORCE ROW LEVEL SECURITY`);

    // 2. Coletar tabelas criadas nesta migration
    const tableRegex = /CREATE\s+TABLE\s+IF\s+NOT\s+EXISTS\s+public\.([a-z0-9_]+)/gi;
    let m: RegExpExecArray | null;
    while ((m = tableRegex.exec(sql)) !== null) {
      createdTables.add(m[1]);
    }

    // 3. Verificar integridade referencial e ordem de dependências (nenhuma FK para tabela futura)
    const fkRegex = /REFERENCES\s+public\.([a-z0-9_]+)\s*\(/gi;
    while ((m = fkRegex.exec(sql)) !== null) {
      const targetTable = m[1];
      assert.equal(
        createdTables.has(targetTable),
        true,
        `${file} referencia public.${targetTable}, que precisa existir na mesma ou em migration anterior`,
      );
    }

    // 4. Coletar funções definidas no schema public
    const fnRegex = /CREATE\s+OR\s+REPLACE\s+FUNCTION\s+public\.([a-z0-9_]+)\s*\(/gi;
    while ((m = fnRegex.exec(sql)) !== null) {
      definedFunctions.add(m[1]);
    }
  }

  // 5. Exatamente 76 tabelas correspondentes ao catálogo oficial
  assert.equal(createdTables.size, 76, `Esperado exatamente 76 tabelas nas migrations, encontrado ${createdTables.size}`);
  const plannedSet = new Set(PLANNED_DATABASE_TABLES.map((t) => t.tableName));
  assert.equal(plannedSet.size, 76, 'Catálogo PLANNED_DATABASE_TABLES deve ter 76 tabelas');
  for (const planned of plannedSet) {
    assert.equal(createdTables.has(planned), true, `Tabela planejada ausente nas migrations: ${planned}`);
  }

  // 6. Toda função public.<fn>() invocada em 0007 e 0008 deve existir em 0001–0008
  for (const rlsFile of ['0007_rls_policies_and_storage.sql', '0008_auth_rbac_rls_hardening.sql']) {
    const sql = migrationContents[rlsFile]
      .replace(/--.*$/gm, '')
      .replace(/\/\*[\s\S]*?\*\//g, '');
    const callRegex = /\bpublic\.([a-z0-9_]+)\s*\(/gi;
    let m: RegExpExecArray | null;
    while ((m = callRegex.exec(sql)) !== null) {
      const symbolName = m[1];
      if (createdTables.has(symbolName)) continue; // ex: CREATE INDEX ... ON public.user_roles (...)
      assert.equal(
        definedFunctions.has(symbolName),
        true,
        `${rlsFile} invoca função inexistente public.${symbolName}()`,
      );
    }
  }

  // 7. Regressões específicas corrigidas na auditoria da Etapa C
  const sql0008 = migrationContents['0008_auth_rbac_rls_hardening.sql'];
  assert.equal(sql0008.includes('auth_has_role'), false, '0008 não pode referenciar auth_has_role inexistente');
  assert.equal(sql0008.includes('business_account_id'), false, '0008 deve usar business_id em business_members');
  assert.equal(sql0008.includes('public.is_business_member('), true, '0008 deve usar SECURITY DEFINER is_business_member para evitar recursão RLS');
  assert.equal(sql0008.includes('public.is_business_owner('), true, '0008 deve usar SECURITY DEFINER is_business_owner para evitar recursão RLS');
  assert.equal(sql0008.includes('DROP POLICY IF EXISTS "superadmin_manage_user_roles"'), true, '0008 deve substituir política antiga sem WITH CHECK explícito');
  assert.equal(sql0008.includes('trg_prevent_profile_privilege_tampering'), true, '0008 deve instalar trigger anti-adulteração em profiles');

  // 8. Script consolidado gerado e sincronizado
  assert.equal(fs.existsSync(CONSOLIDATED_FILE), true, 'Script consolidado deve existir em supabase/consolidated/');
  const consolidated = fs.readFileSync(CONSOLIDATED_FILE, 'utf8');
  const consolidatedExecutable = consolidated.replace(/--.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '');
  assert.equal(consolidated.includes('0008_auth_rbac_rls_hardening.sql'), true);
  assert.equal(consolidated.includes('0001_manhuacu_operational_base.sql'), true);
  assert.equal(/\bDROP\s+TABLE\b/i.test(consolidatedExecutable), false);
  assert.equal(/\bTRUNCATE\s+/i.test(consolidatedExecutable), false);
});

test('R2 — Alinhamento de Colunas Backend (authService.ts e auditService.ts) e Regra 8 (Service Role exclusiva no backend)', () => {
  const authServiceCode = fs.readFileSync(path.resolve(process.cwd(), 'apps/api/services/authService.ts'), 'utf8');
  const auditServiceCode = fs.readFileSync(path.resolve(process.cwd(), 'apps/api/services/auditService.ts'), 'utf8');

  assert.equal(authServiceCode.includes('business_account_id'), false, 'authService.ts não pode usar business_account_id inexistente');
  assert.equal(authServiceCode.includes('business_id:'), true, 'authService.ts deve gravar business_id em business_members');
  assert.equal(auditServiceCode.includes('action_key:'), true, 'auditService.ts deve gravar action_key em admin_audit_logs');
  assert.equal(auditServiceCode.includes('target_table:'), true, 'auditService.ts deve gravar target_table em admin_audit_logs');
  assert.equal(auditServiceCode.includes('new_value_json:'), true, 'auditService.ts deve gravar new_value_json em admin_audit_logs');

  // Regra 8: Nenhuma leitura de env SERVICE_ROLE, uso de getSupabaseAdminClient ou valor da chave no frontend
  const actualServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
  const frontendFiles = [
    ...walkFiles(path.resolve(process.cwd(), 'apps/web')),
    ...walkFiles(path.resolve(process.cwd(), 'src')),
  ];
  assert.ok(frontendFiles.length > 0, 'Arquivos frontend devem existir');

  for (const file of frontendFiles) {
    const content = fs.readFileSync(file, 'utf8');
    assert.equal(/import\.meta\.env\.[A-Z0-9_]*SERVICE_ROLE/i.test(content), false, `Acesso proibido via import.meta.env à service role em ${file}`);
    assert.equal(/process\.env\.[A-Z0-9_]*SERVICE_ROLE/i.test(content), false, `Acesso proibido via process.env à service role em ${file}`);
    assert.equal(content.includes('getSupabaseAdminClient'), false, `Uso proibido de getSupabaseAdminClient no frontend em ${file}`);
    if (actualServiceRoleKey.length > 16) {
      assert.equal(content.includes(actualServiceRoleKey), false, `Valor literal de SUPABASE_SERVICE_ROLE_KEY vazado em ${file}`);
    }
  }
});

test('R3 — Isolamento Real PostgreSQL via PostgREST + JWT Supabase Auth (8 Regras Obrigatórias de RLS)', async (t) => {
  const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const supabaseAnonKey = process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY;
  assert.ok(supabaseUrl, 'SUPABASE_URL deve estar configurada');
  assert.ok(supabaseAnonKey, 'SUPABASE_ANON_KEY deve estar configurada');

  const health = await executeRealSupabaseHealthCheck();
  const { deployedTablesCount, totalPlannedTables } = health.supabase.schemaReadiness;

  // Fail-closed check com ANON KEY diretamente no PostgREST (funciona com 0/76 ou 76/76)
  const anonClient = createClient(supabaseUrl, supabaseAnonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  for (const sensitiveTable of ['profiles', 'customers', 'drivers', 'business_accounts', 'affiliates', 'wallets', 'admin_audit_logs']) {
    const { data } = await anonClient.from(sensitiveTable).select('*').limit(1);
    assert.equal(
      Array.isArray(data) ? data.length : 0,
      0,
      `Anon key jamais pode ler registros de ${sensitiveTable}`,
    );
  }

  if (deployedTablesCount < totalPlannedTables) {
    t.skip(
      `PENDING_SCHEMA_DEPLOYMENT: banco remoto reporta ${deployedTablesCount}/${totalPlannedTables} tabelas implantadas. ` +
      'Execute supabase/consolidated/nexcoletas_0001_0008_plus_seed.sql no Supabase SQL Editor e reexecute `npm run test:rls` para provar as 8 regras RLS ao vivo.',
    );
    return;
  }

  // Banco remoto está com 76/76 tabelas implantadas — executar os 8 testes reais de RLS diretamente no PostgreSQL!
  const admin = getSupabaseAdminClient();
  const suffix = `rls-${Date.now()}`;
  const password = `NexRls#${Date.now()}!`;
  const createdUserIds: string[] = [];

  async function createTestUser(label: string, role: string, fullName: string) {
    const email = `audit.${label}.${suffix}@nexcoletas-test.local`;
    const { data, error } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { full_name: fullName },
      app_metadata: { roles: [role], primary_role: role },
    });
    assert.ifError(error);
    assert.ok(data.user);
    createdUserIds.push(data.user.id);

    await admin.from('profiles').upsert({
      id: data.user.id,
      full_name: fullName,
      email,
      is_active: true,
    }, { onConflict: 'id' });

    await admin.from('user_roles').upsert({
      user_id: data.user.id,
      role,
      is_active: true,
    }, { onConflict: 'user_id,role' });

    const userClient = createClient(supabaseUrl!, supabaseAnonKey!, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const signIn = await userClient.auth.signInWithPassword({ email, password });
    assert.ifError(signIn.error);
    return { userId: data.user.id, email, client: userClient };
  }

  try {
    const clienteA = await createTestUser('cli-a', 'CUSTOMER', 'Cliente A RLS');
    const clienteB = await createTestUser('cli-b', 'CUSTOMER', 'Cliente B RLS');
    const driverA = await createTestUser('drv-a', 'NEXDRIVER', 'Driver A RLS');
    const driverB = await createTestUser('drv-b', 'NEXDRIVER', 'Driver B RLS');
    const empresaA = await createTestUser('biz-a', 'BUSINESS', 'Empresa A RLS');
    const empresaB = await createTestUser('biz-b', 'BUSINESS', 'Empresa B RLS');
    const afiliadoA = await createTestUser('aff-a', 'AFFILIATE', 'Afiliado A RLS');
    const afiliadoB = await createTestUser('aff-b', 'AFFILIATE', 'Afiliado B RLS');
    const suporte = await createTestUser('sup', 'SUPPORT', 'Suporte RLS');

    // Popular registros de domínio via service_role (backend)
    await admin.from('customers').insert([
      { user_id: clienteA.userId, document_type: 'CPF' },
      { user_id: clienteB.userId, document_type: 'CPF' },
    ]);

    const { data: drvRows } = await admin.from('drivers').insert([
      { user_id: driverA.userId, status: 'PENDING_REVIEW' },
      { user_id: driverB.userId, status: 'PENDING_REVIEW' },
    ]).select('id, user_id');
    const driverAId = drvRows!.find((r) => r.user_id === driverA.userId)!.id;
    const driverBId = drvRows!.find((r) => r.user_id === driverB.userId)!.id;

    const { data: bizRows } = await admin.from('business_accounts').insert([
      { owner_user_id: empresaA.userId, legal_name: 'Empresa A LTDA', cnpj: `111111110001${String(Date.now()).slice(-2)}` },
      { owner_user_id: empresaB.userId, legal_name: 'Empresa B LTDA', cnpj: `222222220001${String(Date.now()).slice(-2)}` },
    ]).select('id, owner_user_id');
    const bizAId = bizRows!.find((r) => r.owner_user_id === empresaA.userId)!.id;
    const bizBId = bizRows!.find((r) => r.owner_user_id === empresaB.userId)!.id;

    await admin.from('business_members').insert([
      { business_id: bizAId, user_id: empresaA.userId, member_role: 'OWNER', is_active: true },
      { business_id: bizBId, user_id: empresaB.userId, member_role: 'OWNER', is_active: true },
    ]);

    const { data: affRows } = await admin.from('affiliates').insert([
      { user_id: afiliadoA.userId, referral_slug: `affa-${Date.now()}` },
      { user_id: afiliadoB.userId, referral_slug: `affb-${Date.now()}` },
    ]).select('id, user_id');
    const affAId = affRows!.find((r) => r.user_id === afiliadoA.userId)!.id;
    const affBId = affRows!.find((r) => r.user_id === afiliadoB.userId)!.id;

    await admin.from('wallets').insert([
      { owner_user_id: driverA.userId, wallet_type: 'NEXDRIVER', available_balance_cents: 0 },
      { owner_user_id: driverB.userId, wallet_type: 'NEXDRIVER', available_balance_cents: 0 },
      { owner_user_id: afiliadoA.userId, wallet_type: 'NEXPARTNER', available_balance_cents: 0 },
      { owner_user_id: afiliadoB.userId, wallet_type: 'NEXPARTNER', available_balance_cents: 0 },
    ]);

    await admin.from('admin_audit_logs').insert({
      actor_user_id: null,
      actor_role: 'SUPERADMIN',
      action_key: 'RLS_AUDIT_PROBE',
      target_table: 'profiles',
      new_value_json: { probe: suffix },
    });

    // REGRA 1: Cliente A não acessa dados de Cliente B
    const r1Own = await clienteA.client.from('customers').select('user_id').eq('user_id', clienteA.userId);
    const r1Other = await clienteA.client.from('customers').select('user_id').eq('user_id', clienteB.userId);
    assert.equal(r1Own.data?.length, 1, 'Regra 1: Cliente A deve ver seu próprio registro');
    assert.equal(r1Other.data?.length ?? 0, 0, 'Regra 1: Cliente A NÃO pode ver Cliente B');

    // REGRA 2: NexDriver A não acessa dados privados de NexDriver B
    const r2Own = await driverA.client.from('drivers').select('id').eq('id', driverAId);
    const r2Other = await driverA.client.from('drivers').select('id').eq('id', driverBId);
    const r2WalletOther = await driverA.client.from('wallets').select('id').eq('owner_user_id', driverB.userId);
    assert.equal(r2Own.data?.length, 1, 'Regra 2: NexDriver A deve ver seus próprios dados');
    assert.equal(r2Other.data?.length ?? 0, 0, 'Regra 2: NexDriver A NÃO pode ver NexDriver B');
    assert.equal(r2WalletOther.data?.length ?? 0, 0, 'Regra 2: NexDriver A NÃO pode ver carteira de NexDriver B');

    // REGRA 3: Empresa A não acessa informações de Empresa B (e sem recursão 42P17)
    const r3Own = await empresaA.client.from('business_accounts').select('id').eq('id', bizAId);
    assert.ifError(r3Own.error);
    const r3Other = await empresaA.client.from('business_accounts').select('id').eq('id', bizBId);
    assert.ifError(r3Other.error);
    assert.equal(r3Own.data?.length, 1, 'Regra 3: Empresa A deve ver sua própria conta');
    assert.equal(r3Other.data?.length ?? 0, 0, 'Regra 3: Empresa A NÃO pode ver Empresa B');

    // REGRA 4: Afiliado A não acessa dados nem carteira financeira de Afiliado B
    const r4Own = await afiliadoA.client.from('affiliates').select('id').eq('id', affAId);
    const r4Other = await afiliadoA.client.from('affiliates').select('id').eq('id', affBId);
    const r4WalletOther = await afiliadoA.client.from('wallets').select('id').eq('owner_user_id', afiliadoB.userId);
    assert.equal(r4Own.data?.length, 1, 'Regra 4: Afiliado A deve ver seu próprio cadastro');
    assert.equal(r4Other.data?.length ?? 0, 0, 'Regra 4: Afiliado A NÃO pode ver Afiliado B');
    assert.equal(r4WalletOther.data?.length ?? 0, 0, 'Regra 4: Afiliado A NÃO pode ver carteira de Afiliado B');

    // REGRA 5: Usuário comum não altera suas próprias permissões nem desativa/altera email via PostgREST
    const r5RoleInsert = await clienteA.client.from('user_roles').insert({
      user_id: clienteA.userId,
      role: 'SUPERADMIN',
      is_active: true,
    });
    assert.ok(r5RoleInsert.error, 'Regra 5: PostgreSQL RLS deve rejeitar auto-escalonamento em user_roles');

    const r5TamperProfile = await clienteA.client
      .from('profiles')
      .update({ is_active: false })
      .eq('id', clienteA.userId);
    assert.ok(r5TamperProfile.error, 'Regra 5: Trigger anti-adulteração deve rejeitar alteração direta de is_active em profiles');

    // REGRA 6: Usuário comum não acessa dados administrativos (admin_audit_logs)
    const r6Audit = await clienteA.client.from('admin_audit_logs').select('id').limit(5);
    assert.equal(r6Audit.data?.length ?? 0, 0, 'Regra 6: Usuário comum NÃO pode ler admin_audit_logs');

    // REGRA 7: Equipe de suporte respeita limites de acesso (vê customers, NÃO vê financeiro/audit/drivers/affiliates/roles)
    const r7Customers = await suporte.client.from('customers').select('user_id').eq('user_id', clienteA.userId);
    const r7Wallets = await suporte.client.from('wallets').select('id').limit(5);
    const r7Audit = await suporte.client.from('admin_audit_logs').select('id').limit(5);
    const r7Drivers = await suporte.client.from('drivers').select('id').limit(5);
    const r7Affiliates = await suporte.client.from('affiliates').select('id').limit(5);
    const r7Escalate = await suporte.client.from('user_roles').insert({
      user_id: suporte.userId,
      role: 'SUPERADMIN',
      is_active: true,
    });
    assert.equal(r7Customers.data?.length, 1, 'Regra 7: SUPPORT pode visualizar customers para atendimento');
    assert.equal(r7Wallets.data?.length ?? 0, 0, 'Regra 7: SUPPORT NÃO pode acessar wallets');
    assert.equal(r7Audit.data?.length ?? 0, 0, 'Regra 7: SUPPORT NÃO pode acessar admin_audit_logs');
    assert.equal(r7Drivers.data?.length ?? 0, 0, 'Regra 7: SUPPORT NÃO pode acessar drivers privados');
    assert.equal(r7Affiliates.data?.length ?? 0, 0, 'Regra 7: SUPPORT NÃO pode acessar dados de afiliados');
    assert.ok(r7Escalate.error, 'Regra 7: SUPPORT NÃO pode alterar user_roles');
  } finally {
    // Limpeza estrita em ordem reversa de FK para não deixar resíduos no projeto único Supabase
    await admin.from('admin_audit_logs').delete().eq('action_key', 'RLS_AUDIT_PROBE');
    if (createdUserIds.length > 0) {
      await admin.from('wallets').delete().in('owner_user_id', createdUserIds);
      await admin.from('affiliates').delete().in('user_id', createdUserIds);
      await admin.from('business_members').delete().in('user_id', createdUserIds);
      await admin.from('business_accounts').delete().in('owner_user_id', createdUserIds);
      await admin.from('drivers').delete().in('user_id', createdUserIds);
      await admin.from('customers').delete().in('user_id', createdUserIds);
      await admin.from('user_roles').delete().in('user_id', createdUserIds);
      await admin.from('profiles').delete().in('id', createdUserIds);
      for (const uid of createdUserIds) {
        await admin.auth.admin.deleteUser(uid);
      }
    }
  }
});
