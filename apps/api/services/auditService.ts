/**
 * NEXCOLETAS 2.0 — SERVIÇO DE AUDITORIA DE SEGURANÇA E AUTENTICAÇÃO
 * Etapa C — Login, Cadastro, Sessões e RBAC
 *
 * Grava eventos críticos na estrutura oficial de public.admin_audit_logs (Migration 0006):
 *   actor_user_id, actor_role, action_key, target_table, target_record_id,
 *   previous_value_json, new_value_json, ip_address
 * Nunca expõe senhas, tokens JWT ou chaves de serviço.
 */

import { AppRole } from '../../../shared/types/index.ts';
import { getSupabaseAdminClient } from '../lib/supabaseAdmin.ts';
import { redactSensitiveText } from '../middleware/errorHandler.ts';

export type SecurityAuditAction =
  | 'AUTH_REGISTER_SUCCESS'
  | 'AUTH_SESSION_SYNC'
  | 'AUTH_LOGOUT'
  | 'AUTH_PASSWORD_RECOVERY_REQUESTED'
  | 'AUTH_PASSWORD_UPDATED'
  | 'RBAC_PRIVILEGE_ESCALATION_BLOCKED'
  | 'RBAC_UNAUTHORIZED_PORTAL_ACCESS'
  | 'RBAC_ROLE_ASSIGNED';

export interface SecurityAuditInput {
  actorUserId?: string | null;
  actorRole?: AppRole | null;
  action: SecurityAuditAction;
  entityType: string;
  entityId?: string | null;
  ipAddress?: string | null;
  userAgent?: string | null;
  details?: Record<string, unknown>;
}

export function isPostgrestMissingTableError(error: { code?: string; message?: string } | null | undefined): boolean {
  if (!error) return false;
  const code = String(error.code || '');
  const message = String(error.message || '').toLowerCase();
  return (
    code === 'PGRST205' ||
    code === '42P01' ||
    message.includes('does not exist') ||
    message.includes('could not find the table')
  );
}

function sanitizeAuditDetails(
  details?: Record<string, unknown>,
  userAgent?: string | null
): Record<string, unknown> {
  const blockedKeys = new Set([
    'password',
    'confirmPassword',
    'token',
    'accessToken',
    'refreshToken',
    'authorization',
    'serviceRoleKey',
  ]);

  const clean: Record<string, unknown> = {};
  if (details) {
    for (const [key, value] of Object.entries(details)) {
      if (blockedKeys.has(key)) continue;
      if (typeof value === 'string') {
        clean[key] = redactSensitiveText(value).slice(0, 500);
      } else if (
        typeof value === 'number' ||
        typeof value === 'boolean' ||
        value === null ||
        Array.isArray(value)
      ) {
        clean[key] = value;
      }
    }
  }

  if (userAgent) {
    clean.userAgent = redactSensitiveText(userAgent).slice(0, 250);
  }
  return clean;
}

export async function recordSecurityAuditEvent(
  input: SecurityAuditInput
): Promise<{ persistedToDatabase: boolean }> {
  const safePayload = sanitizeAuditDetails(input.details, input.userAgent);

  try {
    const adminClient = getSupabaseAdminClient();
    const { error } = await adminClient.from('admin_audit_logs').insert({
      actor_user_id: input.actorUserId || null,
      actor_role: input.actorRole || null,
      action_key: input.action,
      target_table: input.entityType,
      target_record_id: input.entityId || null,
      new_value_json: safePayload,
      ip_address: input.ipAddress ? input.ipAddress.slice(0, 64) : null,
    });

    if (!error) {
      return { persistedToDatabase: true };
    }

    if (!isPostgrestMissingTableError(error)) {
      console.warn(
        `[NexColetas Audit] Falha ao gravar admin_audit_logs (${input.action}):`,
        redactSensitiveText(error.message || 'Erro desconhecido')
      );
    }
  } catch (err) {
    console.warn(
      `[NexColetas Audit] Exceção ao gravar auditoria (${input.action}):`,
      redactSensitiveText(err instanceof Error ? err.message : String(err))
    );
  }

  return { persistedToDatabase: false };
}
