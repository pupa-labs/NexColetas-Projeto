/**
 * NEXCOLETAS 2.0 — ROTAS DA API REST (FASE 01 — FUNDAÇÃO + ETAPA C — AUTH & RBAC)
 */

import { Request, Router } from 'express';
import {
  NEXCOLETAS_BRAND,
  OPERATIONAL_BASE_MANHUACU,
  RBAC_PERMISSIONS_MATRIX,
  REQUIRED_STORAGE_BUCKETS,
} from '../../../shared/constants/index.ts';
import {
  calculateCashCollectionSettlementCents,
  canAssignRole,
  CoverageCheckRequestSchema,
  evaluateRegionalCoverage,
  hasAnyRole,
  hasPermissionForRoles,
  PasswordRecoveryRequestSchema,
  PORTAL_ACCESS_POLICIES,
  RbacCheckRequestSchema,
  RoleAssignmentRequestSchema,
} from '../../../shared/schemas/index.ts';
import { AppRole, PermissionKey, PortalKey } from '../../../shared/types/index.ts';
import { AuthenticatedRequest, requireAuth } from '../middleware/auth.ts';
import { requirePermission } from '../middleware/rbac.ts';
import { validateBody } from '../middleware/validate.ts';
import { recordSecurityAuditEvent } from '../services/auditService.ts';
import {
  assignRoleWithRbacGuard,
  AuthServiceError,
  buildAuthenticatedUserSummary,
  recordUserSessionSync,
  registerAccountWithProfile,
  RequestMeta,
  requestPasswordRecoveryEmail,
} from '../services/authService.ts';
import {
  ensureRequiredStorageBuckets,
  executeRealSupabaseHealthCheck,
} from '../services/healthService.ts';
import {
  getMigrationsAndSchemaStatus,
  getOfficialDocumentationFiles,
} from '../services/migrationInspectorService.ts';

export const apiRouter = Router();

function extractRequestMeta(req: Request): RequestMeta {
  const forwarded = req.headers['x-forwarded-for'];
  const ip =
    typeof forwarded === 'string'
      ? forwarded.split(',')[0].trim()
      : req.socket?.remoteAddress || null;
  const userAgent =
    typeof req.headers['user-agent'] === 'string' ? req.headers['user-agent'] : null;
  const originHeader =
    typeof req.headers.origin === 'string'
      ? req.headers.origin
      : typeof req.headers.host === 'string'
      ? `${req.protocol || 'http'}://${req.headers.host}`
      : null;

  return {
    ipAddress: ip,
    userAgent,
    origin: originHeader,
  };
}

/**
 * 1. GET /api/health
 * Valida variáveis de ambiente e executa consultas reais ao Supabase PostgREST, Auth e Storage.
 */
apiRouter.get('/health', async (_req, res, next) => {
  try {
    const report = await executeRealSupabaseHealthCheck();
    const httpCode = report.status === 'error' ? 503 : 200;
    res.status(httpCode).json(report);
  } catch (err) {
    next(err);
  }
});

/**
 * 2. POST /api/storage/ensure-buckets
 * Garante e verifica os 6 buckets privados obrigatórios no Supabase Storage.
 */
apiRouter.post('/storage/ensure-buckets', async (_req, res, next) => {
  try {
    const result = await ensureRequiredStorageBuckets();
    const health = await executeRealSupabaseHealthCheck();
    res.json({
      success: result.errors.length === 0,
      createdOrVerified: result.createdOrVerified,
      errors: result.errors,
      buckets: health.supabase.buckets,
      specifications: REQUIRED_STORAGE_BUCKETS,
    });
  } catch (err) {
    next(err);
  }
});

/**
 * 3. GET /api/system/migrations
 * Retorna as migrations SQL versionadas, seed inicial e status real das 76 tabelas no Supabase.
 */
apiRouter.get('/system/migrations', async (_req, res, next) => {
  try {
    const data = await getMigrationsAndSchemaStatus();
    res.json(data);
  } catch (err) {
    next(err);
  }
});

/**
 * 4. GET /api/system/docs
 * Retorna a documentação técnica oficial da Fase 01 (ARCHITECTURE, DATABASE, SECURITY, API, DEPLOYMENT, TESTING).
 */
apiRouter.get('/system/docs', (_req, res) => {
  const docs = getOfficialDocumentationFiles();
  res.json({ docs });
});

/**
 * 5. GET /api/rbac/matrix
 * Retorna a matriz oficial RBAC, base operacional de Manhuaçu e regras financeiras em centavos.
 */
apiRouter.get('/rbac/matrix', (_req, res) => {
  res.json({
    brand: NEXCOLETAS_BRAND,
    operationalBase: OPERATIONAL_BASE_MANHUACU,
    roles: Object.values(AppRole),
    permissionsMatrix: RBAC_PERMISSIONS_MATRIX,
    portalPolicies: PORTAL_ACCESS_POLICIES,
    financialSampleRule: calculateCashCollectionSettlementCents(10000, 1000),
  });
});

/**
 * 6. POST /api/rbac/evaluate
 * Valida regras RBAC no backend com Zod (impede escalonamento de privilégios).
 */
apiRouter.post('/rbac/evaluate', validateBody(RbacCheckRequestSchema), (req, res) => {
  const { roles, permission } = req.body as { roles: AppRole[]; permission: PermissionKey };
  const allowed = hasPermissionForRoles(roles, permission);
  const canSelfAssignAdmin = canAssignRole(roles, AppRole.ADMIN);
  const canSelfAssignSuperAdmin = canAssignRole(roles, AppRole.SUPERADMIN);

  res.json({
    roles,
    permission,
    allowed,
    privilegeEscalationGuard: {
      canAssignAdminRole: canSelfAssignAdmin,
      canAssignSuperAdminRole: canSelfAssignSuperAdmin,
    },
  });
});

/**
 * 7. POST /api/coverage/evaluate
 * Valida cobertura geográfica real a partir da Base Operacional de Manhuaçu/MG (raio <= 100 km + município habilitado).
 */
apiRouter.post('/coverage/evaluate', validateBody(CoverageCheckRequestSchema), (req, res) => {
  const evaluation = evaluateRegionalCoverage(req.body);
  res.json(evaluation);
});

/**
 * ============================================================================
 * ETAPA C — AUTENTICAÇÃO, CADASTRO POR PERFIL, SESSÃO E RBAC DE PORTAIS
 * ============================================================================
 */

/**
 * 8. POST /api/auth/register
 * Cadastro real no Supabase Auth para os 4 perfis públicos (CUSTOMER, NEXDRIVER, BUSINESS, NEXPARTNER)
 * com bloqueio estrito contra auto-atribuição de perfis privilegiados.
 */
apiRouter.post('/auth/register', async (req, res, next) => {
  try {
    const result = await registerAccountWithProfile(
      (req.body || {}) as Record<string, unknown>,
      extractRequestMeta(req)
    );
    res.status(201).json(result);
  } catch (err) {
    if (err instanceof AuthServiceError) {
      res.status(err.statusCode).json({
        error: err.code,
        message: err.message,
        ...(err.issues ? { issues: err.issues } : {}),
      });
      return;
    }
    next(err);
  }
});

/**
 * 9. GET /api/auth/me
 * Rota protegida por Supabase Auth (requireAuth).
 * Retorna identidade real validada no backend, roles, permissões e portais autorizados.
 */
apiRouter.get('/auth/me', requireAuth, async (req: AuthenticatedRequest, res, next) => {
  try {
    if (!req.authUser) {
      res.status(401).json({ error: 'UNAUTHORIZED', message: 'Sessão não autenticada.' });
      return;
    }
    const summary = await buildAuthenticatedUserSummary(req.authUser);
    res.json({
      authenticated: true,
      user: summary,
    });
  } catch (err) {
    next(err);
  }
});

/**
 * 10. POST /api/auth/session-sync
 * Registra atividade da sessão autenticada e auditoria no backend.
 */
apiRouter.post('/auth/session-sync', requireAuth, async (req: AuthenticatedRequest, res, next) => {
  try {
    if (!req.authUser) {
      res.status(401).json({ error: 'UNAUTHORIZED', message: 'Sessão não autenticada.' });
      return;
    }
    const syncResult = await recordUserSessionSync(req.authUser, extractRequestMeta(req));
    const summary = await buildAuthenticatedUserSummary(req.authUser);
    res.json({
      synced: true,
      sessionRecordedInDb: syncResult.sessionRecordedInDb,
      user: summary,
    });
  } catch (err) {
    next(err);
  }
});

/**
 * 11. POST /api/auth/logout
 * Registra evento de logout seguro na trilha de auditoria.
 */
apiRouter.post('/auth/logout', requireAuth, async (req: AuthenticatedRequest, res, next) => {
  try {
    if (req.authUser) {
      const meta = extractRequestMeta(req);
      await recordSecurityAuditEvent({
        actorUserId: req.authUser.id,
        action: 'AUTH_LOGOUT',
        entityType: 'user_sessions',
        entityId: req.authUser.id,
        ipAddress: meta.ipAddress,
        userAgent: meta.userAgent,
        details: { roles: req.authUser.roles },
      });
    }
    res.json({
      success: true,
      message: 'Sessão encerrada com segurança.',
    });
  } catch (err) {
    next(err);
  }
});

/**
 * 12. POST /api/auth/password-recovery
 * Solicita e-mail oficial de redefinição de senha via Supabase Auth (com resposta anti-enumeração).
 */
apiRouter.post(
  '/auth/password-recovery',
  validateBody(PasswordRecoveryRequestSchema),
  async (req, res, next) => {
    try {
      const { email, redirectTo } = req.body as { email: string; redirectTo?: string };
      const result = await requestPasswordRecoveryEmail(
        email,
        redirectTo,
        extractRequestMeta(req)
      );
      res.json(result);
    } catch (err) {
      if (err instanceof AuthServiceError) {
        res.status(err.statusCode).json({
          error: err.code,
          message: err.message,
        });
        return;
      }
      next(err);
    }
  }
);

/**
 * 13. POST /api/auth/audit-password-reset
 * Registra na auditoria que o usuário concluiu a redefinição da senha.
 */
apiRouter.post(
  '/auth/audit-password-reset',
  requireAuth,
  async (req: AuthenticatedRequest, res, next) => {
    try {
      if (req.authUser) {
        const meta = extractRequestMeta(req);
        await recordSecurityAuditEvent({
          actorUserId: req.authUser.id,
          action: 'AUTH_PASSWORD_UPDATED',
          entityType: 'auth_user',
          entityId: req.authUser.id,
          ipAddress: meta.ipAddress,
          userAgent: meta.userAgent,
        });
      }
      res.json({ success: true });
    } catch (err) {
      next(err);
    }
  }
);

/**
 * 14. POST /api/auth/roles/assign
 * Atribuição controlada de roles com bloqueio estrito contra escalonamento de privilégios.
 */
apiRouter.post(
  '/auth/roles/assign',
  requireAuth,
  validateBody(RoleAssignmentRequestSchema),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      if (!req.authUser) {
        res.status(401).json({ error: 'UNAUTHORIZED', message: 'Sessão não autenticada.' });
        return;
      }
      const { targetUserId, role } = req.body as { targetUserId: string; role: AppRole };
      const result = await assignRoleWithRbacGuard(
        req.authUser,
        targetUserId,
        role,
        extractRequestMeta(req)
      );
      res.json(result);
    } catch (err) {
      if (err instanceof AuthServiceError) {
        res.status(err.statusCode).json({
          error: err.code,
          message: err.message,
        });
        return;
      }
      next(err);
    }
  }
);

/**
 * 15. GET /api/portals/:portalKey
 * Verificação autoritativa server-side de acesso a cada portal protegido:
 * /app/cliente, /app/operador, /app/empresa, /app/afiliado, /app/suporte, /admin.
 */
apiRouter.get(
  '/portals/:portalKey',
  requireAuth,
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const portalKey = req.params.portalKey as PortalKey;
      const policy = PORTAL_ACCESS_POLICIES[portalKey];

      if (!policy) {
        res.status(404).json({
          error: 'PORTAL_NOT_FOUND',
          message: 'Portal operacional desconhecido.',
        });
        return;
      }

      if (!req.authUser) {
        res.status(401).json({
          error: 'UNAUTHORIZED',
          message: 'Autenticação obrigatória.',
        });
        return;
      }

      if (!hasAnyRole(req.authUser.roles, policy.allowedRoles)) {
        const meta = extractRequestMeta(req);
        await recordSecurityAuditEvent({
          actorUserId: req.authUser.id,
          action: 'RBAC_UNAUTHORIZED_PORTAL_ACCESS',
          entityType: 'portal',
          entityId: portalKey,
          ipAddress: meta.ipAddress,
          userAgent: meta.userAgent,
          details: {
            requestedPortal: portalKey,
            requiredRoles: policy.allowedRoles,
            currentRoles: req.authUser.roles,
          },
        });

        res.status(403).json({
          error: 'FORBIDDEN_PORTAL_ACCESS',
          message: `Acesso negado ao ${policy.title}. Seu perfil atual não possui autorização para este ambiente.`,
          portal: policy,
          currentRoles: req.authUser.roles,
        });
        return;
      }

      const summary = await buildAuthenticatedUserSummary(req.authUser);
      res.json({
        authorized: true,
        portal: policy,
        user: summary,
        verifiedAt: new Date().toISOString(),
      });
    } catch (err) {
      next(err);
    }
  }
);

/**
 * 16. GET /api/admin/audit-check
 * Rota protegida por Supabase Auth + RBAC (requirePermission('admin:audit_read')).
 */
apiRouter.get(
  '/admin/audit-check',
  requireAuth,
  requirePermission('admin:audit_read'),
  (req: AuthenticatedRequest, res) => {
    res.json({
      authorized: true,
      message: 'Acesso administrativo de auditoria validado com sucesso pelo RBAC backend.',
      actorId: req.authUser?.id,
      actorRoles: req.authUser?.roles,
    });
  }
);
