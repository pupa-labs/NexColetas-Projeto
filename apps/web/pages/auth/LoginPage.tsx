/**
 * NEXCOLETAS 2.0 — PÁGINA DE LOGIN (/entrar)
 * Etapa C — Autenticação Real com Supabase Auth e Redirecionamento por RBAC
 */

import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
} from 'lucide-react';
import { LoginRequestSchema } from '../../../../shared/schemas/index.ts';
import { useAuth } from '../../context/AuthContext.tsx';
import { BrandLogo } from '../../components/ui/BrandLogo.tsx';
import { ROLE_LABELS_PT } from '../../lib/authErrors.ts';

interface LoginLocationState {
  from?: string;
  reason?: 'auth_required' | 'expired' | 'password_reset_success';
  registeredEmail?: string;
}

export const LoginPage: React.FC = () => {
  const {
    signIn,
    isAuthenticated,
    isLoading,
    user,
    sessionExpiredNotice,
    clearSessionExpiredNotice,
  } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const state = (location.state || {}) as LoginLocationState;

  const [email, setEmail] = useState<string>(state.registeredEmail || '');
  const [password, setPassword] = useState<string>('');
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  // Se já estiver autenticado ao acessar /entrar, redireciona para o portal autorizado
  useEffect(() => {
    if (!isLoading && isAuthenticated && user) {
      const target =
        state.from &&
        user.allowedPortals.some((p) => state.from?.startsWith(p.path))
          ? state.from
          : user.defaultRoute;
      navigate(target, { replace: true });
    }
  }, [isAuthenticated, isLoading, navigate, state.from, user]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setFieldErrors({});
    clearSessionExpiredNotice();

    const parsed = LoginRequestSchema.safeParse({ email, password });
    if (!parsed.success) {
      const errors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] || 'form');
        if (!errors[key]) errors[key] = issue.message;
      }
      setFieldErrors(errors);
      setErrorMessage('Verifique o e-mail e a senha informados.');
      return;
    }

    setSubmitting(true);
    try {
      const result = await signIn(parsed.data.email, parsed.data.password);
      if (!result.success || !result.user) {
        setErrorMessage(
          result.message || 'E-mail ou senha inválidos. Verifique seus dados.'
        );
        return;
      }

      const canGoToIntended =
        state.from &&
        result.user.allowedPortals.some((portal) => state.from?.startsWith(portal.path));

      navigate(canGoToIntended && state.from ? state.from : result.user.defaultRoute, {
        replace: true,
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto py-4 sm:py-8">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        {/* Coluna Institucional / Segurança */}
        <div className="lg:col-span-5 bg-[#0B2E1E] text-white rounded-2xl p-6 sm:p-8 flex flex-col justify-between space-y-8 border border-[#166534]/50">
          <div className="space-y-6">
            <BrandLogo variant="dark" size="md" />

            <div className="space-y-3">
              <h1 className="font-display text-2xl sm:text-3xl font-bold leading-tight text-white">
                Acesse sua conta NexColetas
              </h1>
              <p className="text-sm text-white/80 leading-relaxed">
                Entre com seu e-mail e senha cadastrados para acessar o painel correspondente ao
                seu perfil com proteção de sessão e controle de permissões RBAC.
              </p>
            </div>

            <div className="space-y-3 pt-2">
              <div className="flex items-start gap-3 p-3.5 rounded-xl bg-white/5 border border-white/10">
                <ShieldCheck className="w-5 h-5 text-[#22C55E] shrink-0 mt-0.5" />
                <div className="text-xs space-y-1">
                  <div className="font-semibold text-white">Autenticação Supabase Auth</div>
                  <p className="text-white/75 leading-relaxed">
                    Sessão persistente com renovação automática de token e validação de permissões
                    diretamente no backend.
                  </p>
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-white/5 border border-white/10 space-y-2">
                <div className="text-xs font-semibold text-[#84CC16]">
                  Redirecionamento automático por perfil
                </div>
                <div className="grid grid-cols-2 gap-1.5 text-[11px] text-white/80">
                  <span>· {ROLE_LABELS_PT.CUSTOMER}</span>
                  <span>· {ROLE_LABELS_PT.NEXDRIVER}</span>
                  <span>· {ROLE_LABELS_PT.BUSINESS}</span>
                  <span>· {ROLE_LABELS_PT.NEXPARTNER}</span>
                  <span>· {ROLE_LABELS_PT.SUPPORT}</span>
                  <span>· Administração</span>
                </div>
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-white/15 text-xs text-white/70">
            Base Operacional Manhuaçu - MG · Proteção LGPD e trilha de auditoria ativa.
          </div>
        </div>

        {/* Coluna Formulário de Login */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-neutral-200 p-6 sm:p-8 shadow-sm flex flex-col justify-center">
          <div className="space-y-1.5 mb-6">
            <h2 className="font-display text-xl sm:text-2xl font-bold text-[#0B2E1E]">
              Entrar na plataforma
            </h2>
            <p className="text-sm text-neutral-600">
              Informe suas credenciais de acesso cadastradas na NexColetas.
            </p>
          </div>

          {/* Avisos Contextuais (Sessão expirada / Redirecionamento / Senha redefinida) */}
          {state.reason === 'password_reset_success' && (
            <div
              role="status"
              className="mb-5 p-3.5 rounded-xl bg-[#F1FDF4] border border-[#22C55E]/40 text-xs text-[#0B2E1E] flex items-start gap-2.5"
            >
              <CheckCircle2 className="w-4 h-4 text-[#166534] shrink-0 mt-0.5" />
              <span>Sua senha foi redefinida com sucesso. Faça login com a nova senha.</span>
            </div>
          )}

          {(sessionExpiredNotice || state.reason === 'expired') && (
            <div
              role="alert"
              className="mb-5 p-3.5 rounded-xl bg-amber-50 border border-amber-300 text-xs text-amber-950 flex items-start gap-2.5"
            >
              <AlertCircle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
              <span>
                {sessionExpiredNotice ||
                  'Sua sessão expirou por segurança. Faça login novamente para continuar.'}
              </span>
            </div>
          )}

          {state.reason === 'auth_required' && !sessionExpiredNotice && (
            <div
              role="status"
              className="mb-5 p-3.5 rounded-xl bg-[#F1FDF4] border border-[#166534]/25 text-xs text-[#0B2E1E] flex items-start gap-2.5"
            >
              <Lock className="w-4 h-4 text-[#166534] shrink-0 mt-0.5" />
              <span>
                Faça login para acessar a rota protegida{' '}
                <strong className="font-mono">{state.from}</strong>.
              </span>
            </div>
          )}

          {errorMessage && (
            <div
              role="alert"
              className="mb-5 p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800 flex items-start gap-2.5"
            >
              <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
              <span>{errorMessage}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <div className="space-y-1.5">
              <label
                htmlFor="login-email"
                className="block text-xs font-semibold text-[#111827]"
              >
                E-mail cadastrado
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="login-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="voce@exemplo.com.br"
                  className={`w-full pl-10 pr-3.5 py-2.5 text-sm rounded-xl border bg-white text-[#111827] placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-[#22C55E] ${
                    fieldErrors.email ? 'border-red-400' : 'border-neutral-300'
                  }`}
                />
              </div>
              {fieldErrors.email && (
                <p className="text-xs text-red-600">{fieldErrors.email}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="login-password"
                  className="block text-xs font-semibold text-[#111827]"
                >
                  Senha
                </label>
                <Link
                  to="/recuperar-senha"
                  className="text-xs font-semibold text-[#166534] hover:text-[#0B2E1E] underline-offset-2 hover:underline"
                >
                  Esqueci minha senha
                </Link>
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="login-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Digite sua senha"
                  className={`w-full pl-10 pr-11 py-2.5 text-sm rounded-xl border bg-white text-[#111827] placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-[#22C55E] ${
                    fieldErrors.password ? 'border-red-400' : 'border-neutral-300'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-neutral-500 hover:text-[#0B2E1E] cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {fieldErrors.password && (
                <p className="text-xs text-red-600">{fieldErrors.password}</p>
              )}
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-bold text-[#0B2E1E] bg-[#22C55E] hover:bg-[#84CC16] disabled:opacity-60 rounded-xl transition-colors cursor-pointer mt-2"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Autenticando no Supabase...</span>
                </>
              ) : (
                <>
                  <span>Entrar na minha conta</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          <div className="mt-6 pt-5 border-t border-neutral-200 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-neutral-600">
            <span>Ainda não possui conta na NexColetas?</span>
            <Link
              to="/cadastro"
              className="font-bold text-[#166534] hover:text-[#0B2E1E] underline underline-offset-4"
            >
              Criar cadastro gratuito
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};
