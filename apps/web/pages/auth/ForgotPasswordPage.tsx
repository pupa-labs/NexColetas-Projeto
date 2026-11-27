/**
 * NEXCOLETAS 2.0 — RECUPERAÇÃO DE SENHA (/recuperar-senha)
 * Etapa C — Solicitação de link seguro de redefinição via Supabase Auth
 */

import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, ArrowLeft, CheckCircle2, KeyRound, Loader2, Mail } from 'lucide-react';
import { PasswordRecoveryRequestSchema } from '../../../../shared/schemas/index.ts';
import { useAuth } from '../../context/AuthContext.tsx';

export const ForgotPasswordPage: React.FC = () => {
  const { requestPasswordRecovery } = useAuth();
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    const parsed = PasswordRecoveryRequestSchema.safeParse({ email });
    if (!parsed.success) {
      setErrorMessage(parsed.error.issues[0]?.message || 'Informe um e-mail válido.');
      return;
    }

    setSubmitting(true);
    try {
      const result = await requestPasswordRecovery(parsed.data.email);
      if (!result.success) {
        setErrorMessage(result.message);
      } else {
        setSuccessMessage(result.message);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-lg mx-auto py-8 sm:py-12">
      <div className="bg-white rounded-2xl border border-neutral-200 p-6 sm:p-8 shadow-sm space-y-6">
        <div className="space-y-2">
          <div className="w-12 h-12 rounded-xl bg-[#F1FDF4] border border-[#166534]/20 flex items-center justify-center">
            <KeyRound className="w-6 h-6 text-[#166534]" />
          </div>
          <h1 className="font-display text-2xl font-bold text-[#0B2E1E]">
            Recuperar acesso à sua conta
          </h1>
          <p className="text-sm text-neutral-600 leading-relaxed">
            Informe o e-mail cadastrado na NexColetas. Enviaremos um link temporário do Supabase
            Auth para você definir uma nova senha com segurança.
          </p>
        </div>

        {errorMessage && (
          <div
            role="alert"
            className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800 flex items-start gap-2.5"
          >
            <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
            <span>{errorMessage}</span>
          </div>
        )}

        {successMessage && (
          <div
            role="status"
            className="p-4 rounded-xl bg-[#F1FDF4] border border-[#22C55E]/40 text-xs text-[#0B2E1E] space-y-1.5"
          >
            <div className="flex items-center gap-2 font-bold text-[#166534]">
              <CheckCircle2 className="w-4 h-4" />
              <span>Solicitação processada</span>
            </div>
            <p className="leading-relaxed">{successMessage}</p>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <div className="space-y-1.5">
            <label htmlFor="recovery-email" className="block text-xs font-semibold text-[#111827]">
              E-mail cadastrado
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="recovery-email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="voce@exemplo.com.br"
                className="w-full pl-10 pr-3.5 py-2.5 text-sm rounded-xl border border-neutral-300 focus:outline-none focus:ring-2 focus:ring-[#22C55E]"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-bold text-[#0B2E1E] bg-[#22C55E] hover:bg-[#84CC16] disabled:opacity-60 rounded-xl transition-colors cursor-pointer"
          >
            {submitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Enviando instruções...</span>
              </>
            ) : (
              <span>Enviar link de recuperação</span>
            )}
          </button>
        </form>

        <div className="pt-4 border-t border-neutral-200 flex items-center justify-between text-xs">
          <Link
            to="/entrar"
            className="inline-flex items-center gap-1.5 font-semibold text-[#166534] hover:text-[#0B2E1E]"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Voltar para o login</span>
          </Link>
          <Link
            to="/cadastro"
            className="font-semibold text-neutral-600 hover:text-[#0B2E1E]"
          >
            Criar nova conta
          </Link>
        </div>
      </div>
    </div>
  );
};
