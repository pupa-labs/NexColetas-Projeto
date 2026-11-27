/**
 * NEXCOLETAS 2.0 — SUÍTE DE TESTES AUTOMATIZADOS (ETAPA C — LOGIN, CADASTRO, SESSÃO E RBAC)
 *
 * Executa testes unitários e testes reais de integração contra a API Express e o Supabase Auth,
 * criando usuários efêmeros de teste e removendo-os obrigatoriamente ao final (higiene do projeto único).
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import test, { after, before } from 'node:test';
import { createClient } from '@supabase/supabase-js';

import { createApiApp } from '../apps/api/app.ts';
import { getServerSecrets } from '../apps/api/config/env.ts';
import { getSupabaseAdminClient } from '../apps/api/lib/supabaseAdmin.ts';
import {
  getDefaultRouteForRoles,
  isValidCnpj,
  isValidCpf,
  PORTAL_ACCESS_POLICIES,
  RegisterAccountRequestSchema,
} from '../shared/schemas/index.ts';
import { AppRole } from '../shared/types/index.ts';

let server: http.Server;
let baseUrl = '';
const createdTestUserIds: string[] = [];

const runId = `${Date.now()}-${Math.floor(Math.random() * 10000)}`;
const TEST_PASS = 'NexTeste2026!';

// CPFs e CNPJs matematicamente válidos apenas para testes sintéticos
const SAMPLE_CPF_CUSTOMER = '52998224725';
const SAMPLE_CPF_DRIVER = '11144477735';
const SAMPLE_CNPJ_BUSINESS = '11222333000181';
const SAMPLE_CPF_AFFILIATE = '39053344705';

function makeTestEmail(tag: string) {
  return `nex.etapac.${tag}.${runId}@example.com`;
}

function createEphemeralBrowserLikeSupabaseClient() {
  const secrets = getServerSecrets();
  return createClient(secrets.supabaseUrl, secrets.supabaseAnonKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}

async function apiJson(
  endpoint: string,
  options: { method?: string; token?: string; body?: unknown } = {}
) {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (options.token) {
    headers.Authorization = `Bearer ${options.token}`;
  }
  const res = await fetch(`${baseUrl}${endpoint}`, {
    method: options.method || 'GET',
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  return { status: res.status, data };
}

before(async () => {
  const app = createApiApp();
  server = http.createServer(app);
  await new Promise<void>((resolve) => {
    server.listen(0, '127.0.0.1', () => resolve());
  });
  const addr = server.address();
  if (!addr || typeof addr === 'string') {
    throw new Error('Falha ao abrir servidor HTTP de teste.');
  }
  baseUrl = `http://127.0.0.1:${addr.port}`;
});

after(async () => {
  // Higiene rigorosa no projeto único Supabase: exclui todos os usuários de teste criados
  const adminClient = getSupabaseAdminClient();
  for (const userId of createdTestUserIds) {
    try {
      await adminClient.auth.admin.deleteUser(userId);
    } catch {
      // ignora erro se já removido
    }
  }
  if (server) {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
});

test('C1. Validadores de Domínio (CPF, CNPJ, Senha Forte e Mapeamento de Rotas RBAC)', () => {
  assert.equal(isValidCpf(SAMPLE_CPF_CUSTOMER), true);
  assert.equal(isValidCpf('11111111111'), false);
  assert.equal(isValidCpf('12345678900'), false);

  assert.equal(isValidCnpj(SAMPLE_CNPJ_BUSINESS), true);
  assert.equal(isValidCnpj('00000000000000'), false);
  assert.equal(isValidCnpj('11222333000182'), false);

  assert.equal(getDefaultRouteForRoles([AppRole.CUSTOMER]), '/app/cliente');
  assert.equal(getDefaultRouteForRoles([AppRole.NEXDRIVER]), '/app/operador');
  assert.equal(getDefaultRouteForRoles([AppRole.BUSINESS]), '/app/empresa');
  assert.equal(getDefaultRouteForRoles([AppRole.NEXPARTNER]), '/app/afiliado');
  assert.equal(getDefaultRouteForRoles([AppRole.SUPPORT]), '/app/suporte');
  assert.equal(getDefaultRouteForRoles([AppRole.ADMIN]), '/admin');
  assert.equal(getDefaultRouteForRoles([AppRole.SUPERADMIN]), '/admin');

  // Rejeita senha fraca sem números no schema Zod
  const weakCheck = RegisterAccountRequestSchema.safeParse({
    accountType: AppRole.CUSTOMER,
    fullName: 'Teste Fraco',
    email: 'fraco@example.com',
    phone: '33999990000',
    password: 'apenasletras',
    acceptedTerms: true,
    acceptedPrivacy: true,
  });
  assert.equal(weakCheck.success, false);
});

test('C2. Bloqueio de Escalonamento de Privilégios no Cadastro Público (ADMIN / SUPERADMIN / FINANCIAL)', async () => {
  const attempts = [
    {
      accountType: 'ADMIN',
      fullName: 'Tentativa Admin',
      email: makeTestEmail('esc-admin'),
      phone: '33999990001',
      password: TEST_PASS,
      acceptedTerms: true,
      acceptedPrivacy: true,
    },
    {
      accountType: 'SUPERADMIN',
      fullName: 'Tentativa Superadmin',
      email: makeTestEmail('esc-super'),
      phone: '33999990002',
      password: TEST_PASS,
      acceptedTerms: true,
      acceptedPrivacy: true,
    },
    {
      accountType: AppRole.CUSTOMER,
      roles: ['SUPERADMIN'],
      fullName: 'Tentativa Sneaky Roles',
      email: makeTestEmail('esc-sneaky'),
      phone: '33999990003',
      password: TEST_PASS,
      acceptedTerms: true,
      acceptedPrivacy: true,
    },
  ];

  for (const payload of attempts) {
    const res = await apiJson('/api/auth/register', { method: 'POST', body: payload });
    assert.equal(res.status, 403, `Tentativa privilegiada deve retornar 403 (${JSON.stringify(payload.accountType)})`);
    assert.equal(res.data.error, 'FORBIDDEN_ROLE_ESCALATION');
  }
});

test('C3. Cadastro Real dos 4 Perfis Públicos (Cliente, NexDriver, Empresa B2B, Afiliado) + Bloqueio de E-mail Duplicado', async () => {
  const customerEmail = makeTestEmail('cliente');
  const driverEmail = makeTestEmail('operador');
  const businessEmail = makeTestEmail('empresa');
  const affiliateEmail = makeTestEmail('afiliado');

  // 1) Cliente
  const customerRes = await apiJson('/api/auth/register', {
    method: 'POST',
    body: {
      accountType: AppRole.CUSTOMER,
      fullName: 'Cliente Teste Etapa C',
      email: customerEmail,
      phone: '(33) 99911-2233',
      cpf: SAMPLE_CPF_CUSTOMER,
      city: 'Manhuaçu',
      password: TEST_PASS,
      acceptedTerms: true,
      acceptedPrivacy: true,
    },
  });
  assert.equal(customerRes.status, 201, `Cadastro Cliente falhou: ${JSON.stringify(customerRes.data)}`);
  assert.equal(customerRes.data.accountType, AppRole.CUSTOMER);
  assert.equal(customerRes.data.redirectPath, '/app/cliente');
  createdTestUserIds.push(customerRes.data.userId);

  // Duplicidade de e-mail deve ser recusada com 409
  const dupRes = await apiJson('/api/auth/register', {
    method: 'POST',
    body: {
      accountType: AppRole.CUSTOMER,
      fullName: 'Cliente Duplicado',
      email: customerEmail,
      phone: '(33) 99911-2233',
      password: TEST_PASS,
      acceptedTerms: true,
      acceptedPrivacy: true,
    },
  });
  assert.equal(dupRes.status, 409);
  assert.equal(dupRes.data.error, 'EMAIL_ALREADY_REGISTERED');

  // 2) NexDriver
  const driverRes = await apiJson('/api/auth/register', {
    method: 'POST',
    body: {
      accountType: AppRole.NEXDRIVER,
      fullName: 'Operador Teste Etapa C',
      email: driverEmail,
      phone: '(33) 99922-3344',
      cpf: SAMPLE_CPF_DRIVER,
      birthDate: '1992-05-15',
      cnhNumber: '04829173625',
      cnhCategory: 'AB',
      vehicleType: 'MOTO',
      pixKeyType: 'CPF',
      pixKey: SAMPLE_CPF_DRIVER,
      password: TEST_PASS,
      acceptedTerms: true,
      acceptedPrivacy: true,
    },
  });
  assert.equal(driverRes.status, 201, `Cadastro NexDriver falhou: ${JSON.stringify(driverRes.data)}`);
  assert.equal(driverRes.data.accountType, AppRole.NEXDRIVER);
  assert.equal(driverRes.data.redirectPath, '/app/operador');
  assert.equal(driverRes.data.onboarding.requiresVerification, true);
  createdTestUserIds.push(driverRes.data.userId);

  // 3) Empresa B2B
  const businessRes = await apiJson('/api/auth/register', {
    method: 'POST',
    body: {
      accountType: AppRole.BUSINESS,
      fullName: 'Representante Empresa Teste',
      email: businessEmail,
      phone: '(33) 99933-4455',
      legalName: 'Logistica Regional Teste Ltda',
      tradeName: 'Regional Teste',
      cnpj: SAMPLE_CNPJ_BUSINESS,
      stateRegistration: 'ISENTO',
      corporateEmail: `financeiro.${runId}@nexcoletas.com.br`,
      corporatePhone: '(33) 3331-2020',
      password: TEST_PASS,
      acceptedTerms: true,
      acceptedPrivacy: true,
    },
  });
  assert.equal(businessRes.status, 201, `Cadastro Empresa falhou: ${JSON.stringify(businessRes.data)}`);
  assert.equal(businessRes.data.accountType, AppRole.BUSINESS);
  assert.equal(businessRes.data.redirectPath, '/app/empresa');
  createdTestUserIds.push(businessRes.data.userId);

  // 4) Afiliado NexPartners
  const affiliateRes = await apiJson('/api/auth/register', {
    method: 'POST',
    body: {
      accountType: AppRole.NEXPARTNER,
      fullName: 'Afiliado Teste Etapa C',
      email: affiliateEmail,
      phone: '(33) 99944-5566',
      documentCpfCnpj: SAMPLE_CPF_AFFILIATE,
      customSlug: `parceiro-${runId.slice(-6)}`,
      pixKeyType: 'EMAIL',
      pixKey: affiliateEmail,
      password: TEST_PASS,
      acceptedTerms: true,
      acceptedPrivacy: true,
    },
  });
  assert.equal(affiliateRes.status, 201, `Cadastro Afiliado falhou: ${JSON.stringify(affiliateRes.data)}`);
  assert.equal(affiliateRes.data.accountType, AppRole.NEXPARTNER);
  assert.equal(affiliateRes.data.redirectPath, '/app/afiliado');
  createdTestUserIds.push(affiliateRes.data.userId);
});

test('C4. Login Válido/Inválido, Persistência/Refresh de Sessão, Isolamento RBAC, Anti-Adulteração e Logout', async () => {
  const adminClient = getSupabaseAdminClient();
  const customerId = createdTestUserIds[0];
  const driverId = createdTestUserIds[1];
  assert.ok(customerId && driverId, 'Usuários de teste Cliente e NexDriver devem existir');

  const customerEmail = makeTestEmail('cliente');
  const driverEmail = makeTestEmail('operador');

  // Confirma e-mail dos usuários sintéticos para validar login real, refresh e logout
  await adminClient.auth.admin.updateUserById(customerId, { email_confirm: true });
  await adminClient.auth.admin.updateUserById(driverId, { email_confirm: true });

  // 1) Acesso sem token deve retornar 401
  const unauthMe = await apiJson('/api/auth/me');
  assert.equal(unauthMe.status, 401);
  const unauthPortal = await apiJson('/api/portals/cliente');
  assert.equal(unauthPortal.status, 401);

  // 2) Login inválido deve ser recusado pelo Supabase Auth
  const clientA = createEphemeralBrowserLikeSupabaseClient();
  const badLogin = await clientA.auth.signInWithPassword({
    email: customerEmail,
    password: 'SenhaErrada999!',
  });
  assert.ok(badLogin.error, 'Login com senha incorreta deve falhar');

  // 3) Login válido como CUSTOMER
  const goodLogin = await clientA.auth.signInWithPassword({
    email: customerEmail,
    password: TEST_PASS,
  });
  assert.equal(goodLogin.error, null, 'Login válido deve suceder');
  const customerToken = goodLogin.data.session?.access_token;
  assert.ok(customerToken, 'access_token deve ser emitido pelo Supabase Auth');

  // 4) GET /api/auth/me e POST /api/auth/session-sync validam identidade real no servidor
  const meRes = await apiJson('/api/auth/me', { token: customerToken });
  assert.equal(meRes.status, 200);
  assert.equal(meRes.data.authenticated, true);
  assert.deepEqual(meRes.data.user.roles, [AppRole.CUSTOMER]);
  assert.equal(meRes.data.user.defaultRoute, '/app/cliente');

  const syncRes = await apiJson('/api/auth/session-sync', {
    method: 'POST',
    token: customerToken,
  });
  assert.equal(syncRes.status, 200);
  assert.equal(syncRes.data.synced, true);

  // 5) Refresh real de sessão no Supabase Auth
  const refreshed = await clientA.auth.refreshSession({
    refresh_token: goodLogin.data.session!.refresh_token,
  });
  assert.equal(refreshed.error, null, 'refreshSession deve renovar o token com sucesso');
  const refreshedToken = refreshed.data.session?.access_token;
  assert.ok(refreshedToken);
  const meAfterRefresh = await apiJson('/api/auth/me', { token: refreshedToken });
  assert.equal(meAfterRefresh.status, 200);

  // 6) Acesso autorizado vs bloqueio de rotas não autorizadas para CUSTOMER
  const allowedCustomerPortal = await apiJson('/api/portals/cliente', { token: refreshedToken });
  assert.equal(allowedCustomerPortal.status, 200);
  assert.equal(allowedCustomerPortal.data.authorized, true);

  for (const forbiddenPortal of ['operador', 'empresa', 'afiliado', 'suporte', 'admin']) {
    const denied = await apiJson(`/api/portals/${forbiddenPortal}`, { token: refreshedToken });
    assert.equal(
      denied.status,
      403,
      `CUSTOMER deve receber 403 ao tentar acessar /api/portals/${forbiddenPortal}`
    );
  }
  const deniedAudit = await apiJson('/api/admin/audit-check', { token: refreshedToken });
  assert.equal(deniedAudit.status, 403);

  // 7) Tentativa de escalonamento via adulteração de user_metadata (client-side) deve ser IGNORADA
  await clientA.auth.updateUser({
    data: { role: 'SUPERADMIN', roles: ['SUPERADMIN', 'ADMIN'] },
  });
  const afterTamperMe = await apiJson('/api/auth/me', { token: refreshedToken });
  assert.deepEqual(
    afterTamperMe.data.user.roles,
    [AppRole.CUSTOMER],
    'Alterar user_metadata jamais pode elevar privilégios no backend'
  );
  const afterTamperAdmin = await apiJson('/api/portals/admin', { token: refreshedToken });
  assert.equal(afterTamperAdmin.status, 403);

  // 8) Tentativa de escalonamento via POST /api/auth/roles/assign deve retornar 403
  const escalateRoleApi = await apiJson('/api/auth/roles/assign', {
    method: 'POST',
    token: refreshedToken,
    body: {
      targetUserId: customerId,
      role: AppRole.SUPERADMIN,
    },
  });
  assert.equal(escalateRoleApi.status, 403);
  assert.equal(escalateRoleApi.data.error, 'FORBIDDEN_ROLE_ESCALATION');

  // 9) Login válido como NEXDRIVER e isolamento cruzado (acessa operador, bloqueado em cliente e admin)
  const clientB = createEphemeralBrowserLikeSupabaseClient();
  const driverLogin = await clientB.auth.signInWithPassword({
    email: driverEmail,
    password: TEST_PASS,
  });
  assert.equal(driverLogin.error, null);
  const driverToken = driverLogin.data.session!.access_token;
  assert.equal((await apiJson('/api/portals/operador', { token: driverToken })).status, 200);
  assert.equal((await apiJson('/api/portals/cliente', { token: driverToken })).status, 403);
  assert.equal((await apiJson('/api/portals/admin', { token: driverToken })).status, 403);

  // 10) Logout seguro
  const logoutRes = await apiJson('/api/auth/logout', {
    method: 'POST',
    token: refreshedToken,
  });
  assert.equal(logoutRes.status, 200);
  assert.equal(logoutRes.data.success, true);
  await clientA.auth.signOut();
  await clientB.auth.signOut();
});

test('C5. Recuperação de Senha (Validação Zod + Resposta Anti-Enumeração)', async () => {
  const invalidEmailRes = await apiJson('/api/auth/password-recovery', {
    method: 'POST',
    body: { email: 'email-invalido' },
  });
  assert.equal(invalidEmailRes.status, 400);

  const validRecoveryRes = await apiJson('/api/auth/password-recovery', {
    method: 'POST',
    body: {
      email: makeTestEmail('recovery-check'),
      redirectTo: 'http://localhost:3000/redefinir-senha',
    },
  });
  // Pode retornar 200 (sucesso anti-enumeração) ou 429 se o SMTP padrão do Supabase limitar envios
  assert.ok(
    validRecoveryRes.status === 200 || validRecoveryRes.status === 429,
    `Status inesperado em password-recovery: ${validRecoveryRes.status}`
  );
  if (validRecoveryRes.status === 200) {
    assert.equal(validRecoveryRes.data.success, true);
  }
});

test('C6. Auditoria de RLS (Migration 0008) e Cobertura de Todas as Rotas Protegidas no App.tsx', () => {
  const migrationPath = path.resolve(
    process.cwd(),
    'supabase/migrations/0008_auth_rbac_rls_hardening.sql'
  );
  assert.equal(fs.existsSync(migrationPath), true, 'Migration 0008 deve existir');
  const sql = fs.readFileSync(migrationPath, 'utf8');

  const requiredPatterns = [
    'trg_prevent_profile_privilege_tampering',
    'user_roles_superadmin_manage',
    'user_sessions_owner_select',
    'business_accounts_owner_or_member_select',
    'business_members_self_or_owner_select',
    'affiliates_owner_select',
  ];
  for (const marker of requiredPatterns) {
    assert.equal(sql.includes(marker), true, `Migration 0008 deve conter ${marker}`);
  }

  const appSource = fs.readFileSync(path.resolve(process.cwd(), 'apps/web/App.tsx'), 'utf8');
  for (const policy of Object.values(PORTAL_ACCESS_POLICIES)) {
    assert.equal(
      appSource.includes(`path="${policy.path}"`),
      true,
      `Rota protegida ${policy.path} deve estar configurada em App.tsx`
    );
  }
  for (const authRoute of ['/entrar', '/cadastro', '/recuperar-senha', '/redefinir-senha', '/auth/callback']) {
    assert.equal(
      appSource.includes(`path="${authRoute}"`),
      true,
      `Rota de autenticação ${authRoute} deve estar configurada em App.tsx`
    );
  }
});
