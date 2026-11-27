/**
 * NEXCOLETAS 2.0 — CONSTANTES OFICIAIS E MATRIZ DE ARQUITETURA
 * Fase 01 — Fundação
 */

import { AppRole, PermissionKey, PlannedTableSpec, StorageBucketSpec } from '../types/index.ts';

export const NEXCOLETAS_BRAND = {
  name: 'NexColetas 2.0',
  slogan: 'Sua coleta. Nossa conexão.',
  version: '2.0.0',
  phase: 'FASE 01 — FUNDAÇÃO',
  timezone: 'America/Sao_Paulo',
  currency: 'BRL',
  locale: 'pt-BR',
  colors: {
    deepGreen: '#174B32',
    primaryGreen: '#21834B',
    lightGreen: '#62B878',
    softGreen: '#E7F3E9',
    white: '#FFFFFF',
    graphite: '#292929',
    neutralGray: '#F4F5F4',
  },
} as const;

export const OPERATIONAL_BASE_MANHUACU = {
  code: 'BASE-MHU-MG-01',
  name: 'Base Operacional Central — Manhuaçu',
  city: 'Manhuaçu',
  state: 'MG',
  country: 'BR',
  region: 'Zona da Mata e Leste de Minas Gerais',
  latitude: -20.2572,
  longitude: -42.0336,
  maxOperationalRadiusKm: 100,
  initialEnabledMunicipalities: [
    { name: 'Manhuaçu', state: 'MG', ibgeCode: '3139409', distanceKm: 0, enabled: true },
    { name: 'Manhumirim', state: 'MG', ibgeCode: '3139508', distanceKm: 26, enabled: true },
    { name: 'Reduto', state: 'MG', ibgeCode: '3154150', distanceKm: 18, enabled: true },
    { name: 'Simonésia', state: 'MG', ibgeCode: '3167608', distanceKm: 28, enabled: true },
    { name: 'Matipó', state: 'MG', ibgeCode: '3140902', distanceKm: 43, enabled: true },
    { name: 'Abre Campo', state: 'MG', ibgeCode: '3100302', distanceKm: 64, enabled: true },
    { name: 'Carangola', state: 'MG', ibgeCode: '3113305', distanceKm: 79, enabled: false },
    { name: 'Caratinga', state: 'MG', ibgeCode: '3113404', distanceKm: 65, enabled: false },
  ],
} as const;

/**
 * Matriz RBAC Oficial — Permissões por Role
 * Nenhum usuário pode elevar suas próprias permissões pelo frontend.
 */
export const RBAC_PERMISSIONS_MATRIX: Record<AppRole, PermissionKey[]> = {
  [AppRole.CUSTOMER]: [
    'profile:read_own',
    'profile:update_own',
    'address:manage_own',
    'service:create',
    'service:read_own',
    'support:open_ticket',
  ],
  [AppRole.NEXDRIVER]: [
    'profile:read_own',
    'profile:update_own',
    'service:read_own',
    'service:accept_offer',
    'service:update_execution',
    'wallet:read_own',
    'wallet:request_withdrawal',
    'verification:submit_own',
    'support:open_ticket',
  ],
  [AppRole.NEXPARTNER]: [
    'profile:read_own',
    'profile:update_own',
    'affiliate:read_own',
    'wallet:read_own',
    'wallet:request_withdrawal',
    'verification:submit_own',
    'support:open_ticket',
  ],
  [AppRole.BUSINESS]: [
    'profile:read_own',
    'profile:update_own',
    'address:manage_own',
    'service:create',
    'service:read_own',
    'business:manage_own',
    'verification:submit_own',
    'support:open_ticket',
  ],
  [AppRole.SUPERADMIN]: [
    'profile:read_own',
    'profile:update_own',
    'address:manage_own',
    'service:create',
    'service:read_own',
    'service:accept_offer',
    'service:update_execution',
    'service:dispatch_manage',
    'wallet:read_own',
    'wallet:request_withdrawal',
    'wallet:manage_all',
    'verification:submit_own',
    'verification:review_all',
    'affiliate:read_own',
    'affiliate:manage_campaigns',
    'business:manage_own',
    'support:open_ticket',
    'support:handle_tickets',
    'admin:users_manage',
    'admin:roles_manage',
    'admin:settings_manage',
    'admin:audit_read',
    'admin:reports_read',
  ],
  [AppRole.ADMIN]: [
    'profile:read_own',
    'profile:update_own',
    'service:dispatch_manage',
    'verification:review_all',
    'affiliate:manage_campaigns',
    'support:handle_tickets',
    'admin:users_manage',
    'admin:settings_manage',
    'admin:audit_read',
    'admin:reports_read',
  ],
  [AppRole.FINANCIAL]: [
    'profile:read_own',
    'wallet:manage_all',
    'affiliate:manage_campaigns',
    'admin:audit_read',
    'admin:reports_read',
  ],
  [AppRole.OPERATIONAL]: [
    'profile:read_own',
    'service:dispatch_manage',
    'verification:review_all',
    'admin:reports_read',
  ],
  [AppRole.SUPPORT]: [
    'profile:read_own',
    'support:handle_tickets',
    'verification:review_all',
  ],
  [AppRole.ANALYST]: [
    'profile:read_own',
    'admin:audit_read',
    'admin:reports_read',
  ],
};

export const REQUIRED_STORAGE_BUCKETS: StorageBucketSpec[] = [
  {
    id: 'user-avatars',
    description: 'Fotos de perfil de clientes, operadores e representantes empresariais.',
    isPublic: false,
    fileSizeLimitBytes: 2 * 1024 * 1024, // 2 MB
    allowedMimeTypes: ['image/jpeg', 'image/png', 'image/webp'],
    accessPolicySummary: 'Privado via URL assinada. Escrita restrita à pasta auth.uid(); leitura autenticada.',
  },
  {
    id: 'driver-documents',
    description: 'CNH, RG, CPF, selfie de validação, CRLV e comprovante de endereço de NexDrivers.',
    isPublic: false,
    fileSizeLimitBytes: 10 * 1024 * 1024, // 10 MB
    allowedMimeTypes: ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'],
    accessPolicySummary: 'Estritamente privado (LGPD). Acesso restrito ao titular (auth.uid()) e analistas NexVerify.',
  },
  {
    id: 'business-documents',
    description: 'Cartão CNPJ, contrato social e documentos de representantes legais de empresas B2B.',
    isPublic: false,
    fileSizeLimitBytes: 10 * 1024 * 1024, // 10 MB
    allowedMimeTypes: ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'],
    accessPolicySummary: 'Estritamente privado. Acesso restrito aos representantes da empresa e equipe administrativa.',
  },
  {
    id: 'service-attachments',
    description: 'Fotos de itens e observações visuais anexadas pelo cliente ao solicitar coleta.',
    isPublic: false,
    fileSizeLimitBytes: 8 * 1024 * 1024, // 8 MB
    allowedMimeTypes: ['image/jpeg', 'image/png', 'image/webp'],
    accessPolicySummary: 'Privado. Acesso restrito ao cliente solicitante, operador atribuído e equipe operacional.',
  },
  {
    id: 'delivery-proofs',
    description: 'Comprovantes fotográficos de coleta, encomenda e entrega registrados pelo NexDriver.',
    isPublic: false,
    fileSizeLimitBytes: 8 * 1024 * 1024, // 8 MB
    allowedMimeTypes: ['image/jpeg', 'image/png', 'image/webp'],
    accessPolicySummary: 'Privado. Upload exclusivo do NexDriver atribuído; leitura pelo cliente solicitante e administração.',
  },
  {
    id: 'support-attachments',
    description: 'Arquivos e capturas enviados em chamados e conversas do NexSupport.',
    isPublic: false,
    fileSizeLimitBytes: 10 * 1024 * 1024, // 10 MB
    allowedMimeTypes: ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'],
    accessPolicySummary: 'Privado. Acesso restrito ao autor do chamado e atendentes humanos do NexSupport.',
  },
];

export const PLANNED_DATABASE_TABLES: PlannedTableSpec[] = [
  // Regiões Operacionais
  { tableName: 'operational_bases', moduleGroup: 'Regiões & Cobertura', description: 'Bases operacionais (Manhuaçu-MG) e raio máximo configurável (100 km).', rlsPolicySummary: 'Leitura pública/autenticada; escrita restrita a SUPERADMIN/ADMIN.', migrationFile: '0002_identity_rbac_and_regions.sql' },
  { tableName: 'covered_municipalities', moduleGroup: 'Regiões & Cobertura', description: 'Municípios explicitamente habilitados dentro do raio operacional e regras locais.', rlsPolicySummary: 'Leitura pública/autenticada; escrita restrita a SUPERADMIN/ADMIN.', migrationFile: '0002_identity_rbac_and_regions.sql' },
  // Usuários & RBAC
  { tableName: 'profiles', moduleGroup: 'Usuários & RBAC', description: 'Perfil unificado vinculado a auth.users (nome, CPF, telefone, status, LGPD).', rlsPolicySummary: 'Titular lê/edita o próprio perfil; Staff lê conforme função.', migrationFile: '0002_identity_rbac_and_regions.sql' },
  { tableName: 'user_roles', moduleGroup: 'Usuários & RBAC', description: 'Atribuição de papéis RBAC por usuário.', rlsPolicySummary: 'Titular apenas SELECT; escrita exclusiva de SUPERADMIN/ADMIN.', migrationFile: '0002_identity_rbac_and_regions.sql' },
  { tableName: 'role_permissions', moduleGroup: 'Usuários & RBAC', description: 'Mapeamento granular de permissões por role.', rlsPolicySummary: 'Leitura autenticada; escrita exclusiva de SUPERADMIN.', migrationFile: '0002_identity_rbac_and_regions.sql' },
  { tableName: 'user_addresses', moduleGroup: 'Usuários & RBAC', description: 'Endereços salvos, coordenadas e instruções de acesso.', rlsPolicySummary: 'Isolado por user_id = auth.uid().', migrationFile: '0002_identity_rbac_and_regions.sql' },
  { tableName: 'user_sessions', moduleGroup: 'Usuários & RBAC', description: 'Registro auditável de sessões e dispositivos.', rlsPolicySummary: 'Titular lê próprias sessões; Admin lê para auditoria.', migrationFile: '0002_identity_rbac_and_regions.sql' },
  // Clientes
  { tableName: 'customers', moduleGroup: 'Clientes', description: 'Dados operacionais e preferências do perfil Cliente.', rlsPolicySummary: 'Isolado por user_id = auth.uid(); leitura por Staff operacional.', migrationFile: '0002_identity_rbac_and_regions.sql' },
  { tableName: 'customer_companies', moduleGroup: 'Clientes', description: 'Vínculo opcional entre clientes pessoa física e contas empresariais.', rlsPolicySummary: 'Titular e representantes da empresa.', migrationFile: '0002_identity_rbac_and_regions.sql' },
  // Operadores (NexDriver)
  { tableName: 'drivers', moduleGroup: 'Operadores (NexDriver)', description: 'Cadastro de operadores parceiros, estado cadastral e chave PIX.', rlsPolicySummary: 'Titular lê próprio registro; status alterado apenas pelo backend/Admin.', migrationFile: '0003_drivers_businesses_and_verify.sql' },
  { tableName: 'driver_documents', moduleGroup: 'Operadores (NexDriver)', description: 'Metadados de documentos enviados pelo operador ao bucket privado.', rlsPolicySummary: 'Titular lê/envia próprios; revisão exclusiva de Admin/Operacional.', migrationFile: '0003_drivers_businesses_and_verify.sql' },
  { tableName: 'driver_vehicles', moduleGroup: 'Operadores (NexDriver)', description: 'Veículos cadastrados, placa, categoria e capacidade de carga.', rlsPolicySummary: 'Titular lê próprios veículos; Admin/Operacional gerencia aprovação.', migrationFile: '0003_drivers_businesses_and_verify.sql' },
  { tableName: 'driver_availability', moduleGroup: 'Operadores (NexDriver)', description: 'Estado online/offline, última pulsação e município atual.', rlsPolicySummary: 'Operador ativo atualiza própria disponibilidade; Dispatch lê elegíveis.', migrationFile: '0003_drivers_businesses_and_verify.sql' },
  { tableName: 'driver_preferences', moduleGroup: 'Operadores (NexDriver)', description: 'Preferências operacionais de categorias e raio do NexDriver.', rlsPolicySummary: 'Isolado por driver_id do titular.', migrationFile: '0003_drivers_businesses_and_verify.sql' },
  // Empresas (B2B)
  { tableName: 'business_accounts', moduleGroup: 'Empresas (B2B)', description: 'Contas empresariais CNPJ, razão social e status de aprovação.', rlsPolicySummary: 'Membros da empresa leem; aprovação restrita a Admin.', migrationFile: '0003_drivers_businesses_and_verify.sql' },
  { tableName: 'business_members', moduleGroup: 'Empresas (B2B)', description: 'Representantes e usuários vinculados a uma conta empresarial.', rlsPolicySummary: 'Membros e administradores da empresa.', migrationFile: '0003_drivers_businesses_and_verify.sql' },
  { tableName: 'business_documents', moduleGroup: 'Empresas (B2B)', description: 'Documentação societária e fiscal armazenada no bucket privado.', rlsPolicySummary: 'Representantes da empresa e analistas NexVerify.', migrationFile: '0003_drivers_businesses_and_verify.sql' },
  { tableName: 'business_pricing', moduleGroup: 'Empresas (B2B)', description: 'Condições comerciais e tabelas B2B autorizadas para a empresa.', rlsPolicySummary: 'Leitura pelos representantes; escrita exclusiva de Admin/Financeiro.', migrationFile: '0003_drivers_businesses_and_verify.sql' },
  // NexVerify
  { tableName: 'verification_requests', moduleGroup: 'NexVerify', description: 'Solicitações de verificação documental de operadores e empresas.', rlsPolicySummary: 'Titular lê próprias solicitações; analistas gerenciam fila.', migrationFile: '0003_drivers_businesses_and_verify.sql' },
  { tableName: 'verification_documents', moduleGroup: 'NexVerify', description: 'Itens documentais vinculados a uma solicitação NexVerify.', rlsPolicySummary: 'Titular e analistas autorizados.', migrationFile: '0003_drivers_businesses_and_verify.sql' },
  { tableName: 'verification_reviews', moduleGroup: 'NexVerify', description: 'Pareceres técnicos, responsável pela análise e motivo de aprovação/reprovação.', rlsPolicySummary: 'Escrita exclusiva de Admin/Operacional.', migrationFile: '0003_drivers_businesses_and_verify.sql' },
  { tableName: 'verification_badges', moduleGroup: 'NexVerify', description: 'Selo Oficial NexColetas com controle de validade, renovação e revogação.', rlsPolicySummary: 'Leitura autenticada para exibição do selo; escrita exclusiva via backend/Admin.', migrationFile: '0003_drivers_businesses_and_verify.sql' },
  { tableName: 'verification_history', moduleGroup: 'NexVerify', description: 'Trilha histórica imutável de todas as transições de verificação.', rlsPolicySummary: 'Somente leitura para titular e auditoria.', migrationFile: '0003_drivers_businesses_and_verify.sql' },
  // Coletas & Precificação
  { tableName: 'service_categories', moduleGroup: 'Coletas & Operação', description: 'Categorias configuráveis (Pequenas encomendas, Documentos, Comercial, etc.).', rlsPolicySummary: 'Leitura pública/autenticada; escrita por Admin.', migrationFile: '0004_services_dispatch_and_tracking.sql' },
  { tableName: 'service_requests', moduleGroup: 'Coletas & Operação', description: 'Solicitações de coleta com snapshot imutável de preço e estados do fluxo.', rlsPolicySummary: 'Cliente solicitante, empresa, operador atribuído e equipe operacional.', migrationFile: '0004_services_dispatch_and_tracking.sql' },
  { tableName: 'service_items', moduleGroup: 'Coletas & Operação', description: 'Itens, pesos, dimensões e anexos da solicitação de coleta.', rlsPolicySummary: 'Mesmo escopo da coleta vinculada.', migrationFile: '0004_services_dispatch_and_tracking.sql' },
  { tableName: 'service_offers', moduleGroup: 'Coletas & Operação', description: 'Ofertas enviadas a operadores elegíveis com separação entre oferta e aceite.', rlsPolicySummary: 'Operador destinatário lê própria oferta; backend gerencia transições.', migrationFile: '0004_services_dispatch_and_tracking.sql' },
  { tableName: 'service_assignments', moduleGroup: 'Coletas & Operação', description: 'Atribuição definitiva da coleta a um operador aprovado e ativo.', rlsPolicySummary: 'Cliente, operador atribuído e equipe operacional.', migrationFile: '0004_services_dispatch_and_tracking.sql' },
  { tableName: 'service_status_history', moduleGroup: 'Coletas & Operação', description: 'Histórico auditável de cada transição de status da coleta.', rlsPolicySummary: 'Leitura pelas partes envolvidas; inserção auditada.', migrationFile: '0004_services_dispatch_and_tracking.sql' },
  { tableName: 'service_proofs', moduleGroup: 'Coletas & Operação', description: 'Comprovantes de coleta/entrega, recebedor, PIN e coordenadas autorizadas.', rlsPolicySummary: 'Operador atribuído registra; cliente e Admin consultam.', migrationFile: '0004_services_dispatch_and_tracking.sql' },
  { tableName: 'service_reviews', moduleGroup: 'Coletas & Operação', description: 'Avaliações de atendimento, pontualidade e operador (única por serviço).', rlsPolicySummary: 'Cliente avalia coleta concluída; proteção UNIQUE contra duplicidade.', migrationFile: '0004_services_dispatch_and_tracking.sql' },
  // NexDispatch & Rastreamento
  { tableName: 'dispatch_rules', moduleGroup: 'NexDispatch & Mapas', description: 'Regras de distribuição automática por distância, veículo e desempenho.', rlsPolicySummary: 'Leitura e configuração restritas a Admin/Operacional.', migrationFile: '0004_services_dispatch_and_tracking.sql' },
  { tableName: 'dispatch_assignments', moduleGroup: 'NexDispatch & Mapas', description: 'Registros do motor NexDispatch (automático ou direcionamento específico).', rlsPolicySummary: 'Equipe operacional e operador envolvido.', migrationFile: '0004_services_dispatch_and_tracking.sql' },
  { tableName: 'dispatch_history', moduleGroup: 'NexDispatch & Mapas', description: 'Log completo de tentativas, recusas e reatribuições de distribuição.', rlsPolicySummary: 'Restrito a Admin/Operacional/Analista.', migrationFile: '0004_services_dispatch_and_tracking.sql' },
  { tableName: 'operator_preferences', moduleGroup: 'NexDispatch & Mapas', description: 'Vínculo de operadores favoritos de clientes e preferenciais de empresas.', rlsPolicySummary: 'Cliente/Empresa titular e equipe operacional.', migrationFile: '0004_services_dispatch_and_tracking.sql' },
  { tableName: 'driver_locations', moduleGroup: 'NexDispatch & Mapas', description: 'Localização em tempo real do operador durante serviços ativos autorizados.', rlsPolicySummary: 'Operador envia durante coleta ativa; cliente da coleta e operação visualizam.', migrationFile: '0004_services_dispatch_and_tracking.sql' },
  { tableName: 'tracking_events', moduleGroup: 'NexDispatch & Mapas', description: 'Eventos geográficos de rota, chegada na origem e chegada no destino.', rlsPolicySummary: 'Partes vinculadas à coleta e operação.', migrationFile: '0004_services_dispatch_and_tracking.sql' },
  // NexPay (Sistema Financeiro Central)
  { tableName: 'wallets', moduleGroup: 'NexPay (Financeiro)', description: 'Carteiras independentes (NexDriver, NexPartner, NexColetas) em centavos BIGINT.', rlsPolicySummary: 'Titular apenas SELECT; zero escrita direta pelo frontend (apenas service_role).', migrationFile: '0005_nexpay_financial_core.sql' },
  { tableName: 'wallet_transactions', moduleGroup: 'NexPay (Financeiro)', description: 'Transações atômicas com chave de idempotência obrigatória.', rlsPolicySummary: 'Titular da carteira apenas SELECT; escrita exclusiva do motor backend.', migrationFile: '0005_nexpay_financial_core.sql' },
  { tableName: 'ledger_entries', moduleGroup: 'NexPay (Financeiro)', description: 'Razão contábil imutável (partidas dobradas em centavos, bloqueio de UPDATE/DELETE).', rlsPolicySummary: 'Imutável por trigger; leitura restrita ao titular e Financeiro/Superadmin.', migrationFile: '0005_nexpay_financial_core.sql' },
  { tableName: 'wallet_reservations', moduleGroup: 'NexPay (Financeiro)', description: 'Reserva de saldo para saques pendentes e disputas.', rlsPolicySummary: 'Leitura pelo titular e Financeiro; escrita exclusiva via backend.', migrationFile: '0005_nexpay_financial_core.sql' },
  { tableName: 'driver_debts', moduleGroup: 'NexPay (Financeiro)', description: 'Obrigações financeiras geradas por coletas pagas em dinheiro ao operador.', rlsPolicySummary: 'Operador consulta próprias dívidas; escrita exclusiva do motor NexPay.', migrationFile: '0005_nexpay_financial_core.sql' },
  { tableName: 'debt_compensations', moduleGroup: 'NexPay (Financeiro)', description: 'Registros de abatimento automático/parcial de dívidas com ganhos digitais.', rlsPolicySummary: 'Operador e Financeiro apenas SELECT; escrita exclusiva do motor NexPay.', migrationFile: '0005_nexpay_financial_core.sql' },
  { tableName: 'payments', moduleGroup: 'NexPay (Financeiro)', description: 'Cobranças PIX, cartão (Mercado Pago) e dinheiro em centavos inteiros.', rlsPolicySummary: 'Pagador e Financeiro consultam; confirmação exclusiva via webhook backend.', migrationFile: '0005_nexpay_financial_core.sql' },
  { tableName: 'payment_webhooks', moduleGroup: 'NexPay (Financeiro)', description: 'Eventos recebidos do Mercado Pago com garantia de idempotência.', rlsPolicySummary: 'Acesso exclusivo do backend e equipe Financeira.', migrationFile: '0005_nexpay_financial_core.sql' },
  { tableName: 'refunds', moduleGroup: 'NexPay (Financeiro)', description: 'Estornos e reembolsos processados e conciliados.', rlsPolicySummary: 'Leitura pelo cliente afetado e Financeiro; escrita exclusiva via backend.', migrationFile: '0005_nexpay_financial_core.sql' },
  { tableName: 'withdrawals', moduleGroup: 'NexPay (Financeiro)', description: 'Solicitações de saque PIX de operadores e afiliados.', rlsPolicySummary: 'Titular consulta próprios saques; aprovação e liquidação pelo Financeiro/backend.', migrationFile: '0005_nexpay_financial_core.sql' },
  { tableName: 'settlements', moduleGroup: 'NexPay (Financeiro)', description: 'Repasses bancários reais executados e separados do saldo meramente contábil.', rlsPolicySummary: 'Restrito ao titular do repasse e equipe Financeira.', migrationFile: '0005_nexpay_financial_core.sql' },
  { tableName: 'payment_reconciliations', moduleGroup: 'NexPay (Financeiro)', description: 'Batimento e conciliação entre ledger interno e custódia Mercado Pago/banco.', rlsPolicySummary: 'Restrito a SUPERADMIN e FINANCIAL.', migrationFile: '0005_nexpay_financial_core.sql' },
  // NexPartners (Afiliados)
  { tableName: 'affiliates', moduleGroup: 'NexPartners (Afiliados)', description: 'Cadastro de parceiros comerciais, código exclusivo, link e chave PIX.', rlsPolicySummary: 'Afiliado lê próprio cadastro; aprovação por Admin.', migrationFile: '0006_nexpartners_support_and_admin.sql' },
  { tableName: 'affiliate_campaigns', moduleGroup: 'NexPartners (Afiliados)', description: 'Campanhas CPA, CTA, REV e híbridas com janela de atribuição configurável.', rlsPolicySummary: 'Afiliados ativos consultam campanhas autorizadas; Admin gerencia.', migrationFile: '0006_nexpartners_support_and_admin.sql' },
  { tableName: 'affiliate_clicks', moduleGroup: 'NexPartners (Afiliados)', description: 'Rastreamento de cliques, origem e fingerprint antifraude.', rlsPolicySummary: 'Afiliado consulta próprios cliques; inserção via backend.', migrationFile: '0006_nexpartners_support_and_admin.sql' },
  { tableName: 'affiliate_attributions', moduleGroup: 'NexPartners (Afiliados)', description: 'Atribuição de primeiro/último clique e cupom dentro da janela válida.', rlsPolicySummary: 'Afiliado titular e Administração.', migrationFile: '0006_nexpartners_support_and_admin.sql' },
  { tableName: 'affiliate_referrals', moduleGroup: 'NexPartners (Afiliados)', description: 'Usuários e empresas indicados vinculados ao afiliado.', rlsPolicySummary: 'Afiliado titular e Administração.', migrationFile: '0006_nexpartners_support_and_admin.sql' },
  { tableName: 'affiliate_conversions', moduleGroup: 'NexPartners (Afiliados)', description: 'Conversões qualificadas (serviço concluído e receita elegível confirmada).', rlsPolicySummary: 'Afiliado titular apenas SELECT; geração exclusiva pelo backend.', migrationFile: '0006_nexpartners_support_and_admin.sql' },
  { tableName: 'affiliate_commissions', moduleGroup: 'NexPartners (Afiliados)', description: 'Comissões pendentes, aprovadas e liberadas para a NexPartner Wallet.', rlsPolicySummary: 'Afiliado titular apenas SELECT; escrita exclusiva pelo motor financeiro.', migrationFile: '0006_nexpartners_support_and_admin.sql' },
  { tableName: 'affiliate_payout_requests', moduleGroup: 'NexPartners (Afiliados)', description: 'Solicitações semanais de saque PIX (mínimo R$ 50,00 / 5000 centavos).', rlsPolicySummary: 'Afiliado consulta; trava de 1 solicitação por semana de referência.', migrationFile: '0006_nexpartners_support_and_admin.sql' },
  // NexSupport
  { tableName: 'support_departments', moduleGroup: 'NexSupport', description: 'Departamentos oficiais (Suporte Geral, Financeiro, NexDriver, NexPartners).', rlsPolicySummary: 'Leitura autenticada; escrita por Admin.', migrationFile: '0006_nexpartners_support_and_admin.sql' },
  { tableName: 'support_agents', moduleGroup: 'NexSupport', description: 'Atendentes humanos habilitados por departamento e fila.', rlsPolicySummary: 'Equipe de suporte e Administração.', migrationFile: '0006_nexpartners_support_and_admin.sql' },
  { tableName: 'support_conversations', moduleGroup: 'NexSupport', description: 'Chamados com protocolo único e vínculo contextual (coleta, saque, pagamento).', rlsPolicySummary: 'Usuário solicitante e atendentes do departamento.', migrationFile: '0006_nexpartners_support_and_admin.sql' },
  { tableName: 'support_messages', moduleGroup: 'NexSupport', description: 'Mensagens trocadas no atendimento (usuário, IA assistiva e atendente humano).', rlsPolicySummary: 'Participantes da conversa e supervisão de suporte.', migrationFile: '0006_nexpartners_support_and_admin.sql' },
  { tableName: 'support_assignments', moduleGroup: 'NexSupport', description: 'Distribuição e transferência de chamados entre filas e atendentes.', rlsPolicySummary: 'Atendentes e Administração.', migrationFile: '0006_nexpartners_support_and_admin.sql' },
  { tableName: 'support_ai_sessions', moduleGroup: 'NexSupport', description: 'Sessões de triagem por IA (estritamente somente-leitura, sem poder financeiro).', rlsPolicySummary: 'Auditável pela Administração e titular do chamado.', migrationFile: '0006_nexpartners_support_and_admin.sql' },
  { tableName: 'support_satisfaction', moduleGroup: 'NexSupport', description: 'Avaliação de satisfação ao encerrar atendimento.', rlsPolicySummary: 'Usuário titular registra; supervisão analisa.', migrationFile: '0006_nexpartners_support_and_admin.sql' },
  // Administração, Regras Versionadas, Comunicação e Marketing
  { tableName: 'admin_audit_logs', moduleGroup: 'Administração & Governança', description: 'Trilha de auditoria imutável com responsável, ação, valor anterior e novo.', rlsPolicySummary: 'Somente leitura para SUPERADMIN, ADMIN, FINANCIAL e ANALYST.', migrationFile: '0006_nexpartners_support_and_admin.sql' },
  { tableName: 'system_settings', moduleGroup: 'Administração & Governança', description: 'Configurações administrativas vigentes e parâmetros operacionais.', rlsPolicySummary: 'Escrita exclusiva de SUPERADMIN/ADMIN com geração automática de auditoria.', migrationFile: '0006_nexpartners_support_and_admin.sql' },
  { tableName: 'commission_rules', moduleGroup: 'Administração & Governança', description: 'Regras versionadas de comissão (não alteram transações já consolidadas).', rlsPolicySummary: 'Leitura interna; escrita exclusiva de SUPERADMIN/FINANCIAL.', migrationFile: '0005_nexpay_financial_core.sql' },
  { tableName: 'fee_rules', moduleGroup: 'Administração & Governança', description: 'Regras versionadas de taxas de processamento, saque e adicionais.', rlsPolicySummary: 'Leitura interna; escrita exclusiva de SUPERADMIN/FINANCIAL.', migrationFile: '0005_nexpay_financial_core.sql' },
  { tableName: 'pricing_versions', moduleGroup: 'Administração & Governança', description: 'Tabelas versionadas de precificação dinâmica por região e categoria.', rlsPolicySummary: 'Leitura autenticada; criação de nova versão restrita a SUPERADMIN/ADMIN.', migrationFile: '0004_services_dispatch_and_tracking.sql' },
  { tableName: 'payout_rules', moduleGroup: 'Administração & Governança', description: 'Políticas de repasse, valor mínimo de saque e dia de referência semanal.', rlsPolicySummary: 'Escrita exclusiva de SUPERADMIN/FINANCIAL.', migrationFile: '0005_nexpay_financial_core.sql' },
  { tableName: 'notifications', moduleGroup: 'Comunicação & Marketing', description: 'Central de notificações internas, Push PWA e eventos transacionais.', rlsPolicySummary: 'Isolado por recipient_user_id = auth.uid().', migrationFile: '0006_nexpartners_support_and_admin.sql' },
  { tableName: 'notification_preferences', moduleGroup: 'Comunicação & Marketing', description: 'Preferências de canais de alerta por usuário.', rlsPolicySummary: 'Isolado por user_id = auth.uid().', migrationFile: '0006_nexpartners_support_and_admin.sql' },
  { tableName: 'email_logs', moduleGroup: 'Comunicação & Marketing', description: 'Registro de envios transacionais de e-mail.', rlsPolicySummary: 'Restrito à Administração.', migrationFile: '0006_nexpartners_support_and_admin.sql' },
  { tableName: 'coupons', moduleGroup: 'Comunicação & Marketing', description: 'Cupons promocionais e códigos vinculados a campanhas/afiliados.', rlsPolicySummary: 'Leitura autenticada para validação; gestão por Admin.', migrationFile: '0006_nexpartners_support_and_admin.sql' },
  { tableName: 'promotions', moduleGroup: 'Comunicação & Marketing', description: 'Campanhas promocionais regionais.', rlsPolicySummary: 'Leitura autenticada; gestão por Admin.', migrationFile: '0006_nexpartners_support_and_admin.sql' },
  { tableName: 'referrals', moduleGroup: 'Comunicação & Marketing', description: 'Indicações diretas auditáveis.', rlsPolicySummary: 'Titular da indicação e Administração.', migrationFile: '0006_nexpartners_support_and_admin.sql' },
];
