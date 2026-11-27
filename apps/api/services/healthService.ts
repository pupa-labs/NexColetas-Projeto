/**
 * NEXCOLETAS 2.0 — SERVIÇO DE HEALTH CHECK E CONECTIVIDADE REAL SUPABASE
 * Fase 01 — Fundação
 *
 * Executa consultas reais contra:
 * 1. Supabase PostgREST (/rest/v1/) para inspecionar conectividade PostgreSQL e tabelas expostas.
 * 2. Supabase Auth Admin (auth.admin.listUsers) para validar a chave administrativa e serviço Auth.
 * 3. Supabase Storage (storage.listBuckets / createBucket) para validar e garantir os 6 buckets privados.
 *
 * Nunca expõe chaves ou credenciais no retorno ou nos logs.
 */

import fs from 'fs';
import path from 'path';
import {
  NEXCOLETAS_BRAND,
  OPERATIONAL_BASE_MANHUACU,
  PLANNED_DATABASE_TABLES,
  REQUIRED_STORAGE_BUCKETS,
} from '../../../shared/constants/index.ts';
import { HealthCheckReport } from '../../../shared/types/index.ts';
import { getServerSecrets, inspectEnvironmentConfig } from '../config/env.ts';
import { getSupabaseAdminClient } from '../lib/supabaseAdmin.ts';
import { redactSensitiveText } from '../middleware/errorHandler.ts';

function getTotalVersionedMigrationsCount(): number {
  try {
    const dir = path.resolve(process.cwd(), 'supabase/migrations');
    return fs.readdirSync(dir).filter((f) => f.endsWith('.sql')).length;
  } catch {
    return 8;
  }
}

export async function ensureRequiredStorageBuckets(): Promise<{
  createdOrVerified: string[];
  errors: string[];
}> {
  const createdOrVerified: string[] = [];
  const errors: string[] = [];

  try {
    const adminClient = getSupabaseAdminClient();
    const { data: existingBuckets, error: listErr } = await adminClient.storage.listBuckets();

    if (listErr) {
      errors.push(`Erro ao listar buckets no Supabase Storage: ${redactSensitiveText(listErr.message)}`);
      return { createdOrVerified, errors };
    }

    const existingIds = new Set((existingBuckets || []).map((b) => b.id));

    for (const spec of REQUIRED_STORAGE_BUCKETS) {
      if (!existingIds.has(spec.id)) {
        const { error: createErr } = await adminClient.storage.createBucket(spec.id, {
          public: spec.isPublic,
          fileSizeLimit: spec.fileSizeLimitBytes,
          allowedMimeTypes: spec.allowedMimeTypes,
        });

        if (createErr) {
          errors.push(`Falha ao criar bucket "${spec.id}": ${redactSensitiveText(createErr.message)}`);
        } else {
          createdOrVerified.push(spec.id);
        }
      } else {
        createdOrVerified.push(spec.id);
      }
    }
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Erro desconhecido no Storage.';
    errors.push(redactSensitiveText(msg));
  }

  return { createdOrVerified, errors };
}

export async function executeRealSupabaseHealthCheck(): Promise<HealthCheckReport> {
  const startTime = Date.now();
  const envSummary = inspectEnvironmentConfig();
  const secrets = getServerSecrets();
  const errors: string[] = [...envSummary.configurationErrors];

  let postgrestConnected = false;
  let postgrestHttpStatus: number | null = null;
  let authAdminConnected = false;
  let storageConnected = false;
  let exposedTables: string[] = [];
  const bucketStatusList: HealthCheckReport['supabase']['buckets'] = [];

  if (envSummary.hasSupabaseUrl && envSummary.hasSupabaseServiceRoleKey && envSummary.urlValidFormat) {
    // 1. Consulta real ao PostgREST / PostgreSQL Schema Introspection
    try {
      const response = await fetch(`${secrets.supabaseUrl}/rest/v1/`, {
        method: 'GET',
        headers: {
          apikey: secrets.supabaseServiceRoleKey,
          Authorization: `Bearer ${secrets.supabaseServiceRoleKey}`,
          Accept: 'application/openapi+json',
        },
      });

      postgrestHttpStatus = response.status;
      if (response.ok) {
        postgrestConnected = true;
        const openApiSpec = (await response.json()) as { paths?: Record<string, unknown> };
        const rawPaths = Object.keys(openApiSpec.paths || {});
        exposedTables = rawPaths
          .filter((p) => p !== '/' && !p.startsWith('/rpc/'))
          .map((p) => p.replace(/^\//, ''));
      } else {
        errors.push(`PostgREST retornou status HTTP ${response.status}.`);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Falha de rede ao consultar PostgREST.';
      errors.push(`Falha na conexão PostgREST/PostgreSQL: ${redactSensitiveText(msg)}`);
    }

    // 2. Consulta real ao Supabase Auth Admin
    try {
      const adminClient = getSupabaseAdminClient();
      const { error: authErr } = await adminClient.auth.admin.listUsers({ page: 1, perPage: 1 });
      if (!authErr) {
        authAdminConnected = true;
      } else {
        errors.push(`Falha no Supabase Auth Admin: ${redactSensitiveText(authErr.message)}`);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Erro ao validar Supabase Auth.';
      errors.push(redactSensitiveText(msg));
    }

    // 3. Consulta real e provisionamento automático dos 6 buckets privados no Supabase Storage
    try {
      await ensureRequiredStorageBuckets();
      const adminClient = getSupabaseAdminClient();
      const { data: buckets, error: storageErr } = await adminClient.storage.listBuckets();

      if (!storageErr && Array.isArray(buckets)) {
        storageConnected = true;
        const remoteMap = new Map(buckets.map((b) => [b.id, b]));

        for (const required of REQUIRED_STORAGE_BUCKETS) {
          const found = remoteMap.get(required.id);
          if (found) {
            bucketStatusList.push({
              id: found.id,
              public: Boolean(found.public),
              fileSizeLimit: found.file_size_limit ?? required.fileSizeLimitBytes,
              allowedMimeTypes: found.allowed_mime_types ?? required.allowedMimeTypes,
              status: 'verified',
            });
          } else {
            bucketStatusList.push({
              id: required.id,
              public: required.isPublic,
              fileSizeLimit: required.fileSizeLimitBytes,
              allowedMimeTypes: required.allowedMimeTypes,
              status: 'missing',
            });
          }
        }
      } else if (storageErr) {
        errors.push(`Falha ao consultar Supabase Storage: ${redactSensitiveText(storageErr.message)}`);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Erro ao validar Supabase Storage.';
      errors.push(redactSensitiveText(msg));
    }
  }

  const latencyMs = Date.now() - startTime;
  const exposedSet = new Set(exposedTables);
  const totalPlannedTables = PLANNED_DATABASE_TABLES.length;
  const deployedTablesCount = PLANNED_DATABASE_TABLES.filter((t) =>
    exposedSet.has(t.tableName)
  ).length;

  const isCoreConnected = postgrestConnected && authAdminConnected && storageConnected;
  const status: HealthCheckReport['status'] =
    isCoreConnected && errors.length === 0
      ? 'healthy'
      : isCoreConnected
        ? 'degraded'
        : 'error';

  return {
    status,
    timestamp: new Date().toISOString(),
    timezone: NEXCOLETAS_BRAND.timezone,
    currency: NEXCOLETAS_BRAND.currency,
    regionBase: {
      city: OPERATIONAL_BASE_MANHUACU.city,
      state: OPERATIONAL_BASE_MANHUACU.state,
      maxRadiusKm: OPERATIONAL_BASE_MANHUACU.maxOperationalRadiusKm,
    },
    environment: {
      nodeEnv: envSummary.nodeEnv,
      hasSupabaseUrl: envSummary.hasSupabaseUrl,
      hasSupabaseAnonKey: envSummary.hasSupabaseAnonKey,
      hasSupabaseServiceRoleKey: envSummary.hasSupabaseServiceRoleKey,
      hasViteSupabaseUrl: envSummary.hasViteSupabaseUrl,
      hasViteSupabaseAnonKey: envSummary.hasViteSupabaseAnonKey,
      urlValidFormat: envSummary.urlValidFormat,
      frontendBackendUrlMatch: envSummary.frontendBackendUrlMatch,
    },
    supabase: {
      postgrestConnected,
      postgrestHttpStatus,
      authAdminConnected,
      storageConnected,
      latencyMs,
      exposedTablesCount: exposedTables.length,
      exposedTables,
      bucketsConfiguredCount: bucketStatusList.filter((b) => b.status === 'verified').length,
      buckets: bucketStatusList,
      schemaReadiness: {
        totalPlannedTables,
        deployedTablesCount,
        pendingMigrationsCount:
          deployedTablesCount === totalPlannedTables ? 0 : getTotalVersionedMigrationsCount(),
        isSchemaFullyDeployed: deployedTablesCount === totalPlannedTables,
      },
      errors,
    },
  };
}
