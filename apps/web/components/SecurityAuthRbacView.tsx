import React, { useState, useEffect } from 'react';
import { Shield, Lock, CheckCircle2, XCircle, KeyRound, UserCheck } from 'lucide-react';
import { AppRole, PermissionKey } from '../../../shared/types/index.ts';
import { RBAC_PERMISSIONS_MATRIX } from '../../../shared/constants/index.ts';
import { getFrontendSupabaseClient } from '../lib/supabaseClient.ts';

const ALL_PERMISSIONS: Array<{ key: PermissionKey; label: string }> = [
  { key: 'profile:read_own', label: 'Ler próprio perfil' },
  { key: 'profile:update_own', label: 'Atualizar próprio perfil' },
  { key: 'address:manage_own', label: 'Gerenciar próprios endereços' },
  { key: 'service:create', label: 'Solicitar coleta' },
  { key: 'service:read_own', label: 'Consultar próprias coletas' },
  { key: 'service:accept_offer', label: 'Aceitar oferta de coleta (NexDriver)' },
  { key: 'service:update_execution', label: 'Atualizar execução/comprovante' },
  { key: 'service:dispatch_manage', label: 'Direcionar coletas (NexDispatch)' },
  { key: 'wallet:read_own', label: 'Consultar própria carteira (SOMENTE LEITURA)' },
  { key: 'wallet:request_withdrawal', label: 'Solicitar saque PIX' },
  { key: 'wallet:manage_all', label: 'Gerenciar NexPay / Conciliação' },
  { key: 'verification:submit_own', label: 'Enviar documentos NexVerify' },
  { key: 'verification:review_all', label: 'Aprovar documentos e emitir Selo Oficial' },
  { key: 'affiliate:read_own', label: 'Consultar cliques e comissões (NexPartner)' },
  { key: 'affiliate:manage_campaigns', label: 'Gerenciar campanhas CPA/REV' },
  { key: 'business:manage_own', label: 'Gerenciar membros e coletas B2B' },
  { key: 'support:open_ticket', label: 'Abrir chamado no NexSupport' },
  { key: 'support:handle_tickets', label: 'Atender filas humanas NexSupport' },
  { key: 'admin:users_manage', label: 'Gerenciar usuários e bloqueios' },
  { key: 'admin:roles_manage', label: 'Atribuir roles privilegiadas (SUPERADMIN)' },
  { key: 'admin:settings_manage', label: 'Alterar taxas e configurações versionadas' },
  { key: 'admin:audit_read', label: 'Consultar logs imutáveis de auditoria' },
  { key: 'admin:reports_read', label: 'Consultar indicadores e relatórios' },
];

export const SecurityAuthRbacView: React.FC = () => {
  const [selectedRole, setSelectedRole] = useState<AppRole>(AppRole.CUSTOMER);
  const [selectedPermission, setSelectedPermission] = useState<PermissionKey>('service:create');
  const [rbacEvalResult, setRbacEvalResult] = useState<{
    roles: AppRole[];
    permission: string;
    allowed: boolean;
    privilegeEscalationGuard: {
      canAssignAdminRole: boolean;
      canAssignSuperAdminRole: boolean;
    };
  } | null>(null);

  // Estado de teste real de sessão Supabase Auth e Middleware Backend
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [currentSessionEmail, setCurrentSessionEmail] = useState<string | null>(null);
  const [currentAccessToken, setCurrentAccessToken] = useState<string | null>(null);
  const [authFeedback, setAuthFeedback] = useState<string | null>(null);
  const [authProbeResponse, setAuthProbeResponse] = useState<{
    endpoint: string;
    httpStatus: number;
    payload: unknown;
  } | null>(null);
  const [loadingAuth, setLoadingAuth] = useState(false);

  const evaluateRbacOnBackend = async (role: AppRole, permission: PermissionKey) => {
    try {
      const res = await fetch('/api/rbac/evaluate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ roles: [role], permission }),
      });
      const data = await res.json();
      setRbacEvalResult(data);
    } catch {
      setRbacEvalResult(null);
    }
  };

  useEffect(() => {
    evaluateRbacOnBackend(selectedRole, selectedPermission);
  }, [selectedRole, selectedPermission]);

  useEffect(() => {
    const client = getFrontendSupabaseClient();
    if (!client) return;
    client.auth.getSession().then(({ data }) => {
      if (data?.session) {
        setCurrentSessionEmail(data.session.user.email || null);
        setCurrentAccessToken(data.session.access_token);
      }
    });
  }, []);

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthFeedback(null);
    const client = getFrontendSupabaseClient();
    if (!client) {
      setAuthFeedback('Cliente Supabase Frontend não inicializado.');
      return;
    }
    if (!authEmail.trim() || !authPassword.trim()) {
      setAuthFeedback('Informe e-mail e senha para autenticar via Supabase Auth.');
      return;
    }
    setLoadingAuth(true);
    try {
      const { data, error } = await client.auth.signInWithPassword({
        email: authEmail.trim(),
        password: authPassword,
      });
      if (error) {
        setAuthFeedback(`Resposta Supabase Auth: ${error.message}`);
      } else if (data.session) {
        setCurrentSessionEmail(data.session.user.email || null);
        setCurrentAccessToken(data.session.access_token);
        setAuthFeedback('Sessão autenticada com sucesso no Supabase Auth.');
      }
    } finally {
      setLoadingAuth(false);
    }
  };

  const handleSignOut = async () => {
    const client = getFrontendSupabaseClient();
    if (client) {
      await client.auth.signOut();
    }
    setCurrentSessionEmail(null);
    setCurrentAccessToken(null);
    setAuthFeedback('Sessão encerrada no Supabase Auth.');
  };

  const handleProbeProtectedEndpoint = async (endpoint: '/api/auth/me' | '/api/admin/audit-check') => {
    try {
      const headers: Record<string, string> = {};
      if (currentAccessToken) {
        headers.Authorization = `Bearer ${currentAccessToken}`;
      }
      const res = await fetch(endpoint, { headers });
      const payload = await res.json();
      setAuthProbeResponse({
        endpoint,
        httpStatus: res.status,
        payload,
      });
    } catch {
      setAuthProbeResponse(null);
    }
  };

  return (
    <div className="space-y-8">
      {/* Seção 1: Simulador RBAC e Prevenção de Escalonamento de Privilégios */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-neutral-200 rounded-xl p-6">
          <div className="text-xs text-[#166534] font-medium">
            Etapa 4 · Controle de Acesso Baseado em Papéis (RBAC)
          </div>
          <h2 className="text-lg font-bold text-[#111827] mt-1">
            Validador Server-Side de Permissões RBAC (10 Perfis)
          </h2>
          <p className="text-xs text-neutral-600 mt-1">
            Consulta o motor de autorização <code className="font-mono">POST /api/rbac/evaluate</code> validado com Zod.
          </p>

          <div className="mt-4 space-y-4">
            <div>
              <label htmlFor="rbac-role-select" className="block text-xs font-medium text-neutral-700 mb-1">
                Selecionar Perfil (AppRole)
              </label>
              <select
                id="rbac-role-select"
                value={selectedRole}
                onChange={(e) => setSelectedRole(e.target.value as AppRole)}
                className="w-full px-3 py-2 text-sm bg-white border border-neutral-300 rounded-lg text-[#111827] focus:outline-none focus:ring-2 focus:ring-[#166534]"
              >
                {Object.values(AppRole).map((role) => (
                  <option key={role} value={role}>
                    {role} ({RBAC_PERMISSIONS_MATRIX[role].length} permissões atribuídas)
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="rbac-perm-select" className="block text-xs font-medium text-neutral-700 mb-1">
                Selecionar Operação / Permissão para Testar Autorização
              </label>
              <select
                id="rbac-perm-select"
                value={selectedPermission}
                onChange={(e) => setSelectedPermission(e.target.value as PermissionKey)}
                className="w-full px-3 py-2 text-sm bg-white border border-neutral-300 rounded-lg text-[#111827] focus:outline-none focus:ring-2 focus:ring-[#166534]"
              >
                {ALL_PERMISSIONS.map((perm) => (
                  <option key={perm.key} value={perm.key}>
                    {perm.key} — {perm.label}
                  </option>
                ))}
              </select>
            </div>

            {rbacEvalResult && (
              <div className="p-4 rounded-lg bg-[#F4F5F4] space-y-2.5 text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-neutral-600">Decisão do Middleware RBAC:</span>
                  {rbacEvalResult.allowed ? (
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-[#166534]">
                      <CheckCircle2 className="w-4 h-4" />
                      AUTORIZADO (200 OK)
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-red-600">
                      <XCircle className="w-4 h-4" />
                      BLOQUEADO (403 FORBIDDEN)
                    </span>
                  )}
                </div>

                <div className="flex items-center justify-between text-xs">
                  <span className="text-neutral-600">Pode atribuir perfil ADMIN:</span>
                  <span className="font-mono font-semibold">
                    {rbacEvalResult.privilegeEscalationGuard.canAssignAdminRole ? 'SIM (SUPERADMIN)' : 'BLOQUEADO'}
                  </span>
                </div>

                <div className="flex items-center justify-between text-xs">
                  <span className="text-neutral-600">Pode atribuir perfil SUPERADMIN:</span>
                  <span className="font-mono font-semibold">
                    {rbacEvalResult.privilegeEscalationGuard.canAssignSuperAdminRole
                      ? 'SIM (SUPERADMIN)'
                      : 'BLOQUEADO'}
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Seção 2: Validador Real de Supabase Auth & Rotas Protegidas */}
        <div className="bg-white border border-neutral-200 rounded-xl p-6">
          <div className="text-xs text-[#166534] font-medium">
            Supabase Auth + Middleware JWT Backend
          </div>
          <h2 className="text-lg font-bold text-[#111827] mt-1">
            Teste Real de Autenticação e Bloqueio de Rotas Protegidas
          </h2>
          <p className="text-xs text-neutral-600 mt-1">
            Valida o cliente oficial Supabase Auth no frontend e o middleware <code className="font-mono">requireAuth</code> no Express.
          </p>

          <form onSubmit={handleSignIn} className="mt-4 space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="supa-email" className="block text-xs font-medium text-neutral-700 mb-1">
                  E-mail (Supabase Auth)
                </label>
                <input
                  id="supa-email"
                  type="email"
                  value={authEmail}
                  onChange={(e) => setAuthEmail(e.target.value)}
                  placeholder="operador@nexcoletas.com.br"
                  className="w-full px-3 py-1.5 text-xs bg-white border border-neutral-300 rounded-lg text-[#111827] focus:outline-none focus:ring-2 focus:ring-[#166534]"
                />
              </div>
              <div>
                <label htmlFor="supa-password" className="block text-xs font-medium text-neutral-700 mb-1">
                  Senha
                </label>
                <input
                  id="supa-password"
                  type="password"
                  value={authPassword}
                  onChange={(e) => setAuthPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-3 py-1.5 text-xs bg-white border border-neutral-300 rounded-lg text-[#111827] focus:outline-none focus:ring-2 focus:ring-[#166534]"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                type="submit"
                disabled={loadingAuth}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#0B2E1E] hover:bg-[#166534] rounded-lg transition-colors cursor-pointer disabled:opacity-60"
              >
                <KeyRound className="w-3.5 h-3.5" />
                {loadingAuth ? 'Autenticando...' : 'Testar Login Supabase Auth'}
              </button>

              {currentSessionEmail && (
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="px-3 py-2 text-xs font-medium text-neutral-700 bg-neutral-100 hover:bg-neutral-200 rounded-lg transition-colors cursor-pointer"
                >
                  Encerrar Sessão ({currentSessionEmail})
                </button>
              )}
            </div>
          </form>

          {authFeedback && (
            <div className="mt-3 p-2.5 rounded-lg bg-[#F4F5F4] text-xs font-medium text-[#111827]">
              {authFeedback}
            </div>
          )}

          <div className="mt-4 pt-4 border-t border-neutral-200">
            <div className="text-xs font-semibold text-[#111827] mb-2">
              Inspecionar Resposta Real dos Middlewares de Segurança no Backend:
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => handleProbeProtectedEndpoint('/api/auth/me')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#0B2E1E] bg-[#F1FDF4] hover:bg-[#22C55E]/30 rounded-lg transition-colors cursor-pointer"
              >
                <UserCheck className="w-3.5 h-3.5" />
                Testar GET /api/auth/me
              </button>
              <button
                type="button"
                onClick={() => handleProbeProtectedEndpoint('/api/admin/audit-check')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#0B2E1E] bg-[#F1FDF4] hover:bg-[#22C55E]/30 rounded-lg transition-colors cursor-pointer"
              >
                <Lock className="w-3.5 h-3.5" />
                Testar GET /api/admin/audit-check
              </button>
            </div>

            {authProbeResponse && (
              <div className="mt-3 p-3 rounded-lg bg-[#111827] text-neutral-100 font-mono text-xs">
                <div className="flex items-center justify-between text-neutral-400 pb-1.5 border-b border-neutral-700">
                  <span>{authProbeResponse.endpoint}</span>
                  <span>HTTP {authProbeResponse.httpStatus}</span>
                </div>
                <pre className="mt-2 overflow-x-auto text-neutral-200">
                  {JSON.stringify(authProbeResponse.payload, null, 2)}
                </pre>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Matriz Completa de Permissões por Perfil */}
      <section className="bg-white border border-neutral-200 rounded-xl p-6">
        <div className="flex items-center gap-2">
          <Shield className="w-5 h-5 text-[#0B2E1E]" />
          <h3 className="text-base font-bold text-[#111827]">
            Matriz Oficial RBAC — Permissões Ativas para o Perfil Selecionado ({selectedRole})
          </h3>
        </div>
        <p className="text-xs text-neutral-600 mt-1">
          Nenhum usuário pode elevar suas permissões pelo frontend. Operações financeiras de escrita são restritas ao motor backend via <code className="font-mono">service_role</code>.
        </p>

        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {ALL_PERMISSIONS.map((perm) => {
            const hasPerm = RBAC_PERMISSIONS_MATRIX[selectedRole].includes(perm.key);
            return (
              <div
                key={perm.key}
                className={`p-3 rounded-lg border flex items-start justify-between gap-3 ${
                  hasPerm ? 'bg-[#F1FDF4]/60 border-[#22C55E]' : 'bg-neutral-50 border-neutral-200 opacity-70'
                }`}
              >
                <div>
                  <div className="font-mono text-xs font-semibold text-[#111827]">{perm.key}</div>
                  <div className="text-xs text-neutral-600 mt-0.5">{perm.label}</div>
                </div>
                {hasPerm ? (
                  <CheckCircle2 className="w-4 h-4 text-[#166534] shrink-0 mt-0.5" />
                ) : (
                  <Lock className="w-4 h-4 text-neutral-400 shrink-0 mt-0.5" />
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
