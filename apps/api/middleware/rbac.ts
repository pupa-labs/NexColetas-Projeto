/**
 * NEXCOLETAS 2.0 — MIDDLEWARE DE AUTORIZAÇÃO RBAC
 * Fase 01 — Fundação
 */

import { NextFunction, Response } from 'express';
import { hasAnyRole, hasPermissionForRoles } from '../../../shared/schemas/index.ts';
import { AppRole, PermissionKey } from '../../../shared/types/index.ts';
import { AuthenticatedRequest } from './auth.ts';

/**
 * Exige que o usuário autenticado possua ao menos um dos perfis (roles) listados.
 */
export function requireRoles(allowedRoles: AppRole[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    if (!req.authUser) {
      res.status(401).json({
        error: 'UNAUTHORIZED',
        message: 'Usuário não autenticado.',
      });
      return;
    }

    if (!hasAnyRole(req.authUser.roles, allowedRoles)) {
      res.status(403).json({
        error: 'FORBIDDEN_ROLE',
        message: 'Acesso negado: seu perfil não possui autorização para acessar este recurso.',
        requiredRoles: allowedRoles,
        currentRoles: req.authUser.roles,
      });
      return;
    }

    next();
  };
}

/**
 * Exige que o usuário autenticado possua uma permissão específica da matriz RBAC.
 */
export function requirePermission(permission: PermissionKey) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    if (!req.authUser) {
      res.status(401).json({
        error: 'UNAUTHORIZED',
        message: 'Usuário não autenticado.',
      });
      return;
    }

    if (!hasPermissionForRoles(req.authUser.roles, permission)) {
      res.status(403).json({
        error: 'FORBIDDEN_PERMISSION',
        message: `Acesso negado: permissão "${permission}" exigida para esta operação.`,
        requiredPermission: permission,
        currentRoles: req.authUser.roles,
      });
      return;
    }

    next();
  };
}
