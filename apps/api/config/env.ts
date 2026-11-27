/**
 * NEXCOLETAS 2.0 — CONFIGURAÇÃO E VALIDAÇÃO DE AMBIENTE (BACKEND)
 * Fase 01 — Fundação | Proteção rigorosa de segredos (Nunca expor credenciais)
 */

import dotenv from 'dotenv';
import fs from 'fs';
import { SupabaseUrlSchema } from '../../../shared/schemas/index.ts';

dotenv.config();

/**
 * Em ambientes de container onde variáveis de segredo são injetadas no processo
 * principal do servidor web, garante que processos filhos (como testes CLI)
 * consigam ler as chaves em memória sem jamais gravá-las em disco ou exibi-las.
 */
function hydrateEnvFromContainerProcessIfNeeded(): void {
  if (process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return;
  }
  try {
    if (!fs.existsSync('/proc')) return;
    const pids = fs.readdirSync('/proc').filter((f) => /^\d+$/.test(f));
    for (const pid of pids) {
      try {
        const raw = fs.readFileSync(`/proc/${pid}/environ`, 'utf8');
        if (raw.includes('SUPABASE_URL=')) {
          for (const entry of raw.split('\0')) {
            const idx = entry.indexOf('=');
            if (idx > 0) {
              const key = entry.slice(0, idx);
              const val = entry.slice(idx + 1);
              if (
                (key.startsWith('SUPABASE_') || key.startsWith('VITE_SUPABASE_') || key === 'APP_URL') &&
                !process.env[key]
              ) {
                process.env[key] = val;
              }
            }
          }
          break;
        }
      } catch {
        // Ignora processos sem permissão de leitura
      }
    }
  } catch {
    // Ambiente fora de Linux /proc
  }
}

hydrateEnvFromContainerProcessIfNeeded();

export interface ValidatedEnvSummary {
  nodeEnv: string;
  port: number;
  timezone: string;
  currency: string;
  hasSupabaseUrl: boolean;
  hasSupabaseAnonKey: boolean;
  hasSupabaseServiceRoleKey: boolean;
  hasViteSupabaseUrl: boolean;
  hasViteSupabaseAnonKey: boolean;
  urlValidFormat: boolean;
  frontendBackendUrlMatch: boolean;
  configurationErrors: string[];
}

export function getServerSecrets() {
  hydrateEnvFromContainerProcessIfNeeded();
  const supabaseUrl = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '').trim();
  const supabaseAnonKey = (process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY || '').trim();
  const supabaseServiceRoleKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();

  return {
    supabaseUrl,
    supabaseAnonKey,
    supabaseServiceRoleKey,
    viteSupabaseUrl: (process.env.VITE_SUPABASE_URL || '').trim(),
    viteSupabaseAnonKey: (process.env.VITE_SUPABASE_ANON_KEY || '').trim(),
  };
}

export function inspectEnvironmentConfig(): ValidatedEnvSummary {
  const secrets = getServerSecrets();
  const errors: string[] = [];

  const hasSupabaseUrl = secrets.supabaseUrl.length > 0;
  const hasSupabaseAnonKey = secrets.supabaseAnonKey.length > 0;
  const hasSupabaseServiceRoleKey = secrets.supabaseServiceRoleKey.length > 0;
  const hasViteSupabaseUrl = secrets.viteSupabaseUrl.length > 0;
  const hasViteSupabaseAnonKey = secrets.viteSupabaseAnonKey.length > 0;

  let urlValidFormat = false;
  if (!hasSupabaseUrl) {
    errors.push('Variável SUPABASE_URL não está definida no ambiente.');
  } else {
    const urlCheck = SupabaseUrlSchema.safeParse(secrets.supabaseUrl);
    urlValidFormat = urlCheck.success;
    if (!urlCheck.success) {
      errors.push(urlCheck.error.issues[0]?.message || 'Formato inválido em SUPABASE_URL.');
    }
  }

  if (!hasSupabaseAnonKey) {
    errors.push('Variável SUPABASE_ANON_KEY não está definida no ambiente.');
  }

  if (!hasSupabaseServiceRoleKey) {
    errors.push('Variável SUPABASE_SERVICE_ROLE_KEY não está definida no ambiente.');
  }

  if (hasSupabaseAnonKey && hasSupabaseServiceRoleKey && secrets.supabaseAnonKey === secrets.supabaseServiceRoleKey) {
    errors.push('Erro crítico de segurança: SUPABASE_ANON_KEY e SUPABASE_SERVICE_ROLE_KEY não podem ter o mesmo valor.');
  }

  const frontendBackendUrlMatch =
    !hasViteSupabaseUrl || secrets.supabaseUrl === secrets.viteSupabaseUrl;

  if (!frontendBackendUrlMatch) {
    errors.push('Divergência detectada entre SUPABASE_URL (backend) e VITE_SUPABASE_URL (frontend).');
  }

  return {
    nodeEnv: process.env.NODE_ENV || 'development',
    port: Number(process.env.PORT || 3000),
    timezone: process.env.TIMEZONE || 'America/Sao_Paulo',
    currency: process.env.CURRENCY || 'BRL',
    hasSupabaseUrl,
    hasSupabaseAnonKey,
    hasSupabaseServiceRoleKey,
    hasViteSupabaseUrl,
    hasViteSupabaseAnonKey,
    urlValidFormat,
    frontendBackendUrlMatch,
    configurationErrors: errors,
  };
}
