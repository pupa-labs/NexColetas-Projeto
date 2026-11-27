/**
 * NEXCOLETAS 2.0 — CLIENTE SUPABASE ADMINISTRATIVO (EXCLUSIVO DO BACKEND)
 * Fase 01 — Fundação
 *
 * REGRAS DE SEGURANÇA:
 * 1. Este arquivo NUNCA deve ser importado pelo frontend (apps/web ou src/).
 * 2. A SUPABASE_SERVICE_ROLE_KEY permanece exclusivamente em memória no Node.js.
 * 3. Sessões nunca são persistidas no cliente administrativo.
 */

import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { getServerSecrets } from '../config/env.ts';

let cachedAdminClient: SupabaseClient | null = null;
let cachedAnonServerClient: SupabaseClient | null = null;

export function getSupabaseAdminClient(): SupabaseClient {
  if (cachedAdminClient) {
    return cachedAdminClient;
  }

  const { supabaseUrl, supabaseServiceRoleKey } = getServerSecrets();
  if (!supabaseUrl || !supabaseServiceRoleKey) {
    throw new Error('Configuração Supabase ausente no servidor (SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY).');
  }

  cachedAdminClient = createClient(supabaseUrl, supabaseServiceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });

  return cachedAdminClient;
}

export function getSupabaseAnonServerClient(): SupabaseClient {
  if (cachedAnonServerClient) {
    return cachedAnonServerClient;
  }

  const { supabaseUrl, supabaseAnonKey } = getServerSecrets();
  if (!supabaseUrl || !supabaseAnonKey) {
    throw new Error('Configuração Supabase pública ausente no servidor (SUPABASE_URL / SUPABASE_ANON_KEY).');
  }

  cachedAnonServerClient = createClient(supabaseUrl, supabaseAnonKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });

  return cachedAnonServerClient;
}
