/**
 * NEXCOLETAS 2.0 — SUÍTE DE TESTES AUTOMATIZADOS (FASE 01 — FUNDAÇÃO)
 * Executa testes unitários de regras de negócio, auditoria de migrations SQL
 * e testes reais de integração com Supabase (PostgREST, Auth e Storage).
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

import { inspectEnvironmentConfig } from '../apps/api/config/env.ts';
import { redactSensitiveText } from '../apps/api/middleware/errorHandler.ts';
import { executeRealSupabaseHealthCheck } from '../apps/api/services/healthService.ts';
import {
  PLANNED_DATABASE_TABLES,
  REQUIRED_STORAGE_BUCKETS,
} from '../shared/constants/index.ts';
import {
  calculateCashCollectionSettlementCents,
  canAssignRole,
  evaluateRegionalCoverage,
  formatCentsToBRL,
  hasPermissionForRoles,
  MonetaryCentsSchema,
} from '../shared/schemas/index.ts';
import { AppRole } from '../shared/types/index.ts';

test('1. Validação de Ambiente e Proteção contra Vazamento de Credenciais', () => {
  const envReport = inspectEnvironmentConfig();
  assert.equal(envReport.hasSupabaseUrl, true, 'SUPABASE_URL deve estar disponível');
  assert.equal(envReport.hasSupabaseAnonKey, true, 'SUPABASE_ANON_KEY deve estar disponível');
  assert.equal(envReport.hasSupabaseServiceRoleKey, true, 'SUPABASE_SERVICE_ROLE_KEY deve estar disponível');
  assert.equal(envReport.urlValidFormat, true, 'SUPABASE_URL deve ser HTTPS válida');
  assert.equal(envReport.configurationErrors.length, 0, 'Não deve haver erros de configuração');

  // Testa sanitização de segredos nos logs
  const sampleLeak = 'Erro com chave sb_secret_1234567890abcdef e sb_publishable_abcdef12345';
  const sanitized = redactSensitiveText(sampleLeak);
  assert.equal(sanitized.includes('sb_secret_'), false);
  assert.equal(sanitized.includes('sb_publishable_'), false);
  assert.equal(sanitized.includes('[REDACTED_CREDENTIAL]'), true);
});

test('2. RBAC — Isolamento de Permissões e Bloqueio de Escalonamento de Privilégios', () => {
  // Cliente comum pode solicitar coleta, mas nunca gerenciar carteiras ou roles
  assert.equal(hasPermissionForRoles([AppRole.CUSTOMER], 'service:create'), true);
  assert.equal(hasPermissionForRoles([AppRole.CUSTOMER], 'wallet:manage_all'), false);
  assert.equal(hasPermissionForRoles([AppRole.CUSTOMER], 'admin:roles_manage'), false);

  // NexDriver pode aceitar ofertas e consultar própria carteira, mas não gerenciar todas as carteiras
  assert.equal(hasPermissionForRoles([AppRole.NEXDRIVER], 'service:accept_offer'), true);
  assert.equal(hasPermissionForRoles([AppRole.NEXDRIVER], 'wallet:read_own'), true);
  assert.equal(hasPermissionForRoles([AppRole.NEXDRIVER], 'wallet:manage_all'), false);

  // Nenhum perfil não-SUPERADMIN pode atribuir ADMIN ou SUPERADMIN
  assert.equal(canAssignRole([AppRole.CUSTOMER], AppRole.ADMIN), false);
  assert.equal(canAssignRole([AppRole.NEXDRIVER], AppRole.SUPERADMIN), false);
  assert.equal(canAssignRole([AppRole.ADMIN], AppRole.SUPERADMIN), false);
  assert.equal(canAssignRole([AppRole.SUPERADMIN], AppRole.ADMIN), true);
});

test('3. NexPay — Regras Financeiras em Centavos Inteiros e Liquidação em Dinheiro', () => {
  // Rejeita ponto flutuante (Regra Inegociável #7)
  assert.equal(MonetaryCentsSchema.safeParse(100.5).success, false);
  assert.equal(MonetaryCentsSchema.safeParse(-100).success, false);
  assert.equal(MonetaryCentsSchema.safeParse(10000).success, true);

  // Exemplo oficial Seção 11.3: Coleta R$ 100,00 (10000 centavos), comissão 10% (1000 bps) -> Dívida R$ 10,00 (1000 centavos)
  const settlement = calculateCashCollectionSettlementCents(10000, 1000);
  assert.equal(settlement.serviceAmountCents, 10000);
  assert.equal(settlement.platformFeeCents, 1000);
  assert.equal(settlement.driverNetRetainedCents, 9000);
  assert.equal(settlement.driverDebtGeneratedCents, 1000);
  assert.ok(formatCentsToBRL(settlement.driverDebtGeneratedCents).includes('10,00'));
});

test('4. Cobertura Regional — Base Manhuaçu/MG (Raio 100 km + Habilitação Explícita)', () => {
  // Manhuaçu (0 km e habilitado) -> Atendido
  const manhuacu = evaluateRegionalCoverage({
    latitude: -20.2572,
    longitude: -42.0336,
    municipalityName: 'Manhuaçu',
  });
  assert.equal(manhuacu.withinRadius, true);
  assert.equal(manhuacu.municipalityEnabled, true);
  assert.equal(manhuacu.isCovered, true);

  // Caratinga (dentro do raio de 100 km, porém NÃO habilitado inicialmente) -> Não atendido (Seção 1.2)
  const caratinga = evaluateRegionalCoverage({
    latitude: -19.7897,
    longitude: -42.1392,
    municipalityName: 'Caratinga',
  });
  assert.equal(caratinga.withinRadius, true);
  assert.equal(caratinga.municipalityEnabled, false);
  assert.equal(caratinga.isCovered, false);

  // Belo Horizonte (> 100 km) -> Fora do raio operacional
  const bh = evaluateRegionalCoverage({
    latitude: -19.9167,
    longitude: -43.9345,
    municipalityName: 'Belo Horizonte',
  });
  assert.equal(bh.withinRadius, false);
  assert.equal(bh.isCovered, false);
});

test('5. Auditoria das Migrations SQL Versionadas (Não-Destrutivas e Completas)', () => {
  const migrationsDir = path.resolve(process.cwd(), 'supabase/migrations');
  const files = fs.readdirSync(migrationsDir).filter((f) => f.endsWith('.sql')).sort();
  assert.equal(files.length, 8, 'Devem existir as 8 migrations SQL versionadas (0001–0007 Fase 01 + 0008 Etapa C)');

  const combinedSql = files
    .map((f) => fs.readFileSync(path.join(migrationsDir, f), 'utf8'))
    .join('\n');
  const executableSql = combinedSql.replace(/--.*$/gm, '');

  // Garante ausência de comandos destrutivos de tabelas/dados e ausência de FORCE ROW LEVEL SECURITY
  assert.equal(/DROP\s+TABLE/i.test(executableSql), false, 'Proibido DROP TABLE nas migrations');
  assert.equal(/TRUNCATE\s+/i.test(executableSql), false, 'Proibido TRUNCATE nas migrations');
  assert.equal(
    /FORCE\s+ROW\s+LEVEL\s+SECURITY/i.test(executableSql),
    false,
    'Proibido uso indiscriminado de FORCE ROW LEVEL SECURITY'
  );

  // Verifica que todas as 66 tabelas planejadas estão declaradas com CREATE TABLE IF NOT EXISTS
  for (const planned of PLANNED_DATABASE_TABLES) {
    const pattern = new RegExp(`CREATE\\s+TABLE\\s+IF\\s+NOT\\s+EXISTS\\s+public\\.${planned.tableName}\\b`, 'i');
    assert.equal(
      pattern.test(combinedSql),
      true,
      `A tabela planejada public.${planned.tableName} deve estar presente nas migrations SQL`
    );
  }
});

test('6. Integração Real com Supabase (PostgREST, Auth Admin e 6 Buckets Privados)', async () => {
  const health = await executeRealSupabaseHealthCheck();

  assert.equal(health.supabase.postgrestConnected, true, 'PostgREST deve responder com sucesso');
  assert.equal(health.supabase.postgrestHttpStatus, 200, 'PostgREST HTTP status deve ser 200');
  assert.equal(health.supabase.authAdminConnected, true, 'Supabase Auth Admin deve conectar com sucesso');
  assert.equal(health.supabase.storageConnected, true, 'Supabase Storage deve conectar com sucesso');
  assert.equal(
    health.supabase.bucketsConfiguredCount,
    REQUIRED_STORAGE_BUCKETS.length,
    'Todos os 6 buckets privados obrigatórios devem estar verificados no Supabase Storage'
  );

  for (const bucket of health.supabase.buckets) {
    assert.equal(bucket.status, 'verified', `Bucket ${bucket.id} deve estar verificado no Supabase`);
    assert.equal(bucket.public, false, `Bucket ${bucket.id} deve ser estritamente privado (public: false)`);
  }
});

test('7. ETAPA A & Identidade Oficial — Design System Tokens, Ativos da Marca e Estados do Domínio', async () => {
  const {
    NEX_COLORS,
    NEX_BRAND_ASSETS,
    NEX_TYPOGRAPHY,
    PUBLIC_SITE_NAV_ITEMS,
    WORKSPACE_NAVIGATION_MAP,
    SERVICE_STATUS_META,
    DRIVER_STATUS_META,
    VERIFICATION_STATUS_META,
    PAYMENT_STATUS_META,
  } = await import('../apps/web/design-system/tokens.ts');
  const {
    DriverStatus,
    PaymentStatus,
    ServiceStatus,
    VerificationStatus,
  } = await import('../shared/types/index.ts');

  // Paleta Oficial da Identidade Visual NexColetas
  assert.equal(NEX_COLORS.forestGreen, '#0B2E1E');
  assert.equal(NEX_COLORS.primaryGreen, '#166534');
  assert.equal(NEX_COLORS.vibrantGreen, '#22C55E');
  assert.equal(NEX_COLORS.limeGreen, '#84CC16');
  assert.equal(NEX_COLORS.softLightGreen, '#F1FDF4');
  assert.equal(NEX_COLORS.graphite, '#111827');

  // Tipografia Oficial
  assert.equal(NEX_TYPOGRAPHY.display, 'Montserrat');
  assert.equal(NEX_TYPOGRAPHY.interface, 'Inter');

  // Todos os ativos oficiais da marca devem existir fisicamente em /public
  for (const [assetKey, publicUrl] of Object.entries(NEX_BRAND_ASSETS)) {
    const diskPath = path.resolve(process.cwd(), 'public', publicUrl.replace(/^\//, ''));
    assert.equal(
      fs.existsSync(diskPath),
      true,
      `Ativo oficial da marca ${assetKey} (${publicUrl}) deve existir em ${diskPath}`
    );
  }

  assert.equal(PUBLIC_SITE_NAV_ITEMS.length, 8, 'Deve conter os 8 itens principais da navegação pública');
  assert.equal(Object.keys(WORKSPACE_NAVIGATION_MAP).length, 6, 'Deve mapear os 6 painéis operacionais');

  // Todos os 18 estados da coleta devem possuir rótulo semântico no Design System
  for (const st of Object.values(ServiceStatus)) {
    assert.ok(SERVICE_STATUS_META[st]?.label, `Estado de coleta ${st} deve possuir rótulo no Design System`);
  }
  for (const st of Object.values(DriverStatus)) {
    assert.ok(DRIVER_STATUS_META[st]?.label, `Estado de operador ${st} deve possuir rótulo no Design System`);
  }
  for (const st of Object.values(VerificationStatus)) {
    assert.ok(VERIFICATION_STATUS_META[st]?.label, `Estado NexVerify ${st} deve possuir rótulo no Design System`);
  }
  for (const st of Object.values(PaymentStatus)) {
    assert.ok(PAYMENT_STATUS_META[st]?.label, `Estado de pagamento ${st} deve possuir rótulo no Design System`);
  }
});

test('8. ETAPA B — Site Institucional Completo, Manifesto PWA com Ícones Oficiais e Rotas Públicas', () => {
  const manifestPath = path.resolve(process.cwd(), 'public/manifest.webmanifest');
  assert.equal(fs.existsSync(manifestPath), true, 'public/manifest.webmanifest deve existir');

  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  assert.equal(manifest.lang, 'pt-BR');
  assert.equal(manifest.theme_color, '#0B2E1E');
  assert.equal(manifest.background_color, '#F1FDF4');
  assert.equal(manifest.display, 'standalone');
  assert.ok(Array.isArray(manifest.icons) && manifest.icons.length >= 3, 'Manifesto PWA deve declarar ícones oficiais');

  for (const icon of manifest.icons) {
    const iconDiskPath = path.resolve(process.cwd(), 'public', String(icon.src).replace(/^\//, ''));
    assert.equal(fs.existsSync(iconDiskPath), true, `Ícone PWA ${icon.src} declarado no manifesto deve existir em disco`);
  }

  const requiredPublicPages = [
    'HomePage.tsx',
    'AboutPage.tsx',
    'HowItWorksPage.tsx',
    'BusinessPage.tsx',
    'BecomeDriverPage.tsx',
    'AffiliatesPage.tsx',
    'CoveragePage.tsx',
    'HelpFaqPage.tsx',
    'ContactPage.tsx',
    'LegalDocumentsPage.tsx',
    'AuthEntryPlaceholderPage.tsx',
  ];

  const publicPagesDir = path.resolve(process.cwd(), 'apps/web/pages/public');
  for (const pageFile of requiredPublicPages) {
    assert.equal(
      fs.existsSync(path.join(publicPagesDir, pageFile)),
      true,
      `Página pública ${pageFile} deve existir em apps/web/pages/public`
    );
  }

  // Confirma que todas as rotas oficiais da Seção 3 do Markup estão mapeadas em apps/web/App.tsx
  const appSource = fs.readFileSync(path.resolve(process.cwd(), 'apps/web/App.tsx'), 'utf8');
  const requiredRoutes = [
    'path="/"',
    'path="/sobre"',
    'path="/como-funciona"',
    'path="/empresas"',
    'path="/seja-operador"',
    'path="/afiliados"',
    'path="/cobertura"',
    'path="/ajuda"',
    'path="/contato"',
    'path="/termos-de-uso"',
    'path="/privacidade"',
    'path="/cookies"',
    'path="/entrar"',
    'path="/cadastro"',
    'path="/sistema/etapa-a"',
    'path="/sistema/fundacao"',
  ];

  for (const routeDecl of requiredRoutes) {
    assert.equal(
      appSource.includes(routeDecl),
      true,
      `Rota ${routeDecl} deve estar configurada em apps/web/App.tsx`
    );
  }
});


