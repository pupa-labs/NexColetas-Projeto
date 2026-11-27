/**
 * NEXCOLETAS 2.0 — PÁGINA DE ACESSO NEGADO (RBAC)
 * Etapa C — Exibida quando um usuário autenticado tenta acessar rota ou painel
 * fora do escopo das suas roles autorizadas no backend.
 */

import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShieldAlert, ArrowLeft, LogOut, Home } from 'lucide-react';
import { AppRole } from '../../../../shared/types/index.ts';
import { useAuth } from '../../context/AuthContext.tsx';
import { ROLE_LABELS_PT } from '../../lib/authErrors.ts';
import { BrandLogo } from '../../components/ui/BrandLogo.tsx';

interface AccessDeniedPageProps {
  requestedPath?: string;
  requestedTitle?: string;
  requiredRoles?: AppRole[];
}

export const AccessDeniedPage: React.FC<AccessDeniedPageProps> = ({
  requestedPath,
  requestedTitle = 'Área Restrita',
  requiredRoles = [],
}) => {
  const { user, isAuthenticated, signOut } = useAuth();
  const navigate = useNavigate();

  const handleSignOut = async () => {
    await signOut();
    navigate('/entrar', { replace: true });
  };

  return (
    <div className="min-h-screen bg-[#F8FAF9] flex flex-col justify-center items-center px-4 py-10">
      <div className="max-w-xl w-full bg-white rounded-2xl border border-neutral-200 shadow-sm overflow-hidden">
        <div className="bg-[#0B2E1E] px-6 py-5 flex items-center justify-between">
          <BrandLogo variant="dark" size="sm" />
          <span className="text-xs font-mono text-[#84CC16] font-semibold">
            HTTP 403 · RBAC
          </span>
        </div>

        <div className="p-6 sm:p-8 space-y-6">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-xl bg-red-50 border border-red-200 flex items-center justify-center shrink-0">
              <ShieldAlert className="w-6 h-6 text-red-600" />
            </div>
            <div className="space-y-1.5">
              <h1 className="font-display text-xl sm:text-2xl font-bold text-[#0B2E1E]">
                Acesso negado a {requestedTitle}
              </h1>
              <p className="text-sm text-neutral-600 leading-relaxed">
                Sua conta está autenticada, porém seu perfil atual não possui permissão RBAC para
                acessar este ambiente da plataforma NexColetas.
              </p>
            </div>
          </div>

          <div className="bg-[#F8FAF9] border border-neutral-200 rounded-xl p-4 space-y-3 text-xs">
            {requestedPath && (
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-neutral-200">
                <span className="text-neutral-500 font-medium">Rota solicitada</span>
                <span className="font-mono font-semibold text-[#111827]">{requestedPath}</span>
              </div>
            )}

            {isAuthenticated && user && (
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-neutral-200">
                <span className="text-neutral-500 font-medium">Seu perfil ativo</span>
                <span className="font-semibold text-[#166534]">
                  {user.roles.map((r) => ROLE_LABELS_PT[r] || r).join(', ')}
                </span>
              </div>
            )}

            {requiredRoles.length > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-neutral-500 font-medium">Perfis autorizados nesta rota</span>
                <span className="font-semibold text-[#0B2E1E] text-right">
                  {requiredRoles.map((r) => ROLE_LABELS_PT[r] || r).join(', ')}
                </span>
              </div>
            )}
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-1">
            {isAuthenticated && user ? (
              <Link
                to={user.defaultRoute}
                className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-bold text-[#0B2E1E] bg-[#22C55E] hover:bg-[#84CC16] rounded-xl transition-colors"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Ir para meu painel autorizado</span>
              </Link>
            ) : (
              <Link
                to="/entrar"
                className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-bold text-[#0B2E1E] bg-[#22C55E] hover:bg-[#84CC16] rounded-xl transition-colors"
              >
                <span>Fazer login</span>
              </Link>
            )}

            <Link
              to="/"
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-[#0B2E1E] bg-[#F1FDF4] border border-[#166534]/20 hover:bg-[#22C55E]/20 rounded-xl transition-colors"
            >
              <Home className="w-4 h-4 text-[#166534]" />
              <span>Site inicial</span>
            </Link>

            {isAuthenticated && (
              <button
                type="button"
                onClick={handleSignOut}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-red-700 bg-red-50 border border-red-200 hover:bg-red-100 rounded-xl transition-colors cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                <span>Sair</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
