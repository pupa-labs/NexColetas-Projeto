/**
 * NEXCOLETAS 2.0 — CLIENTE SUPABASE ESCOPADO AO USUÁRIO (RLS ATIVO)
 * Fase 01 — Fundação
 *
 * Instancia um cliente Supabase por requisição repassando o JWT do usuário
 * autenticado para que todas as consultas respeitem o Row Level Security (RLS).
 */

import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { getServerSecrets } from '../config/env.ts';

export function createSupabaseUserScopedClient(accessToken: string): SupabaseClient {
  const { supabaseUrl, supabaseAnonKey } = getServerSecrets();

  if (!supabaseUrl || !supabaseAnonKey) {
    throw new Error('Credenciais públicas do Supabase não configuradas no backend.');
  }

  return createClient(supabaseUrl, supabaseAnonKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
    global: {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    },
  });
}
