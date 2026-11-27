/**
 * NEXCOLETAS 2.0 — CALLBACK DE CONFIRMAÇÃO DE E-MAIL E SESSÃO (/auth/callback)
 * Etapa C — Processa links de confirmação do Supabase Auth (PKCE / hash)
 */

import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, CheckCircle2, Loader2 } from 'lucide-react';
import { getFrontendSupabaseClient } from '../../lib/supabaseClient.ts';
import { useAuth } from '../../context/AuthContext.tsx';

export const AuthCallbackPage: React.FC = () => {
  const navigate = useNavigate();
  const { refreshUserContext } = useAuth();
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [message, setMessage] = useState<string>('Confirmando sua conta no Supabase Auth...');

  useEffect(() => {
    let mounted = true;
    const handleCallback = async () => {
      try {
        const supabase = getFrontendSupabaseClient();
        if (!supabase) {
          if (mounted) {
            setStatus('error');
            setMessage('Cliente Supabase Auth não configurado no ambiente.');
          }
          return;
        }
        const url = new URL(window.location.href);
        const errorDesc = url.searchParams.get('error_description');
        const type = url.searchParams.get('type');
        const code = url.searchParams.get('code');

        if (errorDesc) {
          if (mounted) {
            setStatus('error');
            setMessage('O link de confirmação é inválido ou expirou. Solicite novamente.');
          }
          return;
        }

        if (code) {
          const { error } = await supabase.auth.exchangeCodeForSession(code);
          if (error) {
            if (mounted) {
              setStatus('error');
              setMessage('Não foi possível validar o código de confirmação. Tente entrar novamente.');
            }
            return;
          }
        }

        if (type === 'recovery') {
          navigate('/redefinir-senha', { replace: true });
          return;
        }

        const { data } = await supabase.auth.getSession();
        if (data.session) {
          const verified = await refreshUserContext();
          if (mounted) {
            setStatus('success');
            setMessage('E-mail confirmado e sessão autenticada! Redirecionando...');
            setTimeout(() => {
              navigate(verified?.defaultRoute || '/app/cliente', { replace: true });
            }, 900);
          }
          return;
        }

        if (mounted) {
          setStatus('success');
          setMessage('Confirmação concluída. Você já pode acessar sua conta NexColetas.');
        }
      } catch {
        if (mounted) {
          setStatus('error');
          setMessage('Falha ao processar o retorno de autenticação.');
        }
      }
    };

    handleCallback();
    return () => {
      mounted = false;
    };
  }, [navigate, refreshUserContext]);

  return (
    <div className="max-w-lg mx-auto py-12">
      <div className="bg-white rounded-2xl border border-neutral-200 p-8 text-center space-y-4 shadow-sm">
        {status === 'loading' && (
          <Loader2 className="w-8 h-8 text-[#166534] animate-spin mx-auto" />
        )}
        {status === 'success' && (
          <CheckCircle2 className="w-8 h-8 text-[#166534] mx-auto" />
        )}
        {status === 'error' && (
          <AlertCircle className="w-8 h-8 text-red-600 mx-auto" />
        )}

        <h1 className="font-display text-xl font-bold text-[#0B2E1E]">
          {status === 'loading'
            ? 'Validando acesso'
            : status === 'success'
            ? 'Conta verificada'
            : 'Não foi possível confirmar'}
        </h1>
        <p className="text-sm text-neutral-600">{message}</p>

        {status !== 'loading' && (
          <div className="pt-2">
            <Link
              to="/entrar"
              className="inline-flex items-center justify-center px-5 py-2.5 text-sm font-bold text-[#0B2E1E] bg-[#22C55E] hover:bg-[#84CC16] rounded-xl transition-colors"
            >
              Ir para o Login
            </Link>
          </div>
        )}
      </div>
    </div>
  );
};
