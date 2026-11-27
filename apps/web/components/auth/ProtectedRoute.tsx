/**
 * NEXCOLETAS 2.0 — GUARDA DE ROTAS PROTEGIDAS POR AUTENTICAÇÃO E RBAC
 * Etapa C — Bloqueia acesso não autenticado ou sem role autorizada,
 * mesmo quando a URL é digitada diretamente no navegador.
 */

import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { Loader2, ShieldCheck } from 'lucide-react';
import { AppRole, PortalKey } from '../../../../shared/types/index.ts';
import { PORTAL_ACCESS_POLICIES } from '../../../../shared/schemas/index.ts';
import { useAuth } from '../../context/AuthContext.tsx';
import { AccessDeniedPage } from '../../pages/auth/AccessDeniedPage.tsx';

interface ProtectedRouteProps {
  portalKey?: PortalKey;
  allowedRoles: AppRole[];
  portalTitle?: string;
  children: React.ReactNode;
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({
  portalKey,
  allowedRoles,
  portalTitle,
  children,
}) => {
  const { isLoading, isAuthenticated, user, hasAnyRole, sessionExpiredNotice } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#F8FAF9] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white rounded-2xl border border-neutral-200 p-8 text-center space-y-4 shadow-sm">
          <div className="w-12 h-12 mx-auto rounded-xl bg-[#F1FDF4] border border-[#166534]/20 flex items-center justify-center">
            <Loader2 className="w-6 h-6 text-[#166534] animate-spin" />
          </div>
          <div className="space-y-1">
            <h1 className="font-display text-lg font-bold text-[#0B2E1E]">
              Validando sessão e permissões
            </h1>
            <p className="text-sm text-neutral-600">
              Verificando credenciais no Supabase Auth e políticas RBAC no servidor...
            </p>
          </div>
          <div className="inline-flex items-center gap-1.5 text-xs font-medium text-[#166534]">
            <ShieldCheck className="w-4 h-4" />
            <span>Proteção RBAC NexColetas ativa</span>
          </div>
        </div>
      </div>
    );
  }

  if (!isAuthenticated || !user) {
    return (
      <Navigate
        to="/entrar"
        replace
        state={{
          from: `${location.pathname}${location.search}`,
          reason: sessionExpiredNotice ? 'expired' : 'auth_required',
        }}
      />
    );
  }

  if (!hasAnyRole(allowedRoles)) {
    const resolvedTitle =
      portalTitle ||
      (portalKey ? PORTAL_ACCESS_POLICIES[portalKey].title : 'Área Protegida');

    return (
      <AccessDeniedPage
        requestedPath={location.pathname}
        requestedTitle={resolvedTitle}
        requiredRoles={allowedRoles}
      />
    );
  }

  return <>{children}</>;
};
