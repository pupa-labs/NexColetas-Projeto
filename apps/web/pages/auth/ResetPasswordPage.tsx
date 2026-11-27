/**
 * NEXCOLETAS 2.0 — REDEFINIÇÃO DE SENHA (/redefinir-senha)
 * Etapa C — Conclui fluxo oficial de recuperação do Supabase Auth
 */

import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  ShieldCheck,
} from 'lucide-react';
import { PasswordResetRequestSchema } from '../../../../shared/schemas/index.ts';
import { getFrontendSupabaseClient } from '../../lib/supabaseClient.ts';
import { useAuth } from '../../context/AuthContext.tsx';

export const ResetPasswordPage: React.FC = () => {
  const { updatePassword, signOut } = useAuth();
  const navigate = useNavigate();

  const [checkingRecoverySession, setCheckingRecoverySession] = useState(true);
  const [hasValidRecoverySession, setHasValidRecoverySession] = useState(false);

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  useEffect(() => {
    let mounted = true;
    const supabase = getFrontendSupabaseClient();
    if (!supabase) {
      setCheckingRecoverySession(false);
      return;
    }

    const verifySession = async () => {
      try {
        const url = new URL(window.location.href);
        const code = url.searchParams.get('code');
        if (code) {
          await supabase.auth.exchangeCodeForSession(code).catch(() => undefined);
        }

        const { data } = await supabase.auth.getSession();
        if (mounted) {
          setHasValidRecoverySession(Boolean(data.session));
        }
      } finally {
        if (mounted) setCheckingRecoverySession(false);
      }
    };

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, sess) => {
      if (!mounted) return;
      if (event === 'PASSWORD_RECOVERY' || (event === 'SIGNED_IN' && sess)) {
        setHasValidRecoverySession(true);
        setCheckingRecoverySession(false);
      }
    });

    verifySession();

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const parsed = PasswordResetRequestSchema.safeParse({ password, confirmPassword });
    if (!parsed.success) {
      setErrorMessage(parsed.error.issues[0]?.message || 'Verifique a nova senha informada.');
      return;
    }

    setSubmitting(true);
    try {
      const result = await updatePassword(parsed.data.password);
      if (!result.success) {
        setErrorMessage(result.message);
        return;
      }

      setDone(true);
      await signOut();
      setTimeout(() => {
        navigate('/entrar', {
          replace: true,
          state: { reason: 'password_reset_success' },
        });
      }, 1600);
    } finally {
      setSubmitting(false);
    }
  };

  if (checkingRecoverySession) {
    return (
      <div className="max-w-lg mx-auto py-12">
        <div className="bg-white rounded-2xl border border-neutral-200 p-8 text-center space-y-3">
          <Loader2 className="w-7 h-7 text-[#166534] animate-spin mx-auto" />
          <h1 className="font-display text-lg font-bold text-[#0B2E1E]">
            Validando link de recuperação...
          </h1>
          <p className="text-xs text-neutral-600">
            Verificando a assinatura criptográfica da sessão de redefinição no Supabase Auth.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-lg mx-auto py-8 sm:py-12">
      <div className="bg-white rounded-2xl border border-neutral-200 p-6 sm:p-8 shadow-sm space-y-6">
        <div className="space-y-2">
          <div className="w-12 h-12 rounded-xl bg-[#F1FDF4] border border-[#166534]/20 flex items-center justify-center">
            <ShieldCheck className="w-6 h-6 text-[#166534]" />
          </div>
          <h1 className="font-display text-2xl font-bold text-[#0B2E1E]">
            Definir nova senha
          </h1>
          <p className="text-sm text-neutral-600">
            Escolha uma senha forte com no mínimo 8 caracteres, contendo letras e números.
          </p>
        </div>

        {done ? (
          <div
            role="status"
            className="p-4 rounded-xl bg-[#F1FDF4] border border-[#22C55E]/40 text-xs text-[#0B2E1E] space-y-2"
          >
            <div className="flex items-center gap-2 font-bold text-[#166534]">
              <CheckCircle2 className="w-4 h-4" />
              <span>Senha atualizada com sucesso!</span>
            </div>
            <p>Redirecionando para a tela de login para entrar com sua nova senha...</p>
          </div>
        ) : !hasValidRecoverySession ? (
          <div className="space-y-4">
            <div
              role="alert"
              className="p-4 rounded-xl bg-amber-50 border border-amber-300 text-xs text-amber-950 flex items-start gap-2.5"
            >
              <AlertCircle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
              <span>
                Nenhum link de redefinição ativo foi detectado ou o token expirou. Solicite um
                novo e-mail de recuperação para continuar.
              </span>
            </div>
            <div className="flex flex-col sm:flex-row gap-3">
              <Link
                to="/recuperar-senha"
                className="flex-1 inline-flex items-center justify-center px-4 py-2.5 text-sm font-bold text-[#0B2E1E] bg-[#22C55E] hover:bg-[#84CC16] rounded-xl transition-colors"
              >
                Solicitar novo link
              </Link>
              <Link
                to="/entrar"
                className="flex-1 inline-flex items-center justify-center px-4 py-2.5 text-sm font-semibold text-[#0B2E1E] bg-[#F1FDF4] border border-[#166534]/20 rounded-xl"
              >
                Voltar ao login
              </Link>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            {errorMessage && (
              <div
                role="alert"
                className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800 flex items-start gap-2.5"
              >
                <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                <span>{errorMessage}</span>
              </div>
            )}

            <div className="space-y-1.5">
              <label htmlFor="reset-password" className="block text-xs font-semibold text-[#111827]">
                Nova senha
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="reset-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Mínimo 8 caracteres (letras e números)"
                  className="w-full pl-10 pr-11 py-2.5 text-sm rounded-xl border border-neutral-300 focus:outline-none focus:ring-2 focus:ring-[#22C55E]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-neutral-500 cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="reset-confirm-password"
                className="block text-xs font-semibold text-[#111827]"
              >
                Confirmar nova senha
              </label>
              <input
                id="reset-confirm-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Repita a nova senha"
                className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-neutral-300 focus:outline-none focus:ring-2 focus:ring-[#22C55E]"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-bold text-[#0B2E1E] bg-[#22C55E] hover:bg-[#84CC16] disabled:opacity-60 rounded-xl transition-colors cursor-pointer"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Atualizando senha...</span>
                </>
              ) : (
                <span>Salvar nova senha</span>
              )}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
