/**
 * NEXCOLETAS 2.0 — CLIENTE SUPABASE FRONTEND (VITE / REACT)
 * Fase 01 — Fundação
 *
 * REGRAS DE SEGURANÇA:
 * 1. Utiliza exclusivamente VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY.
 * 2. Nunca armazena ou importa SUPABASE_SERVICE_ROLE_KEY.
 * 3. Mantém sessão em memória/fluxo oficial do Supabase Auth sem duplicar autenticação.
 */

import { createClient, SupabaseClient } from '@supabase/supabase-js';

const viteSupabaseUrl = (import.meta.env.VITE_SUPABASE_URL || '').trim();
const viteSupabaseAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY || '').trim();

let frontendSupabaseInstance: SupabaseClient | null = null;

export function getFrontendSupabaseClient(): SupabaseClient | null {
  if (!viteSupabaseUrl || !viteSupabaseAnonKey) {
    return null;
  }

  if (!frontendSupabaseInstance) {
    frontendSupabaseInstance = createClient(viteSupabaseUrl, viteSupabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    });
  }

  return frontendSupabaseInstance;
}

export async function verifyFrontendSupabaseClient(): Promise<{
  initialized: boolean;
  hasViteUrl: boolean;
  hasViteAnonKey: boolean;
  authSessionReachable: boolean;
  error: string | null;
}> {
  const hasViteUrl = viteSupabaseUrl.length > 0;
  const hasViteAnonKey = viteSupabaseAnonKey.length > 0;

  if (!hasViteUrl || !hasViteAnonKey) {
    return {
      initialized: false,
      hasViteUrl,
      hasViteAnonKey,
      authSessionReachable: false,
      error: 'Variáveis VITE_SUPABASE_URL ou VITE_SUPABASE_ANON_KEY ausentes no bundle frontend.',
    };
  }

  try {
    const client = getFrontendSupabaseClient();
    if (!client) {
      return {
        initialized: false,
        hasViteUrl,
        hasViteAnonKey,
        authSessionReachable: false,
        error: 'Não foi possível instanciar o cliente Supabase no frontend.',
      };
    }

    const { error } = await client.auth.getSession();
    return {
      initialized: true,
      hasViteUrl,
      hasViteAnonKey,
      authSessionReachable: !error,
      error: error ? error.message : null,
    };
  } catch (err) {
    return {
      initialized: false,
      hasViteUrl,
      hasViteAnonKey,
      authSessionReachable: false,
      error: err instanceof Error ? err.message : 'Erro ao validar cliente Supabase Frontend.',
    };
  }
}
