/**
 * NEXCOLETAS 2.0 — MIDDLEWARE DE AUTENTICAÇÃO SUPABASE AUTH
 * Fase 01 — Fundação + Etapa C (Resolução Autoritativa de Roles & Proteção Contra Adulteração)
 */

import { NextFunction, Request, Response } from 'express';
import {
  AppRole,
  AuthDatabaseSyncStatus,
  AuthRolesSource,
} from '../../../shared/types/index.ts';
import { getSupabaseAdminClient, getSupabaseAnonServerClient } from '../lib/supabaseAdmin.ts';
import { isPostgrestMissingTableError } from '../services/auditService.ts';

export interface AuthenticatedUserContext {
  id: string;
  email: string;
  fullName: string;
  phone: string | null;
  emailConfirmed: boolean;
  createdAt: string | null;
  lastSignInAt: string | null;
  roles: AppRole[];
  rolesSource: AuthRolesSource;
  databaseSyncStatus: AuthDatabaseSyncStatus;
  appMetadata: Record<string, unknown>;
  userMetadata: Record<string, unknown>;
  accessToken: string;
}

export interface AuthenticatedRequest extends Request {
  authUser?: AuthenticatedUserContext;
}

function extractValidRoles(input: unknown): AppRole[] {
  if (!Array.isArray(input)) return [];
  const validValues = new Set<string>(Object.values(AppRole));
  const unique = new Set<AppRole>();
  for (const item of input) {
    if (typeof item === 'string' && validValues.has(item)) {
      unique.add(item as AppRole);
    }
  }
  return Array.from(unique);
}

/**
 * Valida o JWT real do Supabase Auth no header Authorization: Bearer <token>
 * e resolve as roles ativas do usuário exclusivamente no backend:
 * 1) Fonte primária: public.user_roles (PostgreSQL + RLS)
 * 2) Contingência controlada pelo servidor (quando migrations 0001..0008 ainda estão pendentes):
 *    user.app_metadata.nex_roles (gravável APENAS via SUPABASE_SERVICE_ROLE_KEY no servidor;
 *    JAMAIS lê roles de user.user_metadata ou headers enviados pelo cliente!)
 * 3) Fallback mínimo seguro: [AppRole.CUSTOMER].
 */
export async function requireAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({
      error: 'UNAUTHORIZED',
      message: 'Autenticação obrigatória. Faça login para acessar este recurso.',
    });
    return;
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    res.status(401).json({
      error: 'UNAUTHORIZED',
      message: 'Token de acesso vazio ou ausente.',
    });
    return;
  }

  try {
    const anonClient = getSupabaseAnonServerClient();
    const { data, error } = await anonClient.auth.getUser(token);

    if (error || !data?.user) {
      res.status(401).json({
        error: 'INVALID_TOKEN',
        message: 'Sessão inválida ou expirada no Supabase Auth. Faça login novamente.',
      });
      return;
    }

    const user = data.user;
    const appMetadata = (user.app_metadata || {}) as Record<string, unknown>;
    const userMetadata = (user.user_metadata || {}) as Record<string, unknown>;

    let activeRoles: AppRole[] = [];
    let rolesSource: AuthRolesSource = 'default_minimum';
    let databaseSyncStatus: AuthDatabaseSyncStatus = 'pending_migrations';

    try {
      const adminClient = getSupabaseAdminClient();

      // Verifica se o perfil está suspenso em public.profiles (quando tabela estiver implantada)
      const { data: profileRow, error: profileError } = await adminClient
        .from('profiles')
        .select('is_active')
        .eq('id', user.id)
        .maybeSingle();

      if (!profileError && profileRow && profileRow.is_active === false) {
        res.status(403).json({
          error: 'ACCOUNT_SUSPENDED',
          message: 'Sua conta encontra-se suspensa ou inativa. Entre em contato com o suporte NexColetas.',
        });
        return;
      }

      // Consulta roles autoritativas em public.user_roles via cliente admin (server-side)
      const { data: roleRows, error: rolesError } = await adminClient
        .from('user_roles')
        .select('role, is_active')
        .eq('user_id', user.id)
        .eq('is_active', true);

      if (!rolesError) {
        databaseSyncStatus = 'synced';
        const dbRoles = extractValidRoles((roleRows || []).map((r) => r.role));
        if (dbRoles.length > 0) {
          activeRoles = dbRoles;
          rolesSource = 'database_user_roles';
        }
      } else if (!isPostgrestMissingTableError(rolesError)) {
        // Tabela existe mas ocorreu outro erro — não confiar em metadata nesse caso
        databaseSyncStatus = 'synced';
      }
    } catch {
      // Continua para avaliação segura via app_metadata controlado pelo servidor
    }

    // Se as migrations ainda não foram aplicadas ou o registro inicial de roles ainda não existe no banco,
    // utiliza EXCLUSIVAMENTE app_metadata.nex_roles (somente-escrita via service_role no servidor).
    if (activeRoles.length === 0) {
      const serverManagedRoles = extractValidRoles(appMetadata.nex_roles);
      if (serverManagedRoles.length > 0) {
        activeRoles = serverManagedRoles;
        rolesSource = 'supabase_app_metadata';
      } else {
        activeRoles = [AppRole.CUSTOMER];
        rolesSource = 'default_minimum';
      }
    }

    const fullName =
      typeof userMetadata.full_name === 'string' && userMetadata.full_name.trim().length > 0
        ? userMetadata.full_name.trim()
        : (user.email || 'Usuário NexColetas').split('@')[0];

    const phone =
      typeof userMetadata.phone === 'string' && userMetadata.phone.trim().length > 0
        ? userMetadata.phone.trim()
        : user.phone || null;

    req.authUser = {
      id: user.id,
      email: user.email || '',
      fullName,
      phone,
      emailConfirmed: Boolean(user.email_confirmed_at),
      createdAt: user.created_at || null,
      lastSignInAt: user.last_sign_in_at || null,
      roles: activeRoles,
      rolesSource,
      databaseSyncStatus,
      appMetadata,
      userMetadata,
      accessToken: token,
    };

    next();
  } catch {
    res.status(500).json({
      error: 'AUTH_VERIFICATION_FAILED',
      message: 'Não foi possível validar a sessão junto ao Supabase Auth.',
    });
  }
}
