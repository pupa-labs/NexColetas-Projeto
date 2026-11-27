/**
 * NEXCOLETAS 2.0 — PORTAL AUTENTICADO PROTEGIDO POR RBAC (ETAPA C)
 * Cobre as 6 áreas protegidas oficiais:
 *   /app/cliente | /app/operador | /app/empresa | /app/afiliado | /app/suporte | /admin
 *
 * Exibe exclusivamente dados reais de autenticação/RBAC validados no backend
 * (GET /api/portals/:portalKey), controles reais de sessão (renovar / sair)
 * e escopo honesto da Etapa C (sem dados financeiros fictícios).
 */

import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  CheckCircle2,
  Clock,
  Database,
  Globe,
  KeyRound,
  LogOut,
  Menu,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
  X,
} from 'lucide-react';
import { PORTAL_ACCESS_POLICIES } from '../../../../shared/schemas/index.ts';
import { PortalKey } from '../../../../shared/types/index.ts';
import { WORKSPACE_NAVIGATION_MAP } from '../../design-system/tokens.ts';
import { useAuth } from '../../context/AuthContext.tsx';
import { ROLE_LABELS_PT } from '../../lib/authErrors.ts';
import { BrandLogo } from '../../components/ui/BrandLogo.tsx';

interface ProtectedPortalPageProps {
  portalKey: PortalKey;
}

interface BackendPortalVerification {
  status: 'loading' | 'verified' | 'error';
  verifiedAt?: string;
  errorMessage?: string;
}

export const ProtectedPortalPage: React.FC<ProtectedPortalPageProps> = ({ portalKey }) => {
  const { user, session, signOut, refreshSession } = useAuth();
  const navigate = useNavigate();

  const portalPolicy = PORTAL_ACCESS_POLICIES[portalKey];
  const workspaceSpec = WORKSPACE_NAVIGATION_MAP[portalKey];

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [selectedModuleId, setSelectedModuleId] = useState<string>(
    workspaceSpec.items[0]?.id || 'inicio'
  );
  const [verification, setVerification] = useState<BackendPortalVerification>({
    status: 'loading',
  });
  const [refreshingToken, setRefreshingToken] = useState(false);
  const [actionFeedback, setActionFeedback] = useState<string | null>(null);

  useEffect(() => {
    setSelectedModuleId(workspaceSpec.items[0]?.id || 'inicio');
  }, [portalKey, workspaceSpec.items]);

  // Confirma acesso diretamente no backend protegido (GET /api/portals/:portalKey)
  useEffect(() => {
    let active = true;
    const verifyPortalAccess = async () => {
      if (!session?.access_token) return;
      setVerification({ status: 'loading' });
      try {
        const res = await fetch(`/api/portals/${portalKey}`, {
          headers: {
            Authorization: `Bearer ${session.access_token}`,
          },
        });
        const data = await res.json().catch(() => ({}));
        if (!active) return;

        if (!res.ok) {
          setVerification({
            status: 'error',
            errorMessage:
              data.message || 'O backend bloqueou o acesso a este portal.',
          });
          return;
        }

        setVerification({
          status: 'verified',
          verifiedAt: data.verifiedAt,
        });
      } catch {
        if (active) {
          setVerification({
            status: 'error',
            errorMessage: 'Não foi possível confirmar autorização com o servidor.',
          });
        }
      }
    };

    verifyPortalAccess();
    return () => {
      active = false;
    };
  }, [portalKey, session?.access_token]);

  const handleRefreshSession = async () => {
    setRefreshingToken(true);
    setActionFeedback(null);
    try {
      const res = await refreshSession();
      setActionFeedback(res.message);
    } finally {
      setRefreshingToken(false);
    }
  };

  const handleLogout = async () => {
    await signOut();
    navigate('/entrar', { replace: true });
  };

  const activeModule =
    workspaceSpec.items.find((i) => i.id === selectedModuleId) || workspaceSpec.items[0];

  const tokenExpiresAt = session?.expires_at
    ? new Date(session.expires_at * 1000).toLocaleTimeString('pt-BR', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      })
    : 'Ativa';

  return (
    <div className="min-h-screen flex bg-[#F8FAF9] text-[#111827]">
      {/* Sidebar Desktop */}
      <aside className="hidden lg:flex lg:flex-col w-68 bg-[#0B2E1E] text-white shrink-0 border-r border-[#166534]/40">
        <div className="px-5 py-4 border-b border-white/10">
          <Link to="/" aria-label="NexColetas — Ir para o site público">
            <BrandLogo variant="dark" size="sm" />
          </Link>
        </div>

        <div className="px-4 py-3.5 border-b border-white/10 bg-black/15 space-y-1">
          <div className="text-[11px] font-semibold text-[#84CC16]">Sessão Autenticada</div>
          <div className="text-xs font-bold text-white truncate">{user?.fullName}</div>
          <div className="text-[11px] text-white/75 truncate">{user?.email}</div>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto" aria-label={portalPolicy.title}>
          <div className="px-2.5 pb-2 text-[11px] font-semibold text-white/60">
            {portalPolicy.title}
          </div>
          {workspaceSpec.items.map((item) => {
            const active = item.id === activeModule.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSelectedModuleId(item.id)}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#166534] text-white font-semibold'
                    : 'text-white/80 hover:bg-white/10 hover:text-white'
                }`}
              >
                <span className="truncate">{item.label}</span>
                <span className="font-mono text-[10px] text-white/60 ml-2 shrink-0">
                  {item.plannedStage.replace('ETAPA ', 'E-')}
                </span>
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-white/10 space-y-1.5 bg-black/20">
          <Link
            to="/"
            className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium text-white/85 hover:bg-white/10 transition-colors"
          >
            <Globe className="w-3.5 h-3.5 text-[#22C55E]" />
            <span>Site Institucional</span>
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold text-red-200 hover:bg-red-950/60 transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Encerrar Sessão</span>
          </button>
        </div>
      </aside>

      {/* Conteúdo Principal */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="bg-white border-b border-neutral-200 px-4 sm:px-6 py-3.5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Abrir menu do painel"
              className="lg:hidden p-2 rounded-lg text-[#0B2E1E] bg-[#F1FDF4] cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h1 className="font-display text-sm sm:text-base font-bold text-[#0B2E1E] truncate">
                {portalPolicy.title}
              </h1>
              <p className="text-[11px] text-neutral-500 truncate">
                Rota protegida: <span className="font-mono">{portalPolicy.path}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleRefreshSession}
              disabled={refreshingToken}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#0B2E1E] bg-[#F1FDF4] border border-[#166534]/20 hover:bg-[#22C55E]/20 rounded-lg transition-colors cursor-pointer disabled:opacity-60"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 text-[#166534] ${refreshingToken ? 'animate-spin' : ''}`}
              />
              <span className="hidden sm:inline">Renovar Sessão</span>
            </button>

            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#0B2E1E] hover:bg-[#166534] rounded-lg transition-colors cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5 text-[#22C55E]" />
              <span>Sair</span>
            </button>
          </div>
        </header>

        {/* Drawer Mobile */}
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 lg:hidden bg-black/50 flex">
            <div className="w-72 max-w-[85vw] bg-[#0B2E1E] text-white h-full flex flex-col p-4">
              <div className="flex items-center justify-between pb-4 border-b border-white/15">
                <BrandLogo variant="compact" size="sm" onDarkSurface />
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Fechar menu"
                  className="p-1.5 rounded-lg text-white/80 hover:bg-white/10 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="py-3 border-b border-white/15 text-xs space-y-0.5">
                <div className="font-bold text-white">{user?.fullName}</div>
                <div className="text-white/75 truncate">{user?.email}</div>
              </div>
              <div className="flex-1 py-3 space-y-1 overflow-y-auto">
                {workspaceSpec.items.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setSelectedModuleId(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`w-full text-left px-3 py-2 rounded-lg text-xs font-medium cursor-pointer ${
                      item.id === activeModule.id
                        ? 'bg-[#166534] text-white font-semibold'
                        : 'text-white/80 hover:bg-white/10'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
              <div className="pt-3 border-t border-white/15 space-y-2">
                <Link
                  to="/"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block w-full text-left px-3 py-2 rounded-lg text-xs font-semibold text-white bg-white/10"
                >
                  Site Institucional
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="w-full text-left px-3 py-2 rounded-lg text-xs font-semibold text-red-200 bg-red-950/60 cursor-pointer"
                >
                  Encerrar Sessão
                </button>
              </div>
            </div>
          </div>
        )}

        <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
          {/* Status de Validação RBAC em Tempo Real */}
          {verification.status === 'error' ? (
            <div
              role="alert"
              className="p-4 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800 flex items-start gap-2.5"
            >
              <ShieldAlert className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
              <span>{verification.errorMessage}</span>
            </div>
          ) : (
            <div className="p-4 rounded-xl bg-[#F1FDF4] border border-[#22C55E]/35 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="w-5 h-5 text-[#166534] shrink-0 mt-0.5" />
                <div className="text-xs space-y-0.5">
                  <div className="font-bold text-[#0B2E1E]">
                    Acesso autenticado e autorizado pelo servidor (RBAC + Supabase Auth)
                  </div>
                  <p className="text-neutral-700">
                    {portalPolicy.description}
                  </p>
                </div>
              </div>
              <span className="font-mono text-[11px] font-semibold text-[#166534] shrink-0">
                {verification.status === 'verified' ? 'API 200 OK' : 'Verificando...'}
              </span>
            </div>
          )}

          {actionFeedback && (
            <div
              role="status"
              className="p-3.5 rounded-xl bg-white border border-[#166534]/30 text-xs text-[#0B2E1E] font-medium"
            >
              {actionFeedback}
            </div>
          )}

          {/* Cards de Identidade Real, Status do Perfil e Sessão */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-white rounded-2xl border border-neutral-200 p-5 space-y-3">
              <div className="flex items-center gap-2 text-xs font-bold text-[#166534]">
                <UserCheck className="w-4 h-4" />
                <span>Identidade Autenticada</span>
              </div>
              <div className="space-y-1.5 text-xs">
                <div>
                  <span className="text-neutral-500 block">Nome</span>
                  <span className="font-semibold text-[#111827]">{user?.fullName}</span>
                </div>
                <div>
                  <span className="text-neutral-500 block">E-mail</span>
                  <span className="font-semibold text-[#111827] break-all">{user?.email}</span>
                </div>
                {user?.phone && (
                  <div>
                    <span className="text-neutral-500 block">Telefone</span>
                    <span className="font-semibold text-[#111827]">{user.phone}</span>
                  </div>
                )}
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-neutral-200 p-5 space-y-3">
              <div className="flex items-center gap-2 text-xs font-bold text-[#166534]">
                <ShieldCheck className="w-4 h-4" />
                <span>Permissões RBAC & Onboarding</span>
              </div>
              <div className="space-y-2 text-xs">
                <div>
                  <span className="text-neutral-500 block mb-1">Perfis ativos no backend</span>
                  <div className="flex flex-wrap gap-1.5">
                    {(user?.roles || []).map((r) => (
                      <span
                        key={r}
                        className="px-2 py-0.5 rounded-md bg-[#F1FDF4] text-[#0B2E1E] border border-[#166534]/25 font-mono text-[11px] font-semibold"
                      >
                        {ROLE_LABELS_PT[r] || r}
                      </span>
                    ))}
                  </div>
                </div>
                <div>
                  <span className="text-neutral-500 block">Status cadastral</span>
                  <span className="font-semibold text-[#0B2E1E]">
                    {user?.onboarding.statusLabel}
                  </span>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-neutral-200 p-5 space-y-3">
              <div className="flex items-center gap-2 text-xs font-bold text-[#166534]">
                <Clock className="w-4 h-4" />
                <span>Segurança da Sessão</span>
              </div>
              <div className="space-y-1.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-neutral-500">E-mail confirmado</span>
                  <span className="font-semibold text-[#166534]">
                    {user?.emailConfirmed ? 'Sim' : 'Pendente'}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-neutral-500">Expiração do JWT atual</span>
                  <span className="font-mono font-semibold text-[#111827]">{tokenExpiresAt}</span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-neutral-500">Fonte de roles</span>
                  <span className="font-mono text-[11px] font-semibold text-[#0B2E1E]">
                    {user?.rolesSource === 'database_user_roles'
                      ? 'PostgreSQL (user_roles)'
                      : 'Supabase app_metadata'}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Aviso transparente caso migrations SQL ainda estejam pendentes no Supabase */}
          {user?.databaseSyncStatus === 'pending_migrations' && (
            <div className="p-4 rounded-xl bg-amber-50 border border-amber-300 text-xs text-amber-950 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <Database className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                <div>
                  <strong className="font-bold">
                    Sincronização PostgreSQL aguardando execução das migrations (0001–0008):
                  </strong>{' '}
                  sua autenticação e controle RBAC já estão ativos no Supabase Auth com metadados
                  protegidos no servidor. Assim que as migrations SQL forem aplicadas no Supabase
                  SQL Editor, o banco sincronizará automaticamente as tabelas de perfis e auditoria.
                </div>
              </div>
              <Link
                to="/sistema/fundacao"
                className="px-3 py-1.5 rounded-lg bg-amber-900 text-white font-semibold whitespace-nowrap self-start sm:self-center"
              >
                Ver Migrations
              </Link>
            </div>
          )}

          {/* Escopo Honesto da Etapa C para o Módulo Selecionado */}
          <div className="bg-white rounded-2xl border border-neutral-200 p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-neutral-200">
              <div>
                <h2 className="font-display text-lg font-bold text-[#0B2E1E]">
                  {activeModule.label}
                </h2>
                <p className="text-xs text-neutral-600">
                  Módulo operacional planejado para {activeModule.plannedStage} · Acesso validado na
                  Etapa C
                </p>
              </div>
              <span className="font-mono text-xs px-2.5 py-1 rounded-md bg-neutral-100 text-neutral-700 font-semibold">
                {activeModule.plannedStage}
              </span>
            </div>

            <p className="text-sm text-neutral-700 leading-relaxed">
              Esta área já está protegida por autenticação real do Supabase Auth e validação RBAC
              no frontend e no backend. Nenhuma métrica operacional ou financeira fictícia é exibida
              aqui: as rotinas operacionais de coletas, NexVerify documental, NexPay e relatórios
              serão conectadas nas próximas etapas autorizadas do cronograma.
            </p>

            {/* Permissões reais atribuídas a este usuário */}
            <div className="space-y-2 pt-2">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#0B2E1E]">
                <KeyRound className="w-3.5 h-3.5 text-[#166534]" />
                <span>Permissões RBAC efetivas desta conta ({user?.permissions.length || 0})</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {(user?.permissions || []).map((perm) => (
                  <span
                    key={perm}
                    className="font-mono text-[11px] px-2 py-1 rounded-md bg-[#F8FAF9] border border-neutral-200 text-neutral-700"
                  >
                    {perm}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
};
