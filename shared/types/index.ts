/**
 * NEXCOLETAS 2.0 — TIPOS COMPARTILHADOS (SHARED TYPES)
 * Fase 01 — Fundação
 */

export enum AppRole {
  CUSTOMER = 'CUSTOMER',
  NEXDRIVER = 'NEXDRIVER',
  NEXPARTNER = 'NEXPARTNER',
  BUSINESS = 'BUSINESS',
  SUPERADMIN = 'SUPERADMIN',
  ADMIN = 'ADMIN',
  FINANCIAL = 'FINANCIAL',
  OPERATIONAL = 'OPERATIONAL',
  SUPPORT = 'SUPPORT',
  ANALYST = 'ANALYST',
}

export enum DriverStatus {
  PENDENTE = 'PENDENTE',
  EM_ANALISE = 'EM_ANALISE',
  APROVADO = 'APROVADO',
  ATIVO = 'ATIVO',
  REPROVADO = 'REPROVADO',
  SUSPENSO = 'SUSPENSO',
  BLOQUEADO = 'BLOQUEADO',
}

export enum ServiceStatus {
  SOLICITADA = 'SOLICITADA',
  AGUARDANDO_PAGAMENTO = 'AGUARDANDO_PAGAMENTO',
  PAGAMENTO_CONFIRMADO = 'PAGAMENTO_CONFIRMADO',
  AGUARDANDO_OPERADOR = 'AGUARDANDO_OPERADOR',
  OFERTADA = 'OFERTADA',
  ACEITA = 'ACEITA',
  A_CAMINHO_DA_ORIGEM = 'A_CAMINHO_DA_ORIGEM',
  CHEGOU_NA_ORIGEM = 'CHEGOU_NA_ORIGEM',
  COLETADA = 'COLETADA',
  EM_TRANSITO = 'EM_TRANSITO',
  CHEGOU_NO_DESTINO = 'CHEGOU_NO_DESTINO',
  ENTREGUE = 'ENTREGUE',
  CONCLUIDA = 'CONCLUIDA',
  RECUSADA = 'RECUSADA',
  EXPIRADA = 'EXPIRADA',
  CANCELADA = 'CANCELADA',
  FALHA_NA_ENTREGA = 'FALHA_NA_ENTREGA',
  EM_DISPUTA = 'EM_DISPUTA',
}

export enum VerificationStatus {
  ENVIADO = 'ENVIADO',
  EM_ANALISE = 'EM_ANALISE',
  APROVADO = 'APROVADO',
  REPROVADO = 'REPROVADO',
  CORRECAO_SOLICITADA = 'CORRECAO_SOLICITADA',
  EXPIRADO = 'EXPIRADO',
  SUSPENSO = 'SUSPENSO',
}

export enum PaymentStatus {
  PENDING = 'PENDING',
  APPROVED = 'APPROVED',
  AUTHORIZED = 'AUTHORIZED',
  IN_PROCESS = 'IN_PROCESS',
  REJECTED = 'REJECTED',
  CANCELLED = 'CANCELLED',
  REFUNDED = 'REFUNDED',
  CHARGED_BACK = 'CHARGED_BACK',
}

export enum WalletOwnerType {
  NEXDRIVER = 'NEXDRIVER',
  NEXPARTNER = 'NEXPARTNER',
  NEXCOLETAS = 'NEXCOLETAS',
}

export enum CommissionModel {
  CPA = 'CPA',
  CTA = 'CTA',
  REV = 'REV',
  HYBRID = 'HYBRID',
}

export type PermissionKey =
  | 'profile:read_own'
  | 'profile:update_own'
  | 'address:manage_own'
  | 'service:create'
  | 'service:read_own'
  | 'service:accept_offer'
  | 'service:update_execution'
  | 'service:dispatch_manage'
  | 'wallet:read_own'
  | 'wallet:request_withdrawal'
  | 'wallet:manage_all'
  | 'verification:submit_own'
  | 'verification:review_all'
  | 'affiliate:read_own'
  | 'affiliate:manage_campaigns'
  | 'business:manage_own'
  | 'support:open_ticket'
  | 'support:handle_tickets'
  | 'admin:users_manage'
  | 'admin:roles_manage'
  | 'admin:settings_manage'
  | 'admin:audit_read'
  | 'admin:reports_read';

export interface StorageBucketSpec {
  id: string;
  description: string;
  isPublic: boolean;
  fileSizeLimitBytes: number;
  allowedMimeTypes: string[];
  accessPolicySummary: string;
}

export interface PlannedTableSpec {
  tableName: string;
  moduleGroup: string;
  description: string;
  rlsPolicySummary: string;
  migrationFile: string;
  existsInRemote?: boolean;
}

export interface MigrationFileSpec {
  id: string;
  filename: string;
  title: string;
  description: string;
  tablesCreated: string[];
  sqlContent?: string;
}

export interface HealthCheckReport {
  status: 'healthy' | 'degraded' | 'error';
  timestamp: string;
  timezone: string;
  currency: string;
  regionBase: {
    city: string;
    state: string;
    maxRadiusKm: number;
  };
  environment: {
    nodeEnv: string;
    hasSupabaseUrl: boolean;
    hasSupabaseAnonKey: boolean;
    hasSupabaseServiceRoleKey: boolean;
    hasViteSupabaseUrl: boolean;
    hasViteSupabaseAnonKey: boolean;
    urlValidFormat: boolean;
    frontendBackendUrlMatch: boolean;
  };
  supabase: {
    postgrestConnected: boolean;
    postgrestHttpStatus: number | null;
    authAdminConnected: boolean;
    storageConnected: boolean;
    latencyMs: number;
    exposedTablesCount: number;
    exposedTables: string[];
    bucketsConfiguredCount: number;
    buckets: Array<{
      id: string;
      public: boolean;
      fileSizeLimit: number | null;
      allowedMimeTypes: string[] | null;
      status: 'verified' | 'missing';
    }>;
    schemaReadiness: {
      totalPlannedTables: number;
      deployedTablesCount: number;
      pendingMigrationsCount: number;
      isSchemaFullyDeployed: boolean;
    };
    errors: string[];
  };
}

/**
 * ETAPA C — CONTRATOS COMPARTILHADOS DE AUTENTICAÇÃO, CADASTRO E RBAC
 */
export type PublicSignupAccountType =
  | AppRole.CUSTOMER
  | AppRole.NEXDRIVER
  | AppRole.BUSINESS
  | AppRole.NEXPARTNER;

export type PortalKey =
  | 'cliente'
  | 'operador'
  | 'empresa'
  | 'afiliado'
  | 'suporte'
  | 'admin';

export type PixKeyType = 'CPF' | 'CNPJ' | 'EMAIL' | 'TELEFONE' | 'ALEATORIA';

export type AuthDatabaseSyncStatus = 'synced' | 'pending_migrations';

export type AuthRolesSource =
  | 'database_user_roles'
  | 'supabase_app_metadata'
  | 'default_minimum';

export interface PortalAccessSpec {
  key: PortalKey;
  path: string;
  title: string;
  shortLabel: string;
  description: string;
  allowedRoles: AppRole[];
}

export interface OnboardingProfileSummary {
  accountType: PublicSignupAccountType | AppRole;
  statusLabel: string;
  requiresVerification: boolean;
  metadata?: Record<string, string | boolean | null>;
}

export interface AuthenticatedUserSummary {
  id: string;
  email: string;
  fullName: string;
  phone: string | null;
  cpf: string | null;
  emailConfirmed: boolean;
  createdAt: string | null;
  lastSignInAt: string | null;
  roles: AppRole[];
  primaryRole: AppRole;
  permissions: PermissionKey[];
  allowedPortals: PortalAccessSpec[];
  defaultRoute: string;
  onboarding: OnboardingProfileSummary;
  rolesSource: AuthRolesSource;
  databaseSyncStatus: AuthDatabaseSyncStatus;
}

