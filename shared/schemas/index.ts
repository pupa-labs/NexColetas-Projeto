/**
 * NEXCOLETAS 2.0 — SCHEMAS DE VALIDAÇÃO E REGRAS PURAS (ZOD)
 * Fase 01 — Fundação
 */

import { z } from 'zod';
import { AppRole, PermissionKey } from '../types/index.ts';
import { OPERATIONAL_BASE_MANHUACU, RBAC_PERMISSIONS_MATRIX } from '../constants/index.ts';

/**
 * Validação estrita de URL do Supabase
 */
export const SupabaseUrlSchema = z
  .string()
  .trim()
  .url('A URL do Supabase deve ser uma URL HTTP/HTTPS válida.')
  .refine(
    (val) => {
      try {
        const parsed = new URL(val);
        return parsed.protocol === 'https:' || parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1';
      } catch {
        return false;
      }
    },
    { message: 'A URL do Supabase em produção/nuvem deve utilizar protocolo HTTPS.' }
  );

/**
 * Schema de validação das variáveis de ambiente do servidor
 */
export const ServerEnvSchema = z.object({
  NODE_ENV: z.enum(['development', 'staging', 'production', 'test']).default('development'),
  PORT: z.coerce.number().int().positive().default(3000),
  SUPABASE_URL: SupabaseUrlSchema,
  SUPABASE_ANON_KEY: z.string().trim().min(20, 'SUPABASE_ANON_KEY inválida ou ausente.'),
  SUPABASE_SERVICE_ROLE_KEY: z.string().trim().min(20, 'SUPABASE_SERVICE_ROLE_KEY inválida ou ausente.'),
  TIMEZONE: z.string().default('America/Sao_Paulo'),
  CURRENCY: z.literal('BRL').default('BRL'),
});

/**
 * Schema para valores monetários em centavos inteiros (Regra Inegociável #7)
 * Nunca aceitar valores em ponto flutuante para operações financeiras.
 */
export const MonetaryCentsSchema = z
  .number()
  .int('Valores monetários no NexPay devem ser armazenados exclusivamente em centavos inteiros.')
  .nonnegative('O valor em centavos não pode ser negativo.');

/**
 * Schema de validação para solicitação de verificação de permissão RBAC
 */
export const RbacCheckRequestSchema = z.object({
  roles: z.array(z.nativeEnum(AppRole)).min(1, 'Informe ao menos um perfil RBAC.'),
  permission: z.string().min(3),
});

/**
 * Schema de validação para verificação de elegibilidade geográfica regional
 */
export const CoverageCheckRequestSchema = z.object({
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  municipalityName: z.string().trim().min(2),
});

/**
 * Funções puras de domínio (Fase 01 — Fundação)
 */

/**
 * Verifica se um conjunto de roles possui determinada permissão no RBAC.
 */
export function hasPermissionForRoles(userRoles: AppRole[], requiredPermission: PermissionKey): boolean {
  if (!Array.isArray(userRoles) || userRoles.length === 0) {
    return false;
  }
  return userRoles.some((role) => {
    const permissions = RBAC_PERMISSIONS_MATRIX[role];
    return Array.isArray(permissions) && permissions.includes(requiredPermission);
  });
}

/**
 * Verifica se o usuário possui alguma das roles exigidas.
 */
export function hasAnyRole(userRoles: AppRole[], allowedRoles: AppRole[]): boolean {
  if (!Array.isArray(userRoles) || !Array.isArray(allowedRoles)) {
    return false;
  }
  return userRoles.some((r) => allowedRoles.includes(r));
}

/**
 * Impede auto-atribuição de roles privilegiadas por usuários comuns (Regra Inegociável #5.5 e #28).
 */
export function canAssignRole(actorRoles: AppRole[], targetRoleToAssign: AppRole): boolean {
  const isSuperAdmin = actorRoles.includes(AppRole.SUPERADMIN);
  if (isSuperAdmin) return true;

  const isAdmin = actorRoles.includes(AppRole.ADMIN);
  const nonAdminOperationalRoles: AppRole[] = [
    AppRole.CUSTOMER,
    AppRole.NEXDRIVER,
    AppRole.NEXPARTNER,
    AppRole.BUSINESS,
  ];
  if (isAdmin && nonAdminOperationalRoles.includes(targetRoleToAssign)) {
    return true;
  }
  return false;
}

/**
 * Calcula distância geodésica (Haversine) em quilômetros entre dois pontos.
 */
export function calculateHaversineDistanceKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371; // Raio médio da Terra em km
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Number((R * c).toFixed(2));
}

/**
 * Valida se uma localidade está dentro do raio operacional de Manhuaçu (100 km)
 * E se o município está explicitamente habilitado (Seção 1.2: "Não considerar que todos os
 * municípios dentro do raio estão automaticamente atendidos").
 */
export function evaluateRegionalCoverage(params: {
  latitude: number;
  longitude: number;
  municipalityName: string;
}): {
  withinRadius: boolean;
  municipalityEnabled: boolean;
  isCovered: boolean;
  distanceFromBaseKm: number;
  maxRadiusKm: number;
  reason: string;
} {
  const distanceFromBaseKm = calculateHaversineDistanceKm(
    OPERATIONAL_BASE_MANHUACU.latitude,
    OPERATIONAL_BASE_MANHUACU.longitude,
    params.latitude,
    params.longitude
  );

  const withinRadius = distanceFromBaseKm <= OPERATIONAL_BASE_MANHUACU.maxOperationalRadiusKm;
  const normalizedName = params.municipalityName.trim().toLowerCase();
  const municipalityRecord = OPERATIONAL_BASE_MANHUACU.initialEnabledMunicipalities.find(
    (m) => m.name.toLowerCase() === normalizedName
  );
  const municipalityEnabled = Boolean(municipalityRecord && municipalityRecord.enabled);
  const isCovered = withinRadius && municipalityEnabled;

  let reason = 'Cobertura ativa confirmada pela Base Operacional de Manhuaçu/MG.';
  if (!withinRadius) {
    reason = `Coordenada a ${distanceFromBaseKm} km excede o raio operacional máximo de ${OPERATIONAL_BASE_MANHUACU.maxOperationalRadiusKm} km.`;
  } else if (!municipalityEnabled) {
    reason = `O município "${params.municipalityName}" está dentro do raio (${distanceFromBaseKm} km), mas ainda não está habilitado para operação ativa.`;
  }

  return {
    withinRadius,
    municipalityEnabled,
    isCovered,
    distanceFromBaseKm,
    maxRadiusKm: OPERATIONAL_BASE_MANHUACU.maxOperationalRadiusKm,
    reason,
  };
}

/**
 * Converte e formata centavos inteiros para exibição em Real Brasileiro (BRL)
 * garantindo que cálculos internos usem exclusivamente inteiros.
 */
export function formatCentsToBRL(cents: number): string {
  if (!Number.isInteger(cents)) {
    throw new Error('Valor financeiro deve ser um número inteiro em centavos.');
  }
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(cents / 100);
}

/**
 * Calcula comissão e obrigação financeira em centavos inteiros para pagamento em dinheiro
 * (Seção 11.3: Exemplo R$ 100,00 -> 10% -> Operador deve R$ 10,00 à plataforma).
 */
export function calculateCashCollectionSettlementCents(
  serviceAmountCents: number,
  platformCommissionBasisPoints: number // Ex: 1000 = 10.00%
): {
  serviceAmountCents: number;
  platformFeeCents: number;
  driverNetRetainedCents: number;
  driverDebtGeneratedCents: number;
} {
  if (!Number.isInteger(serviceAmountCents) || serviceAmountCents <= 0) {
    throw new Error('O valor da coleta deve ser um inteiro positivo em centavos.');
  }
  if (
    !Number.isInteger(platformCommissionBasisPoints) ||
    platformCommissionBasisPoints < 0 ||
    platformCommissionBasisPoints > 10000
  ) {
    throw new Error('A taxa de comissão deve ser informada em basis points inteiros (0 a 10000).');
  }

  const platformFeeCents = Math.round((serviceAmountCents * platformCommissionBasisPoints) / 10000);
  const driverNetRetainedCents = serviceAmountCents - platformFeeCents;

  return {
    serviceAmountCents,
    platformFeeCents,
    driverNetRetainedCents,
    driverDebtGeneratedCents: platformFeeCents,
  };
}

/**
 * ============================================================================
 * ETAPA C — VALIDADORES DE DOCUMENTOS, SCHEMAS DE AUTENTICAÇÃO E RBAC DE ROTAS
 * ============================================================================
 */

export function onlyDigits(value: string): string {
  return value.replace(/\D/g, '');
}

/**
 * Validação algorítmica oficial de CPF (11 dígitos + dígitos verificadores).
 */
export function isValidCpf(raw: string): boolean {
  const digits = onlyDigits(raw);
  if (digits.length !== 11 || /^(\d)\1{10}$/.test(digits)) {
    return false;
  }
  let sum = 0;
  for (let i = 0; i < 9; i++) {
    sum += Number(digits[i]) * (10 - i);
  }
  let remainder = (sum * 10) % 11;
  if (remainder === 10 || remainder === 11) remainder = 0;
  if (remainder !== Number(digits[9])) return false;

  sum = 0;
  for (let i = 0; i < 10; i++) {
    sum += Number(digits[i]) * (11 - i);
  }
  remainder = (sum * 10) % 11;
  if (remainder === 10 || remainder === 11) remainder = 0;
  return remainder === Number(digits[10]);
}

/**
 * Validação algorítmica oficial de CNPJ (14 dígitos + dígitos verificadores).
 */
export function isValidCnpj(raw: string): boolean {
  const digits = onlyDigits(raw);
  if (digits.length !== 14 || /^(\d)\1{13}$/.test(digits)) {
    return false;
  }
  const calcDigit = (slice: string, weights: number[]) => {
    let sum = 0;
    for (let i = 0; i < weights.length; i++) {
      sum += Number(slice[i]) * weights[i];
    }
    const mod = sum % 11;
    return mod < 2 ? 0 : 11 - mod;
  };
  const d1 = calcDigit(digits.slice(0, 12), [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]);
  if (d1 !== Number(digits[12])) return false;
  const d2 = calcDigit(digits.slice(0, 13), [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]);
  return d2 === Number(digits[13]);
}

export const PUBLIC_SIGNUP_ROLES: readonly AppRole[] = [
  AppRole.CUSTOMER,
  AppRole.NEXDRIVER,
  AppRole.BUSINESS,
  AppRole.NEXPARTNER,
] as const;

export const PRIVILEGED_ROLES: readonly AppRole[] = [
  AppRole.SUPERADMIN,
  AppRole.ADMIN,
  AppRole.FINANCIAL,
  AppRole.OPERATIONAL,
  AppRole.SUPPORT,
  AppRole.ANALYST,
] as const;

export function isPrivilegedRole(role: AppRole): boolean {
  return PRIVILEGED_ROLES.includes(role);
}

export function isPublicSignupRole(role: string): boolean {
  return (PUBLIC_SIGNUP_ROLES as readonly string[]).includes(role);
}

export const PORTAL_ACCESS_POLICIES: Record<
  'cliente' | 'operador' | 'empresa' | 'afiliado' | 'suporte' | 'admin',
  {
    key: 'cliente' | 'operador' | 'empresa' | 'afiliado' | 'suporte' | 'admin';
    path: string;
    title: string;
    shortLabel: string;
    description: string;
    allowedRoles: AppRole[];
  }
> = {
  cliente: {
    key: 'cliente',
    path: '/app/cliente',
    title: 'Painel do Cliente',
    shortLabel: 'Cliente',
    description: 'Área autenticada para solicitantes pessoa física acompanharem cadastro, segurança e futuras coletas.',
    allowedRoles: [AppRole.CUSTOMER],
  },
  operador: {
    key: 'operador',
    path: '/app/operador',
    title: 'Painel do Operador (NexDriver)',
    shortLabel: 'NexDriver',
    description: 'Área autenticada para operadores parceiros acompanharem status NexVerify e futuras ofertas.',
    allowedRoles: [AppRole.NEXDRIVER],
  },
  empresa: {
    key: 'empresa',
    path: '/app/empresa',
    title: 'Painel Empresarial (B2B)',
    shortLabel: 'Empresa B2B',
    description: 'Área autenticada para contas corporativas CNPJ, validação documental e gestão de membros.',
    allowedRoles: [AppRole.BUSINESS],
  },
  afiliado: {
    key: 'afiliado',
    path: '/app/afiliado',
    title: 'Painel do Afiliado (NexPartners)',
    shortLabel: 'NexPartners',
    description: 'Área autenticada para parceiros divulgadores acompanharem cadastro, slug e programa de indicações.',
    allowedRoles: [AppRole.NEXPARTNER],
  },
  suporte: {
    key: 'suporte',
    path: '/app/suporte',
    title: 'Painel de Suporte (NexSupport)',
    shortLabel: 'NexSupport',
    description: 'Área restrita à equipe de suporte, administradores e superadministradores.',
    allowedRoles: [AppRole.SUPPORT, AppRole.ADMIN, AppRole.SUPERADMIN],
  },
  admin: {
    key: 'admin',
    path: '/admin',
    title: 'Painel Administrativo (NexColetas Control)',
    shortLabel: 'Administração',
    description: 'Área administrativa restrita à governança, operação, financeiro e auditoria da plataforma.',
    allowedRoles: [
      AppRole.SUPERADMIN,
      AppRole.ADMIN,
      AppRole.FINANCIAL,
      AppRole.OPERATIONAL,
      AppRole.ANALYST,
    ],
  },
};

export function getPermissionsForRoles(roles: AppRole[]): PermissionKey[] {
  const unique = new Set<PermissionKey>();
  for (const role of roles) {
    const list = RBAC_PERMISSIONS_MATRIX[role];
    if (Array.isArray(list)) {
      for (const perm of list) {
        unique.add(perm);
      }
    }
  }
  return Array.from(unique);
}

export function getAllowedPortalsForRoles(roles: AppRole[]) {
  return Object.values(PORTAL_ACCESS_POLICIES).filter((portal) =>
    hasAnyRole(roles, portal.allowedRoles)
  );
}

export function getPrimaryRole(roles: AppRole[]): AppRole {
  const priorityOrder: AppRole[] = [
    AppRole.SUPERADMIN,
    AppRole.ADMIN,
    AppRole.FINANCIAL,
    AppRole.OPERATIONAL,
    AppRole.ANALYST,
    AppRole.SUPPORT,
    AppRole.BUSINESS,
    AppRole.NEXDRIVER,
    AppRole.NEXPARTNER,
    AppRole.CUSTOMER,
  ];
  for (const candidate of priorityOrder) {
    if (roles.includes(candidate)) {
      return candidate;
    }
  }
  return AppRole.CUSTOMER;
}

export function getDefaultRouteForRoles(roles: AppRole[]): string {
  const primary = getPrimaryRole(roles);
  switch (primary) {
    case AppRole.SUPERADMIN:
    case AppRole.ADMIN:
    case AppRole.FINANCIAL:
    case AppRole.OPERATIONAL:
    case AppRole.ANALYST:
      return '/admin';
    case AppRole.SUPPORT:
      return '/app/suporte';
    case AppRole.BUSINESS:
      return '/app/empresa';
    case AppRole.NEXDRIVER:
      return '/app/operador';
    case AppRole.NEXPARTNER:
      return '/app/afiliado';
    case AppRole.CUSTOMER:
    default:
      return '/app/cliente';
  }
}

export const StrongPasswordSchema = z
  .string()
  .min(8, 'A senha deve ter no mínimo 8 caracteres.')
  .max(72, 'A senha deve ter no máximo 72 caracteres.')
  .refine((val) => /[A-Za-z]/.test(val), {
    message: 'A senha deve conter pelo menos uma letra.',
  })
  .refine((val) => /\d/.test(val), {
    message: 'A senha deve conter pelo menos um número.',
  });

const BasePhoneSchema = z
  .string()
  .trim()
  .refine((val) => {
    const digits = onlyDigits(val);
    return digits.length >= 10 && digits.length <= 11;
  }, 'Informe um telefone/WhatsApp válido com DDD (10 ou 11 dígitos).');

const OptionalCpfSchema = z
  .string()
  .trim()
  .optional()
  .or(z.literal(''))
  .refine((val) => !val || isValidCpf(val), 'CPF inválido. Verifique os 11 dígitos.');

const RequiredCpfSchema = z
  .string()
  .trim()
  .min(11, 'Informe o CPF.')
  .refine((val) => isValidCpf(val), 'CPF inválido. Verifique os 11 dígitos.');

const RequiredCnpjSchema = z
  .string()
  .trim()
  .min(14, 'Informe o CNPJ.')
  .refine((val) => isValidCnpj(val), 'CNPJ inválido. Verifique os 14 dígitos.');

const RequiredCpfOrCnpjSchema = z
  .string()
  .trim()
  .min(11, 'Informe o CPF ou CNPJ.')
  .refine(
    (val) => {
      const len = onlyDigits(val).length;
      if (len === 11) return isValidCpf(val);
      if (len === 14) return isValidCnpj(val);
      return false;
    },
    'Informe um CPF (11 dígitos) ou CNPJ (14 dígitos) válido.'
  );

const PixKeyTypeSchema = z.enum(['CPF', 'CNPJ', 'EMAIL', 'TELEFONE', 'ALEATORIA']);

const BaseRegistrationFields = {
  fullName: z
    .string()
    .trim()
    .min(3, 'Informe seu nome completo (mínimo 3 caracteres).')
    .max(120, 'Nome muito longo (máximo 120 caracteres).'),
  email: z.string().trim().toLowerCase().email('Informe um endereço de e-mail válido.'),
  phone: BasePhoneSchema,
  password: StrongPasswordSchema,
  acceptedTerms: z.literal(true, {
    message: 'É obrigatório aceitar os Termos de Uso da NexColetas.',
  }),
  acceptedPrivacy: z.literal(true, {
    message: 'É obrigatório aceitar a Política de Privacidade e LGPD.',
  }),
};

export const RegisterCustomerSchema = z.object({
  accountType: z.literal(AppRole.CUSTOMER),
  ...BaseRegistrationFields,
  cpf: OptionalCpfSchema,
  city: z.string().trim().min(2, 'Informe sua cidade.').max(80).optional().or(z.literal('')),
});

export const RegisterDriverSchema = z.object({
  accountType: z.literal(AppRole.NEXDRIVER),
  ...BaseRegistrationFields,
  cpf: RequiredCpfSchema,
  birthDate: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Informe a data de nascimento válida (AAAA-MM-DD).'),
  cnhNumber: z
    .string()
    .trim()
    .refine((v) => onlyDigits(v).length >= 9 && onlyDigits(v).length <= 11, 'Informe o número da CNH válido.'),
  cnhCategory: z.enum(['A', 'B', 'AB', 'C', 'D', 'E'], {
    message: 'Selecione uma categoria de CNH válida.',
  }),
  vehicleType: z.enum(['MOTO', 'CARRO_PASSEIO', 'UTILITARIO', 'VAN', 'CAMINHONETE'], {
    message: 'Selecione o tipo de veículo principal.',
  }),
  pixKeyType: PixKeyTypeSchema,
  pixKey: z.string().trim().min(4, 'Informe a chave PIX para recebimentos futuros.').max(140),
});

export const RegisterBusinessSchema = z.object({
  accountType: z.literal(AppRole.BUSINESS),
  ...BaseRegistrationFields,
  cpf: OptionalCpfSchema,
  legalName: z.string().trim().min(3, 'Informe a Razão Social da empresa.').max(160),
  tradeName: z.string().trim().min(2, 'Informe o Nome Fantasia da empresa.').max(160),
  cnpj: RequiredCnpjSchema,
  stateRegistration: z.string().trim().max(40).optional().or(z.literal('')),
  corporateEmail: z
    .string()
    .trim()
    .toLowerCase()
    .email('Informe um e-mail corporativo válido.'),
  corporatePhone: BasePhoneSchema,
});

export const RegisterAffiliateSchema = z.object({
  accountType: z.literal(AppRole.NEXPARTNER),
  ...BaseRegistrationFields,
  documentCpfCnpj: RequiredCpfOrCnpjSchema,
  customSlug: z
    .string()
    .trim()
    .toLowerCase()
    .min(3, 'O código/slug deve ter entre 3 e 32 caracteres.')
    .max(32, 'O código/slug deve ter entre 3 e 32 caracteres.')
    .regex(/^[a-z0-9-]+$/, 'Use apenas letras minúsculas, números e hífen no slug.'),
  pixKeyType: PixKeyTypeSchema,
  pixKey: z.string().trim().min(4, 'Informe a chave PIX para repasses futuros.').max(140),
});

export const RegisterAccountRequestSchema = z.discriminatedUnion('accountType', [
  RegisterCustomerSchema,
  RegisterDriverSchema,
  RegisterBusinessSchema,
  RegisterAffiliateSchema,
]);

export type RegisterAccountRequest = z.infer<typeof RegisterAccountRequestSchema>;

export const LoginRequestSchema = z.object({
  email: z.string().trim().toLowerCase().email('Informe um e-mail válido.'),
  password: z.string().min(1, 'Informe sua senha.'),
});

export const PasswordRecoveryRequestSchema = z.object({
  email: z.string().trim().toLowerCase().email('Informe um e-mail válido para recuperação.'),
  redirectTo: z
    .string()
    .trim()
    .url('URL de redirecionamento inválida.')
    .optional(),
});

export const PasswordResetRequestSchema = z
  .object({
    password: StrongPasswordSchema,
    confirmPassword: z.string().min(1, 'Confirme a nova senha.'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'As senhas informadas não conferem.',
    path: ['confirmPassword'],
  });

export const RoleAssignmentRequestSchema = z.object({
  targetUserId: z.string().uuid('ID do usuário alvo deve ser um UUID válido.'),
  role: z.nativeEnum(AppRole),
});

