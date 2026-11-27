/**
 * NEXCOLETAS 2.0 — SERVIÇO DE AUTENTICAÇÃO, CADASTRO POR PERFIL E RBAC
 * Etapa C — Login, Cadastro e Autenticação (Supabase Auth + PostgreSQL + RLS)
 *
 * Regras de segurança inegociáveis:
 * - Nunca armazena senhas manualmente em tabelas customizadas (100% Supabase Auth).
 * - Nunca permite auto-atribuição de roles privilegiadas (ADMIN, SUPERADMIN, etc.).
 * - Grava metadados de role somente em app_metadata (exclusivo service_role) e public.user_roles.
 * - Valida todos os campos com Zod antes de qualquer operação.
 */

import {
  canAssignRole,
  getAllowedPortalsForRoles,
  getDefaultRouteForRoles,
  getPermissionsForRoles,
  getPrimaryRole,
  isPrivilegedRole,
  onlyDigits,
  RegisterAccountRequest,
  RegisterAccountRequestSchema,
} from '../../../shared/schemas/index.ts';
import {
  AppRole,
  AuthDatabaseSyncStatus,
  AuthenticatedUserSummary,
  OnboardingProfileSummary,
} from '../../../shared/types/index.ts';
import { getSupabaseAdminClient, getSupabaseAnonServerClient } from '../lib/supabaseAdmin.ts';
import { AuthenticatedUserContext } from '../middleware/auth.ts';
import {
  isPostgrestMissingTableError,
  recordSecurityAuditEvent,
} from './auditService.ts';

export interface RequestMeta {
  ipAddress: string | null;
  userAgent: string | null;
  origin: string | null;
}

export class AuthServiceError extends Error {
  statusCode: number;
  code: string;
  issues?: Array<{ path: string; message: string }>;

  constructor(
    statusCode: number,
    code: string,
    message: string,
    issues?: Array<{ path: string; message: string }>
  ) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.issues = issues;
  }
}

function detectPrivilegedRoleTampering(rawBody: Record<string, unknown>): AppRole | null {
  const candidates: unknown[] = [rawBody.accountType, rawBody.role];
  if (Array.isArray(rawBody.roles)) {
    candidates.push(...rawBody.roles);
  }
  const allRoles = new Set<string>(Object.values(AppRole));
  for (const item of candidates) {
    if (typeof item === 'string') {
      const normalized = item.trim().toUpperCase();
      if (allRoles.has(normalized) && isPrivilegedRole(normalized as AppRole)) {
        return normalized as AppRole;
      }
    }
  }
  return null;
}

function translateSupabaseAuthError(message: string): { status: number; code: string; ptMessage: string } {
  const lower = message.toLowerCase();
  if (lower.includes('rate limit') || lower.includes('too many requests')) {
    return {
      status: 429,
      code: 'AUTH_RATE_LIMITED',
      ptMessage: 'Muitas tentativas em sequência. Aguarde alguns instantes e tente novamente.',
    };
  }
  if (
    lower.includes('already registered') ||
    lower.includes('already been registered') ||
    lower.includes('already exists') ||
    lower.includes('duplicate')
  ) {
    return {
      status: 409,
      code: 'EMAIL_ALREADY_REGISTERED',
      ptMessage: 'Este endereço de e-mail já está cadastrado na NexColetas. Tente entrar ou recuperar sua senha.',
    };
  }
  if (lower.includes('password') && (lower.includes('weak') || lower.includes('short') || lower.includes('least'))) {
    return {
      status: 400,
      code: 'WEAK_PASSWORD',
      ptMessage: 'A senha escolhida não atende aos requisitos mínimos de segurança.',
    };
  }
  if (lower.includes('invalid email') || lower.includes('email address')) {
    return {
      status: 400,
      code: 'INVALID_EMAIL',
      ptMessage: 'O endereço de e-mail informado não é válido para cadastro.',
    };
  }
  return {
    status: 400,
    code: 'SUPABASE_AUTH_ERROR',
    ptMessage: 'Não foi possível concluir o cadastro no momento. Verifique os dados e tente novamente.',
  };
}

function buildOnboardingMetadata(payload: RegisterAccountRequest): OnboardingProfileSummary {
  switch (payload.accountType) {
    case AppRole.CUSTOMER:
      return {
        accountType: AppRole.CUSTOMER,
        statusLabel: 'Conta ativa (Cliente)',
        requiresVerification: false,
        metadata: {
          city: payload.city || null,
          acceptedTerms: true,
          acceptedPrivacy: true,
        },
      };

    case AppRole.NEXDRIVER:
      return {
        accountType: AppRole.NEXDRIVER,
        statusLabel: 'PENDENTE — Aguardando verificação documental (NexVerify)',
        requiresVerification: true,
        metadata: {
          driverStatus: 'PENDENTE',
          cnhCategory: payload.cnhCategory,
          vehicleType: payload.vehicleType,
          pixKeyType: payload.pixKeyType,
          birthDate: payload.birthDate,
        },
      };

    case AppRole.BUSINESS:
      return {
        accountType: AppRole.BUSINESS,
        statusLabel: 'ENVIADO — Em validação cadastral empresarial (B2B)',
        requiresVerification: true,
        metadata: {
          verificationStatus: 'ENVIADO',
          legalName: payload.legalName,
          tradeName: payload.tradeName,
          cnpj: onlyDigits(payload.cnpj),
          corporateEmail: payload.corporateEmail,
          corporatePhone: onlyDigits(payload.corporatePhone),
          stateRegistration: payload.stateRegistration || null,
        },
      };

    case AppRole.NEXPARTNER:
      return {
        accountType: AppRole.NEXPARTNER,
        statusLabel: 'ENVIADO — Cadastro de afiliado em análise (NexPartners)',
        requiresVerification: true,
        metadata: {
          affiliateStatus: 'ENVIADO',
          customSlug: payload.customSlug,
          pixKeyType: payload.pixKeyType,
        },
      };
  }
}

/**
 * Sincroniza as tabelas public.profiles, public.user_roles e a tabela específica do perfil
 * quando as migrations SQL estiverem aplicadas no Supabase PostgreSQL.
 */
async function syncProfileTablesIfDeployed(
  userId: string,
  payload: RegisterAccountRequest
): Promise<AuthDatabaseSyncStatus> {
  const adminClient = getSupabaseAdminClient();
  const cleanPhone = onlyDigits(payload.phone);
  const cleanCpf =
    'cpf' in payload && payload.cpf ? onlyDigits(payload.cpf) : null;
  const nowIso = new Date().toISOString();

  const { error: profileError } = await adminClient.from('profiles').upsert(
    {
      id: userId,
      full_name: payload.fullName,
      email: payload.email,
      phone: cleanPhone,
      cpf: cleanCpf,
      is_active: true,
      terms_accepted_at: nowIso,
      privacy_accepted_at: nowIso,
    },
    { onConflict: 'id' }
  );

  if (profileError) {
    if (isPostgrestMissingTableError(profileError)) {
      return 'pending_migrations';
    }
    if (profileError.code === '23505') {
      throw new AuthServiceError(
        409,
        'DUPLICATE_DOCUMENT',
        'O CPF ou e-mail informado já está vinculado a outro cadastro na NexColetas.'
      );
    }
    throw new AuthServiceError(
      500,
      'PROFILE_PERSISTENCE_ERROR',
      'Não foi possível salvar o perfil do usuário no banco de dados.'
    );
  }

  // Garante a role oficial do perfil escolhido em public.user_roles
  const { error: roleError } = await adminClient.from('user_roles').upsert(
    {
      user_id: userId,
      role: payload.accountType,
      is_active: true,
    },
    { onConflict: 'user_id,role' }
  );

  if (roleError && !isPostgrestMissingTableError(roleError)) {
    throw new AuthServiceError(
      500,
      'ROLE_PERSISTENCE_ERROR',
      'Não foi possível associar o perfil de acesso ao usuário.'
    );
  }

  // Se o perfil não for CUSTOMER, desativa eventual role CUSTOMER padrão inserida pela trigger 0002
  // para manter o princípio do menor privilégio por perfil.
  if (payload.accountType !== AppRole.CUSTOMER) {
    await adminClient
      .from('user_roles')
      .update({ is_active: false })
      .eq('user_id', userId)
      .eq('role', AppRole.CUSTOMER);
  }

  // Persiste tabela específica de cada um dos 4 perfis públicos
  if (payload.accountType === AppRole.CUSTOMER) {
    const { error } = await adminClient.from('customers').upsert(
      { user_id: userId },
      { onConflict: 'user_id' }
    );
    if (error && !isPostgrestMissingTableError(error)) {
      throw new AuthServiceError(500, 'CUSTOMER_SYNC_ERROR', 'Erro ao registrar perfil de cliente.');
    }
  } else if (payload.accountType === AppRole.NEXDRIVER) {
    const { error } = await adminClient.from('drivers').upsert(
      {
        user_id: userId,
        cpf: onlyDigits(payload.cpf),
        birth_date: payload.birthDate,
        cnh_number: onlyDigits(payload.cnhNumber),
        cnh_category: payload.cnhCategory,
        status: 'PENDENTE',
        pix_key_type: payload.pixKeyType,
        pix_key: payload.pixKey,
      },
      { onConflict: 'user_id' }
    );
    if (error && !isPostgrestMissingTableError(error)) {
      if (error.code === '23505') {
        throw new AuthServiceError(409, 'DUPLICATE_DRIVER_CPF', 'Este CPF já está cadastrado como operador NexDriver.');
      }
      throw new AuthServiceError(500, 'DRIVER_SYNC_ERROR', 'Erro ao registrar perfil de operador NexDriver.');
    }
  } else if (payload.accountType === AppRole.BUSINESS) {
    const { data: businessRow, error: bizErr } = await adminClient
      .from('business_accounts')
      .insert({
        owner_user_id: userId,
        legal_name: payload.legalName,
        trade_name: payload.tradeName,
        cnpj: onlyDigits(payload.cnpj),
        state_registration: payload.stateRegistration || null,
        corporate_email: payload.corporateEmail,
        corporate_phone: onlyDigits(payload.corporatePhone),
        verification_status: 'ENVIADO',
        is_active: false,
      })
      .select('id')
      .maybeSingle();

    if (bizErr && !isPostgrestMissingTableError(bizErr)) {
      if (bizErr.code === '23505') {
        throw new AuthServiceError(409, 'DUPLICATE_BUSINESS_CNPJ', 'Este CNPJ já possui cadastro empresarial na NexColetas.');
      }
      throw new AuthServiceError(500, 'BUSINESS_SYNC_ERROR', 'Erro ao registrar conta empresarial B2B.');
    }

    if (businessRow?.id) {
      const { error: memberErr } = await adminClient.from('business_members').upsert(
        {
          business_id: businessRow.id,
          user_id: userId,
          member_role: 'OWNER',
          is_active: true,
        },
        { onConflict: 'business_id,user_id' }
      );
      if (memberErr && !isPostgrestMissingTableError(memberErr)) {
        throw new AuthServiceError(500, 'BUSINESS_MEMBER_SYNC_ERROR', 'Erro ao vincular representante à empresa.');
      }
    }
  } else if (payload.accountType === AppRole.NEXPARTNER) {
    const referralCode = payload.customSlug.toUpperCase().replace(/[^A-Z0-9-]/g, '');
    const { error: affErr } = await adminClient.from('affiliates').upsert(
      {
        user_id: userId,
        document_cpf_cnpj: onlyDigits(payload.documentCpfCnpj),
        referral_code: referralCode,
        custom_slug: payload.customSlug,
        status: 'ENVIADO',
        pix_key_type: payload.pixKeyType,
        pix_key: payload.pixKey,
      },
      { onConflict: 'user_id' }
    );
    if (affErr && !isPostgrestMissingTableError(affErr)) {
      if (affErr.code === '23505') {
        throw new AuthServiceError(409, 'DUPLICATE_AFFILIATE_SLUG_OR_DOC', 'O CPF/CNPJ ou slug de afiliado informado já está em uso.');
      }
      throw new AuthServiceError(500, 'AFFILIATE_SYNC_ERROR', 'Erro ao registrar perfil de afiliado NexPartners.');
    }
  }

  return 'synced';
}

export async function registerAccountWithProfile(
  rawBody: Record<string, unknown>,
  meta: RequestMeta
): Promise<{
  success: true;
  userId: string;
  email: string;
  fullName: string;
  accountType: RegisterAccountRequest['accountType'];
  requiresEmailConfirmation: boolean;
  sessionAvailable: boolean;
  redirectPath: string;
  databaseSyncStatus: AuthDatabaseSyncStatus;
  onboarding: OnboardingProfileSummary;
  message: string;
}> {
  // 1. Guarda explícita contra tentativa de escalonamento de privilégios no cadastro público
  const attemptedPrivilegedRole = detectPrivilegedRoleTampering(rawBody || {});
  if (attemptedPrivilegedRole) {
    await recordSecurityAuditEvent({
      action: 'RBAC_PRIVILEGE_ESCALATION_BLOCKED',
      entityType: 'auth_register',
      ipAddress: meta.ipAddress,
      userAgent: meta.userAgent,
      details: {
        attemptedRole: attemptedPrivilegedRole,
        attemptedEmail: typeof rawBody?.email === 'string' ? rawBody.email : null,
      },
    });

    throw new AuthServiceError(
      403,
      'FORBIDDEN_ROLE_ESCALATION',
      `Operação bloqueada por segurança: o perfil "${attemptedPrivilegedRole}" não pode ser solicitado no cadastro público.`
    );
  }

  // 2. Validação estrita Zod por perfil
  const parsed = RegisterAccountRequestSchema.safeParse(rawBody);
  if (!parsed.success) {
    throw new AuthServiceError(
      400,
      'VALIDATION_ERROR',
      'Revise os dados informados no formulário de cadastro.',
      parsed.error.issues.map((issue) => ({
        path: issue.path.join('.'),
        message: issue.message,
      }))
    );
  }

  const payload = parsed.data;
  const anonClient = getSupabaseAnonServerClient();
  const adminClient = getSupabaseAdminClient();
  const onboarding = buildOnboardingMetadata(payload);
  const requireEmailConfirmation = process.env.AUTH_REQUIRE_EMAIL_CONFIRMATION === 'true';

  const safeOrigin = meta.origin && /^https?:\/\//i.test(meta.origin) ? meta.origin : undefined;
  const emailRedirectTo = safeOrigin ? `${safeOrigin}/auth/callback` : undefined;

  let createdUserId = '';
  let requiresEmailConfirmation = false;
  let sessionAvailable = false;

  if (requireEmailConfirmation) {
    // Modo SMTP próprio configurado: dispara link de confirmação via Supabase Auth signUp
    const { data: signUpData, error: signUpError } = await anonClient.auth.signUp({
      email: payload.email,
      password: payload.password,
      options: {
        emailRedirectTo,
        data: {
          full_name: payload.fullName,
          phone: onlyDigits(payload.phone),
        },
      },
    });

    if (signUpError) {
      const mapped = translateSupabaseAuthError(signUpError.message);
      throw new AuthServiceError(mapped.status, mapped.code, mapped.ptMessage);
    }

    const createdUser = signUpData.user;
    if (!createdUser || (Array.isArray(createdUser.identities) && createdUser.identities.length === 0)) {
      throw new AuthServiceError(
        409,
        'EMAIL_ALREADY_REGISTERED',
        'Este endereço de e-mail já está cadastrado na NexColetas. Faça login ou recupere sua senha.'
      );
    }

    createdUserId = createdUser.id;
    requiresEmailConfirmation = !createdUser.email_confirmed_at && !signUpData.session;
    sessionAvailable = Boolean(signUpData.session);

    // Grava roles e onboarding exclusivamente em app_metadata (somente-servidor via service_role)
    const { error: adminUpdateError } = await adminClient.auth.admin.updateUserById(createdUserId, {
      app_metadata: {
        nex_roles: [payload.accountType],
        primary_role: payload.accountType,
        nex_onboarding: onboarding,
        terms_accepted_at: new Date().toISOString(),
      },
    });

    if (adminUpdateError) {
      await adminClient.auth.admin.deleteUser(createdUserId).catch(() => undefined);
      throw new AuthServiceError(
        500,
        'AUTH_METADATA_SYNC_FAILED',
        'Não foi possível finalizar a configuração de segurança da conta. Tente novamente.'
      );
    }
  } else {
    // Modo padrão compatível com projeto Supabase sem SMTP customizado:
    // cria o usuário diretamente no Supabase Auth de forma atômica com app_metadata protegido no servidor.
    const { data: adminCreateData, error: adminCreateError } =
      await adminClient.auth.admin.createUser({
        email: payload.email,
        password: payload.password,
        email_confirm: true,
        user_metadata: {
          full_name: payload.fullName,
          phone: onlyDigits(payload.phone),
        },
        app_metadata: {
          nex_roles: [payload.accountType],
          primary_role: payload.accountType,
          nex_onboarding: onboarding,
          terms_accepted_at: new Date().toISOString(),
        },
      });

    if (adminCreateError || !adminCreateData?.user) {
      const mapped = translateSupabaseAuthError(adminCreateError?.message || '');
      throw new AuthServiceError(mapped.status, mapped.code, mapped.ptMessage);
    }

    createdUserId = adminCreateData.user.id;
    requiresEmailConfirmation = false;
    sessionAvailable = true;
  }

  // 5. Sincroniza tabelas PostgreSQL quando migrations já estiverem aplicadas
  let databaseSyncStatus: AuthDatabaseSyncStatus = 'pending_migrations';
  try {
    databaseSyncStatus = await syncProfileTablesIfDeployed(createdUserId, payload);
  } catch (dbErr) {
    // Se houve erro real em banco já implantado (ex: CNPJ/CPF duplicado), reverte auth user e informa claramente
    await adminClient.auth.admin.deleteUser(createdUserId).catch(() => undefined);
    if (dbErr instanceof AuthServiceError) throw dbErr;
    throw new AuthServiceError(
      500,
      'DATABASE_SYNC_ERROR',
      'Erro ao persistir os dados do perfil no banco de dados.'
    );
  }

  const redirectPath = getDefaultRouteForRoles([payload.accountType]);

  // 6. Auditoria de segurança
  await recordSecurityAuditEvent({
    actorUserId: createdUserId,
    action: 'AUTH_REGISTER_SUCCESS',
    entityType: 'auth_user',
    entityId: createdUserId,
    ipAddress: meta.ipAddress,
    userAgent: meta.userAgent,
    details: {
      accountType: payload.accountType,
      databaseSyncStatus,
      requiresEmailConfirmation,
    },
  });

  return {
    success: true,
    userId: createdUserId,
    email: payload.email,
    fullName: payload.fullName,
    accountType: payload.accountType,
    requiresEmailConfirmation,
    sessionAvailable,
    redirectPath,
    databaseSyncStatus,
    onboarding,
    message: requiresEmailConfirmation
      ? 'Cadastro criado com sucesso! Enviamos um link de confirmação para o seu e-mail antes do primeiro acesso.'
      : 'Cadastro criado com sucesso! Você já pode acessar sua conta NexColetas.',
  };
}

export async function buildAuthenticatedUserSummary(
  authUser: AuthenticatedUserContext
): Promise<AuthenticatedUserSummary> {
  const adminClient = getSupabaseAdminClient();
  let fullName = authUser.fullName;
  let phone = authUser.phone;
  let cpf: string | null = null;
  let databaseSyncStatus: AuthDatabaseSyncStatus = authUser.databaseSyncStatus;

  // Tenta enriquecer com dados de public.profiles quando as migrations já estiverem aplicadas
  try {
    const { data: profileRow, error } = await adminClient
      .from('profiles')
      .select('full_name, phone, cpf')
      .eq('id', authUser.id)
      .maybeSingle();

    if (!error) {
      databaseSyncStatus = 'synced';
      if (profileRow) {
        fullName = profileRow.full_name || fullName;
        phone = profileRow.phone || phone;
        cpf = profileRow.cpf || null;
      }
    }
  } catch {
    // Mantém dados do Supabase Auth
  }

  const primaryRole = getPrimaryRole(authUser.roles);
  const permissions = getPermissionsForRoles(authUser.roles);
  const allowedPortals = getAllowedPortalsForRoles(authUser.roles);
  const defaultRoute = getDefaultRouteForRoles(authUser.roles);

  const serverOnboarding = authUser.appMetadata?.nex_onboarding as
    | OnboardingProfileSummary
    | undefined;

  const onboarding: OnboardingProfileSummary = serverOnboarding && serverOnboarding.statusLabel
    ? serverOnboarding
    : {
        accountType: primaryRole,
        statusLabel:
          primaryRole === AppRole.CUSTOMER
            ? 'Conta ativa (Cliente)'
            : `Perfil autenticado (${primaryRole})`,
        requiresVerification:
          primaryRole === AppRole.NEXDRIVER ||
          primaryRole === AppRole.BUSINESS ||
          primaryRole === AppRole.NEXPARTNER,
      };

  return {
    id: authUser.id,
    email: authUser.email,
    fullName,
    phone,
    cpf,
    emailConfirmed: authUser.emailConfirmed,
    createdAt: authUser.createdAt,
    lastSignInAt: authUser.lastSignInAt,
    roles: authUser.roles,
    primaryRole,
    permissions,
    allowedPortals,
    defaultRoute,
    onboarding,
    rolesSource: authUser.rolesSource,
    databaseSyncStatus,
  };
}

export async function recordUserSessionSync(
  authUser: AuthenticatedUserContext,
  meta: RequestMeta
): Promise<{ sessionRecordedInDb: boolean }> {
  let sessionRecordedInDb = false;
  try {
    const adminClient = getSupabaseAdminClient();
    const { error } = await adminClient.from('user_sessions').insert({
      user_id: authUser.id,
      ip_address: meta.ipAddress ? meta.ipAddress.slice(0, 64) : null,
      user_agent: meta.userAgent ? meta.userAgent.slice(0, 250) : null,
      last_seen_at: new Date().toISOString(),
    });
    if (!error) {
      sessionRecordedInDb = true;
    }
  } catch {
    sessionRecordedInDb = false;
  }

  await recordSecurityAuditEvent({
    actorUserId: authUser.id,
    action: 'AUTH_SESSION_SYNC',
    entityType: 'user_sessions',
    entityId: authUser.id,
    ipAddress: meta.ipAddress,
    userAgent: meta.userAgent,
    details: {
      roles: authUser.roles,
      rolesSource: authUser.rolesSource,
      sessionRecordedInDb,
    },
  });

  return { sessionRecordedInDb };
}

export async function requestPasswordRecoveryEmail(
  email: string,
  redirectTo: string | undefined,
  meta: RequestMeta
): Promise<{ success: true; message: string }> {
  const anonClient = getSupabaseAnonServerClient();
  const safeRedirect =
    redirectTo && /^https?:\/\//i.test(redirectTo)
      ? redirectTo
      : meta.origin && /^https?:\/\//i.test(meta.origin)
      ? `${meta.origin}/redefinir-senha`
      : undefined;

  const { error } = await anonClient.auth.resetPasswordForEmail(email, {
    redirectTo: safeRedirect,
  });

  if (error && error.message.toLowerCase().includes('rate limit')) {
    throw new AuthServiceError(
      429,
      'RECOVERY_RATE_LIMITED',
      'Muitas solicitações de recuperação em pouco tempo. Aguarde alguns minutos e tente novamente.'
    );
  }

  await recordSecurityAuditEvent({
    action: 'AUTH_PASSWORD_RECOVERY_REQUESTED',
    entityType: 'auth_recovery',
    ipAddress: meta.ipAddress,
    userAgent: meta.userAgent,
    details: {
      emailDomain: email.includes('@') ? email.split('@')[1] : null,
      dispatchAttempted: true,
    },
  });

  // Resposta anti-enumeração: nunca revela se o e-mail existe ou não na base
  return {
    success: true,
    message:
      'Se o e-mail informado estiver cadastrado na NexColetas, enviaremos um link seguro para redefinição de senha em instantes.',
  };
}

export async function assignRoleWithRbacGuard(
  actor: AuthenticatedUserContext,
  targetUserId: string,
  targetRole: AppRole,
  meta: RequestMeta
): Promise<{
  success: true;
  targetUserId: string;
  assignedRole: AppRole;
  databaseSyncStatus: AuthDatabaseSyncStatus;
}> {
  const allowed = canAssignRole(actor.roles, targetRole);
  const isSelfNonSuperAdmin =
    actor.id === targetUserId && !actor.roles.includes(AppRole.SUPERADMIN);

  if (!allowed || isSelfNonSuperAdmin) {
    await recordSecurityAuditEvent({
      actorUserId: actor.id,
      action: 'RBAC_PRIVILEGE_ESCALATION_BLOCKED',
      entityType: 'user_roles',
      entityId: targetUserId,
      ipAddress: meta.ipAddress,
      userAgent: meta.userAgent,
      details: {
        actorRoles: actor.roles,
        attemptedRole: targetRole,
        selfTarget: actor.id === targetUserId,
      },
    });

    throw new AuthServiceError(
      403,
      'FORBIDDEN_ROLE_ESCALATION',
      'Acesso negado: seu perfil não possui autorização para atribuir esta permissão.'
    );
  }

  const adminClient = getSupabaseAdminClient();
  const { data: targetUserRes, error: fetchError } =
    await adminClient.auth.admin.getUserById(targetUserId);

  if (fetchError || !targetUserRes?.user) {
    throw new AuthServiceError(404, 'USER_NOT_FOUND', 'Usuário alvo não encontrado.');
  }

  const currentAppMeta = (targetUserRes.user.app_metadata || {}) as Record<string, unknown>;
  const existingRoles = Array.isArray(currentAppMeta.nex_roles)
    ? (currentAppMeta.nex_roles as string[])
    : [];
  const nextRoles = Array.from(new Set([...existingRoles, targetRole]));

  const { error: updateAuthErr } = await adminClient.auth.admin.updateUserById(targetUserId, {
    app_metadata: {
      ...currentAppMeta,
      nex_roles: nextRoles,
      primary_role: getPrimaryRole(nextRoles as AppRole[]),
    },
  });

  if (updateAuthErr) {
    throw new AuthServiceError(
      500,
      'ROLE_UPDATE_FAILED',
      'Não foi possível atualizar os metadados de permissão do usuário.'
    );
  }

  let databaseSyncStatus: AuthDatabaseSyncStatus = 'pending_migrations';
  const { error: dbRoleErr } = await adminClient.from('user_roles').upsert(
    {
      user_id: targetUserId,
      role: targetRole,
      assigned_by: actor.id,
      is_active: true,
    },
    { onConflict: 'user_id,role' }
  );

  if (!dbRoleErr) {
    databaseSyncStatus = 'synced';
  } else if (!isPostgrestMissingTableError(dbRoleErr)) {
    throw new AuthServiceError(
      500,
      'DATABASE_ROLE_UPDATE_FAILED',
      'Erro ao persistir alteração de role em public.user_roles.'
    );
  }

  await recordSecurityAuditEvent({
    actorUserId: actor.id,
    action: 'RBAC_ROLE_ASSIGNED',
    entityType: 'user_roles',
    entityId: targetUserId,
    ipAddress: meta.ipAddress,
    userAgent: meta.userAgent,
    details: {
      assignedRole: targetRole,
      databaseSyncStatus,
    },
  });

  return {
    success: true,
    targetUserId,
    assignedRole: targetRole,
    databaseSyncStatus,
  };
}
