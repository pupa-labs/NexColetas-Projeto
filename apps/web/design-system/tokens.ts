/**
 * NEXCOLETAS 2.0 — DESIGN SYSTEM TOKENS & ESTRUTURA DE NAVEGAÇÃO (ETAPA A)
 * Referência Oficial: MARKUP_FUNCIONAL_COMPLETO.md e Pranchas 01, 02 e 03
 */

import {
  AppRole,
  DriverStatus,
  PaymentStatus,
  ServiceStatus,
  VerificationStatus,
} from '../../../shared/types/index.ts';

export const NEX_COLORS = {
  // Paleta Oficial da Identidade Visual NexColetas
  forestGreen: '#0B2E1E',
  primaryGreen: '#166534',
  vibrantGreen: '#22C55E',
  limeGreen: '#84CC16',
  softLightGreen: '#F1FDF4',
  graphite: '#111827',
  white: '#FFFFFF',
  neutralCanvas: '#F8FAF9',

  // Aliases semânticos preservados para compatibilidade do Design System
  primaryDeepGreen: '#0B2E1E',
  secondaryGreen: '#166534',
  lightGreen: '#22C55E',
  softSurfaceBg: '#F1FDF4',
  softGreenTint: '#F1FDF4',
} as const;

export const NEX_BRAND_IDENTITY = {
  name: 'NexColetas',
  versionedName: 'NexColetas 2.0',
  visualSignature: 'Logística de Coletas Urbanas',
  slogan: 'Sua coleta. Nossa conexão.',
  location: 'Manhuaçu - MG',
} as const;

export const NEX_TYPOGRAPHY = {
  display: 'Montserrat',
  interface: 'Inter',
  mono: 'IBM Plex Mono',
} as const;

export const NEX_BRAND_ASSETS = {
  logoDark: '/brand/nexcoletas-logo-dark.png',
  logoLight: '/brand/nexcoletas-logo-light.png',
  logoMonochrome: '/brand/nexcoletas-logo-mono.png',
  symbol: '/brand/nexcoletas-symbol.png',
  appIcon: '/brand/nexcoletas-app-icon.png',
  faviconIco: '/favicon.ico',
  favicon16: '/brand/favicon-16x16.png',
  favicon32: '/brand/favicon-32x32.png',
  appleTouchIcon: '/brand/apple-touch-icon.png',
  pwaIcon192: '/brand/pwa-icon-192x192.png',
  pwaIcon512: '/brand/pwa-icon-512x512.png',
  pwaIconMaskable512: '/brand/pwa-icon-maskable-512x512.png',
} as const;

export type WorkspaceProfileKey =
  | 'cliente'
  | 'operador'
  | 'empresa'
  | 'afiliado'
  | 'suporte'
  | 'admin';

export interface NavItemSpec {
  id: string;
  label: string;
  path: string;
  badgeText?: string;
  plannedStage: string;
  requiredTables: string[];
  requiredRole: AppRole;
  mobileBottomNav?: boolean;
}

export interface WorkspaceProfileNavSpec {
  key: WorkspaceProfileKey;
  title: string;
  subtitle: string;
  requiredRole: AppRole;
  plannedStage: string;
  items: NavItemSpec[];
}

/**
 * Navegação Principal do Site Público (Seção 3 do Markup Funcional)
 */
export const PUBLIC_SITE_NAV_ITEMS = [
  { id: 'inicio', label: 'Início', path: '/', stage: 'ETAPA B' },
  { id: 'sobre', label: 'Sobre', path: '/sobre', stage: 'ETAPA B' },
  { id: 'como-funciona', label: 'Como Funciona', path: '/como-funciona', stage: 'ETAPA B' },
  { id: 'empresas', label: 'Empresas', path: '/empresas', stage: 'ETAPA B' },
  { id: 'seja-operador', label: 'Operadores', path: '/seja-operador', stage: 'ETAPA B' },
  { id: 'afiliados', label: 'Afiliados', path: '/afiliados', stage: 'ETAPA B' },
  { id: 'cobertura', label: 'Cobertura', path: '/cobertura', stage: 'ETAPA B' },
  { id: 'ajuda', label: 'Ajuda', path: '/ajuda', stage: 'ETAPA B' },
] as const;

export const PUBLIC_LEGAL_AND_SUPPORT_LINKS = [
  { label: 'Termos de Uso', path: '/termos-de-uso', stage: 'ETAPA B' },
  { label: 'Política de Privacidade (LGPD)', path: '/privacidade', stage: 'ETAPA B' },
  { label: 'Política de Cookies', path: '/cookies', stage: 'ETAPA B' },
  { label: 'Central de Ajuda / FAQ', path: '/ajuda', stage: 'ETAPA B' },
  { label: 'Contato', path: '/contato', stage: 'ETAPA B' },
] as const;

/**
 * Estrutura de Navegação dos 6 Painéis Logados (Desktop Sidebar + Mobile Bottom Nav)
 */
export const WORKSPACE_NAVIGATION_MAP: Record<WorkspaceProfileKey, WorkspaceProfileNavSpec> = {
  cliente: {
    key: 'cliente',
    title: 'Painel do Cliente',
    subtitle: 'Solicitação, acompanhamento e histórico de coletas',
    requiredRole: AppRole.CUSTOMER,
    plannedStage: 'ETAPA D',
    items: [
      { id: 'inicio', label: 'Início', path: '/painel/cliente/inicio', plannedStage: 'ETAPA D', requiredTables: ['profiles', 'customers', 'service_requests'], requiredRole: AppRole.CUSTOMER, mobileBottomNav: true },
      { id: 'solicitar', label: 'Solicitar Coleta', path: '/painel/cliente/solicitar', plannedStage: 'ETAPA D', requiredTables: ['service_categories', 'pricing_versions', 'service_requests', 'service_items'], requiredRole: AppRole.CUSTOMER, mobileBottomNav: true },
      { id: 'coletas', label: 'Minhas Coletas', path: '/painel/cliente/coletas', plannedStage: 'ETAPA D', requiredTables: ['service_requests', 'service_status_history', 'tracking_events'], requiredRole: AppRole.CUSTOMER, mobileBottomNav: true },
      { id: 'enderecos', label: 'Endereços', path: '/painel/cliente/enderecos', plannedStage: 'ETAPA D', requiredTables: ['user_addresses'], requiredRole: AppRole.CUSTOMER, mobileBottomNav: true },
      { id: 'pagamentos', label: 'Pagamentos', path: '/painel/cliente/pagamentos', plannedStage: 'ETAPA D', requiredTables: ['payments', 'service_proofs'], requiredRole: AppRole.CUSTOMER },
      { id: 'avaliacoes', label: 'Avaliações', path: '/painel/cliente/avaliacoes', plannedStage: 'ETAPA D', requiredTables: ['service_reviews'], requiredRole: AppRole.CUSTOMER },
      { id: 'suporte', label: 'Suporte', path: '/painel/cliente/suporte', plannedStage: 'ETAPA H', requiredTables: ['support_conversations', 'support_messages'], requiredRole: AppRole.CUSTOMER },
      { id: 'perfil', label: 'Perfil & LGPD', path: '/painel/cliente/perfil', plannedStage: 'ETAPA D', requiredTables: ['profiles', 'notification_preferences'], requiredRole: AppRole.CUSTOMER, mobileBottomNav: true },
    ],
  },
  operador: {
    key: 'operador',
    title: 'Painel do Operador (NexDriver)',
    subtitle: 'Disponibilidade, ofertas, execução, NexPay e NexVerify',
    requiredRole: AppRole.NEXDRIVER,
    plannedStage: 'ETAPA E',
    items: [
      { id: 'inicio', label: 'Início', path: '/painel/operador/inicio', plannedStage: 'ETAPA E', requiredTables: ['drivers', 'driver_availability', 'wallets'], requiredRole: AppRole.NEXDRIVER, mobileBottomNav: true },
      { id: 'ofertas', label: 'Ofertas de Coleta', path: '/painel/operador/ofertas', plannedStage: 'ETAPA E', requiredTables: ['service_offers', 'service_requests'], requiredRole: AppRole.NEXDRIVER, mobileBottomNav: true },
      { id: 'coletas', label: 'Minhas Coletas', path: '/painel/operador/coletas', plannedStage: 'ETAPA E', requiredTables: ['service_assignments', 'service_status_history', 'service_proofs'], requiredRole: AppRole.NEXDRIVER, mobileBottomNav: true },
      { id: 'carteira', label: 'Carteira (NexPay)', path: '/painel/operador/carteira', plannedStage: 'ETAPA E', requiredTables: ['wallets', 'wallet_transactions', 'ledger_entries', 'driver_debts', 'withdrawals'], requiredRole: AppRole.NEXDRIVER, mobileBottomNav: true },
      { id: 'disponibilidade', label: 'Disponibilidade & Veículos', path: '/painel/operador/disponibilidade', plannedStage: 'ETAPA E', requiredTables: ['driver_availability', 'driver_preferences', 'driver_vehicles'], requiredRole: AppRole.NEXDRIVER },
      { id: 'documentos', label: 'Verificação (NexVerify)', path: '/painel/operador/verificacao', plannedStage: 'ETAPA E', requiredTables: ['driver_documents', 'verification_requests', 'verification_badges'], requiredRole: AppRole.NEXDRIVER, mobileBottomNav: true },
      { id: 'avaliacoes', label: 'Avaliações', path: '/painel/operador/avaliacoes', plannedStage: 'ETAPA E', requiredTables: ['service_reviews'], requiredRole: AppRole.NEXDRIVER },
      { id: 'suporte', label: 'Suporte', path: '/painel/operador/suporte', plannedStage: 'ETAPA H', requiredTables: ['support_conversations'], requiredRole: AppRole.NEXDRIVER },
    ],
  },
  empresa: {
    key: 'empresa',
    title: 'Painel Empresarial (B2B)',
    subtitle: 'Logística corporativa, equipe, múltiplos locais e relatórios',
    requiredRole: AppRole.BUSINESS,
    plannedStage: 'ETAPA F',
    items: [
      { id: 'inicio', label: 'Início', path: '/painel/empresa/inicio', plannedStage: 'ETAPA F', requiredTables: ['business_accounts', 'service_requests'], requiredRole: AppRole.BUSINESS, mobileBottomNav: true },
      { id: 'solicitar', label: 'Nova Coleta B2B', path: '/painel/empresa/solicitar', plannedStage: 'ETAPA F', requiredTables: ['business_accounts', 'business_pricing', 'service_requests'], requiredRole: AppRole.BUSINESS, mobileBottomNav: true },
      { id: 'coletas', label: 'Coletas da Empresa', path: '/painel/empresa/coletas', plannedStage: 'ETAPA F', requiredTables: ['service_requests', 'service_assignments'], requiredRole: AppRole.BUSINESS, mobileBottomNav: true },
      { id: 'equipe', label: 'Membros da Equipe', path: '/painel/empresa/equipe', plannedStage: 'ETAPA F', requiredTables: ['business_members'], requiredRole: AppRole.BUSINESS, mobileBottomNav: true },
      { id: 'relatorios', label: 'Faturamento & Relatórios', path: '/painel/empresa/relatorios', plannedStage: 'ETAPA F', requiredTables: ['payments', 'business_pricing'], requiredRole: AppRole.BUSINESS, mobileBottomNav: true },
      { id: 'documentos', label: 'Verificação CNPJ', path: '/painel/empresa/documentos', plannedStage: 'ETAPA F', requiredTables: ['business_documents', 'verification_badges'], requiredRole: AppRole.BUSINESS },
      { id: 'suporte', label: 'Suporte B2B', path: '/painel/empresa/suporte', plannedStage: 'ETAPA H', requiredTables: ['support_conversations'], requiredRole: AppRole.BUSINESS },
    ],
  },
  afiliado: {
    key: 'afiliado',
    title: 'Painel do Afiliado (NexPartners)',
    subtitle: 'Indicações, campanhas CTA/REV, comissões e saque semanal Pix',
    requiredRole: AppRole.NEXPARTNER,
    plannedStage: 'ETAPA G',
    items: [
      { id: 'inicio', label: 'Início', path: '/painel/afiliado/inicio', plannedStage: 'ETAPA G', requiredTables: ['affiliates', 'affiliate_clicks', 'affiliate_conversions'], requiredRole: AppRole.NEXPARTNER, mobileBottomNav: true },
      { id: 'links', label: 'Meus Links & Código', path: '/painel/afiliado/links', plannedStage: 'ETAPA G', requiredTables: ['affiliates', 'affiliate_campaigns'], requiredRole: AppRole.NEXPARTNER, mobileBottomNav: true },
      { id: 'conversoes', label: 'Indicações & Conversões', path: '/painel/afiliado/conversoes', plannedStage: 'ETAPA G', requiredTables: ['affiliate_referrals', 'affiliate_attributions', 'affiliate_conversions'], requiredRole: AppRole.NEXPARTNER, mobileBottomNav: true },
      { id: 'comissoes', label: 'Carteira & Comissões', path: '/painel/afiliado/comissoes', plannedStage: 'ETAPA G', requiredTables: ['wallets', 'affiliate_commissions'], requiredRole: AppRole.NEXPARTNER, mobileBottomNav: true },
      { id: 'saque', label: 'Solicitar Saque (Pix)', path: '/painel/afiliado/saque', plannedStage: 'ETAPA G', requiredTables: ['affiliate_payout_requests', 'withdrawals', 'payout_rules'], requiredRole: AppRole.NEXPARTNER, mobileBottomNav: true },
      { id: 'suporte', label: 'Suporte Afiliado', path: '/painel/afiliado/suporte', plannedStage: 'ETAPA H', requiredTables: ['support_conversations'], requiredRole: AppRole.NEXPARTNER },
    ],
  },
  suporte: {
    key: 'suporte',
    title: 'Central de Atendimento (NexSupport)',
    subtitle: 'Filas por departamento, triagem IA somente-leitura e atendentes',
    requiredRole: AppRole.SUPPORT,
    plannedStage: 'ETAPA H',
    items: [
      { id: 'conversas', label: 'Conversas Ativas', path: '/painel/suporte/conversas', plannedStage: 'ETAPA H', requiredTables: ['support_conversations', 'support_messages'], requiredRole: AppRole.SUPPORT, mobileBottomNav: true },
      { id: 'departamentos', label: 'Departamentos & Filas', path: '/painel/suporte/departamentos', plannedStage: 'ETAPA H', requiredTables: ['support_departments', 'support_agents', 'support_assignments'], requiredRole: AppRole.SUPPORT, mobileBottomNav: true },
      { id: 'ia', label: 'Triagem IA (Read-Only)', path: '/painel/suporte/ia', plannedStage: 'ETAPA H', requiredTables: ['support_ai_sessions'], requiredRole: AppRole.SUPPORT, mobileBottomNav: true },
      { id: 'avaliacoes', label: 'Satisfação', path: '/painel/suporte/avaliacoes', plannedStage: 'ETAPA H', requiredTables: ['support_satisfaction'], requiredRole: AppRole.SUPPORT, mobileBottomNav: true },
    ],
  },
  admin: {
    key: 'admin',
    title: 'NexColetas Control (Admin)',
    subtitle: 'Governança completa, NexDispatch, NexPay, NexVerify e Auditoria',
    requiredRole: AppRole.SUPERADMIN,
    plannedStage: 'ETAPA I',
    items: [
      { id: 'dashboard', label: 'Dashboard Geral', path: '/painel/admin/dashboard', plannedStage: 'ETAPA I', requiredTables: ['profiles', 'drivers', 'service_requests', 'wallets'], requiredRole: AppRole.ADMIN, mobileBottomNav: true },
      { id: 'usuarios', label: 'Usuários & Roles', path: '/painel/admin/usuarios', plannedStage: 'ETAPA I', requiredTables: ['profiles', 'user_roles', 'customers'], requiredRole: AppRole.ADMIN },
      { id: 'operadores', label: 'Operadores (NexDrivers)', path: '/painel/admin/operadores', plannedStage: 'ETAPA I', requiredTables: ['drivers', 'driver_vehicles', 'driver_availability'], requiredRole: AppRole.OPERATIONAL, mobileBottomNav: true },
      { id: 'empresas', label: 'Empresas B2B', path: '/painel/admin/empresas', plannedStage: 'ETAPA I', requiredTables: ['business_accounts', 'business_pricing'], requiredRole: AppRole.ADMIN },
      { id: 'afiliados', label: 'Afiliados (NexPartners)', path: '/painel/admin/afiliados', plannedStage: 'ETAPA I', requiredTables: ['affiliates', 'affiliate_campaigns', 'affiliate_commissions'], requiredRole: AppRole.ADMIN },
      { id: 'coletas', label: 'Coletas & Distribuição', path: '/painel/admin/coletas', plannedStage: 'ETAPA I', requiredTables: ['service_requests', 'dispatch_assignments', 'dispatch_rules'], requiredRole: AppRole.OPERATIONAL, mobileBottomNav: true },
      { id: 'financeiro', label: 'Financeiro (NexPay)', path: '/painel/admin/financeiro', plannedStage: 'ETAPA I', requiredTables: ['wallets', 'ledger_entries', 'payments', 'withdrawals', 'payment_reconciliations'], requiredRole: AppRole.FINANCIAL, mobileBottomNav: true },
      { id: 'verificacoes', label: 'Verificações (NexVerify)', path: '/painel/admin/verificacoes', plannedStage: 'ETAPA I', requiredTables: ['verification_requests', 'verification_documents', 'verification_badges'], requiredRole: AppRole.OPERATIONAL },
      { id: 'cobertura', label: 'Cobertura & Municípios', path: '/painel/admin/cobertura', plannedStage: 'ETAPA I', requiredTables: ['operational_bases', 'covered_municipalities'], requiredRole: AppRole.ADMIN },
      { id: 'taxas', label: 'Categorias, Preços & Taxas', path: '/painel/admin/taxas', plannedStage: 'ETAPA I', requiredTables: ['service_categories', 'pricing_versions', 'commission_rules', 'fee_rules', 'payout_rules'], requiredRole: AppRole.SUPERADMIN },
      { id: 'auditoria', label: 'Logs & Auditoria', path: '/painel/admin/auditoria', plannedStage: 'ETAPA I', requiredTables: ['admin_audit_logs', 'system_settings'], requiredRole: AppRole.ANALYST, mobileBottomNav: true },
    ],
  },
};

/**
 * Rótulos oficiais em Português Brasileiro e estilos semânticos para os 18 estados da coleta
 */
export const SERVICE_STATUS_META: Record<
  ServiceStatus,
  { label: string; tone: 'green' | 'amber' | 'neutral' | 'red' }
> = {
  [ServiceStatus.SOLICITADA]: { label: 'Solicitada', tone: 'neutral' },
  [ServiceStatus.AGUARDANDO_PAGAMENTO]: { label: 'Aguardando Pagamento', tone: 'amber' },
  [ServiceStatus.PAGAMENTO_CONFIRMADO]: { label: 'Pagamento Confirmado', tone: 'green' },
  [ServiceStatus.AGUARDANDO_OPERADOR]: { label: 'Aguardando Operador', tone: 'amber' },
  [ServiceStatus.OFERTADA]: { label: 'Ofertada ao Operador', tone: 'amber' },
  [ServiceStatus.ACEITA]: { label: 'Aceita pelo Operador', tone: 'green' },
  [ServiceStatus.A_CAMINHO_DA_ORIGEM]: { label: 'A Caminho da Origem', tone: 'green' },
  [ServiceStatus.CHEGOU_NA_ORIGEM]: { label: 'Chegou na Origem', tone: 'green' },
  [ServiceStatus.COLETADA]: { label: 'Coleta Realizada', tone: 'green' },
  [ServiceStatus.EM_TRANSITO]: { label: 'Em Trânsito', tone: 'green' },
  [ServiceStatus.CHEGOU_NO_DESTINO]: { label: 'Chegou no Destino', tone: 'green' },
  [ServiceStatus.ENTREGUE]: { label: 'Entregue', tone: 'green' },
  [ServiceStatus.CONCLUIDA]: { label: 'Concluída', tone: 'green' },
  [ServiceStatus.RECUSADA]: { label: 'Recusada', tone: 'red' },
  [ServiceStatus.EXPIRADA]: { label: 'Expirada', tone: 'neutral' },
  [ServiceStatus.CANCELADA]: { label: 'Cancelada', tone: 'red' },
  [ServiceStatus.FALHA_NA_ENTREGA]: { label: 'Falha na Entrega', tone: 'red' },
  [ServiceStatus.EM_DISPUTA]: { label: 'Em Disputa', tone: 'amber' },
};

export const DRIVER_STATUS_META: Record<
  DriverStatus,
  { label: string; tone: 'green' | 'amber' | 'neutral' | 'red' }
> = {
  [DriverStatus.PENDENTE]: { label: 'Cadastro Pendente', tone: 'neutral' },
  [DriverStatus.EM_ANALISE]: { label: 'Em Análise Documental', tone: 'amber' },
  [DriverStatus.APROVADO]: { label: 'Aprovado', tone: 'green' },
  [DriverStatus.ATIVO]: { label: 'Ativo para Coletas', tone: 'green' },
  [DriverStatus.REPROVADO]: { label: 'Reprovado', tone: 'red' },
  [DriverStatus.SUSPENSO]: { label: 'Suspenso', tone: 'amber' },
  [DriverStatus.BLOQUEADO]: { label: 'Bloqueado', tone: 'red' },
};

export const VERIFICATION_STATUS_META: Record<
  VerificationStatus,
  { label: string; tone: 'green' | 'amber' | 'neutral' | 'red' }
> = {
  [VerificationStatus.ENVIADO]: { label: 'Enviado', tone: 'neutral' },
  [VerificationStatus.EM_ANALISE]: { label: 'Em Análise', tone: 'amber' },
  [VerificationStatus.APROVADO]: { label: 'Aprovado', tone: 'green' },
  [VerificationStatus.REPROVADO]: { label: 'Reprovado', tone: 'red' },
  [VerificationStatus.CORRECAO_SOLICITADA]: { label: 'Correção Solicitada', tone: 'amber' },
  [VerificationStatus.EXPIRADO]: { label: 'Documento Expirado', tone: 'red' },
  [VerificationStatus.SUSPENSO]: { label: 'Suspenso', tone: 'red' },
};

export const PAYMENT_STATUS_META: Record<
  PaymentStatus,
  { label: string; tone: 'green' | 'amber' | 'neutral' | 'red' }
> = {
  [PaymentStatus.PENDING]: { label: 'Aguardando Confirmação', tone: 'amber' },
  [PaymentStatus.APPROVED]: { label: 'Aprovado (Webhook)', tone: 'green' },
  [PaymentStatus.AUTHORIZED]: { label: 'Autorizado', tone: 'green' },
  [PaymentStatus.IN_PROCESS]: { label: 'Em Processamento', tone: 'amber' },
  [PaymentStatus.REJECTED]: { label: 'Recusado', tone: 'red' },
  [PaymentStatus.CANCELLED]: { label: 'Cancelado', tone: 'neutral' },
  [PaymentStatus.REFUNDED]: { label: 'Estornado', tone: 'neutral' },
  [PaymentStatus.CHARGED_BACK]: { label: 'Contestação (Chargeback)', tone: 'red' },
};
