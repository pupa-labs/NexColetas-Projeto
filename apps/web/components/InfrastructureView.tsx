import React, { useState } from 'react';
import {
  CheckCircle2,
  AlertTriangle,
  Database,
  HardDrive,
  ShieldCheck,
  MapPin,
  RefreshCw,
  Lock,
} from 'lucide-react';
import { HealthCheckReport } from '../../../shared/types/index.ts';
import { REQUIRED_STORAGE_BUCKETS } from '../../../shared/constants/index.ts';

interface InfrastructureViewProps {
  health: HealthCheckReport | null;
  frontendStatus: {
    initialized: boolean;
    hasViteUrl: boolean;
    hasViteAnonKey: boolean;
    authSessionReachable: boolean;
    error: string | null;
  } | null;
  isRefreshing: boolean;
  onRefresh: () => void;
}

const MUNICIPALITY_PRESETS = [
  { name: 'Manhuaçu', lat: -20.2572, lon: -42.0336, note: 'Base Central (0 km · Habilitado)' },
  { name: 'Reduto', lat: -20.2439, lon: -41.9158, note: '18 km · Habilitado' },
  { name: 'Manhumirim', lat: -20.3586, lon: -41.9567, note: '26 km · Habilitado' },
  { name: 'Simonésia', lat: -20.1231, lon: -42.0019, note: '28 km · Habilitado' },
  { name: 'Matipó', lat: -20.2842, lon: -42.3408, note: '43 km · Habilitado' },
  { name: 'Abre Campo', lat: -20.2994, lon: -42.4775, note: '64 km · Habilitado' },
  { name: 'Caratinga', lat: -19.7897, lon: -42.1392, note: '65 km · Não Habilitado' },
  { name: 'Carangola', lat: -20.7336, lon: -42.0294, note: '79 km · Não Habilitado' },
  { name: 'Belo Horizonte', lat: -19.9167, lon: -43.9345, note: '> 100 km · Fora do Raio' },
];

export const InfrastructureView: React.FC<InfrastructureViewProps> = ({
  health,
  frontendStatus,
  isRefreshing,
  onRefresh,
}) => {
  const [syncingBuckets, setSyncingBuckets] = useState(false);
  const [bucketSyncMessage, setBucketSyncMessage] = useState<string | null>(null);

  const [selectedPresetIndex, setSelectedPresetIndex] = useState(0);
  const [coverageResult, setCoverageResult] = useState<{
    withinRadius: boolean;
    municipalityEnabled: boolean;
    isCovered: boolean;
    distanceFromBaseKm: number;
    maxRadiusKm: number;
    reason: string;
  } | null>(null);
  const [evaluatingCoverage, setEvaluatingCoverage] = useState(false);

  const handleSyncBuckets = async () => {
    setSyncingBuckets(true);
    setBucketSyncMessage(null);
    try {
      const res = await fetch('/api/storage/ensure-buckets', { method: 'POST' });
      const data = await res.json();
      if (data.success) {
        setBucketSyncMessage(
          `Todos os ${data.createdOrVerified.length} buckets privados foram verificados no Supabase Storage.`
        );
      } else {
        setBucketSyncMessage(`Atenção: ${(data.errors || []).join(' ')}`);
      }
      onRefresh();
    } catch {
      setBucketSyncMessage('Erro ao sincronizar buckets com o backend.');
    } finally {
      setSyncingBuckets(false);
    }
  };

  const handleEvaluateCoverage = async (index: number) => {
    setSelectedPresetIndex(index);
    const preset = MUNICIPALITY_PRESETS[index];
    setEvaluatingCoverage(true);
    try {
      const res = await fetch('/api/coverage/evaluate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          latitude: preset.lat,
          longitude: preset.lon,
          municipalityName: preset.name,
        }),
      });
      const data = await res.json();
      setCoverageResult(data);
    } catch {
      setCoverageResult(null);
    } finally {
      setEvaluatingCoverage(false);
    }
  };

  React.useEffect(() => {
    handleEvaluateCoverage(0);
  }, []);

  if (!health) {
    return (
      <div className="bg-white border border-neutral-200 rounded-xl p-8 text-center">
        <p className="text-sm text-neutral-600">Consultando diagnóstico em tempo real em GET /api/health...</p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Resumo de Conectividade Real Supabase */}
      <section className="bg-white border border-neutral-200 rounded-xl p-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 pb-6 border-b border-neutral-200">
          <div>
            <div className="text-xs text-[#166534] font-medium">
              Etapa 1 & Etapa 5 · Validação Real de Conexão e Storage
            </div>
            <h2 className="text-xl font-bold text-[#111827] mt-1">
              Diagnóstico em Tempo Real — Supabase & Backend Express
            </h2>
            <p className="text-sm text-neutral-600 mt-1">
              Consultas reais executadas pelo servidor Node.js via <code className="font-mono text-xs">GET /api/health</code> sem exposição de credenciais.
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs text-neutral-600 font-mono tabular-nums">
            <span>Latência: {health.supabase.latencyMs} ms</span>
            <span aria-hidden="true">·</span>
            <span>Fuso: {health.timezone}</span>
            <span aria-hidden="true">·</span>
            <span>Moeda: {health.currency}</span>
          </div>
        </div>

        {/* Grid de 4 Indicadores Principais */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 pt-6">
          <div className="p-4 rounded-lg bg-[#F4F5F4]">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-neutral-600">Supabase PostgREST</span>
              <Database className="w-4 h-4 text-[#0B2E1E]" />
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-lg font-bold text-[#111827] font-mono tabular-nums">
                {health.supabase.postgrestConnected
                  ? `Conectado (HTTP ${health.supabase.postgrestHttpStatus})`
                  : 'Falha de Conexão'}
              </span>
            </div>
            <p className="text-xs text-neutral-600 mt-1">
              Comunicação REST real com a instância PostgreSQL.
            </p>
          </div>

          <div className="p-4 rounded-lg bg-[#F4F5F4]">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-neutral-600">Supabase Auth (Frontend & Admin)</span>
              <ShieldCheck className="w-4 h-4 text-[#0B2E1E]" />
            </div>
            <div className="mt-2">
              <span className="text-lg font-bold text-[#111827]">
                {health.supabase.authAdminConnected && frontendStatus?.initialized
                  ? 'Operacional'
                  : 'Verificação Parcial'}
              </span>
            </div>
            <p className="text-xs text-neutral-600 mt-1">
              Cliente Frontend Anon + Cliente Backend Admin validados.
            </p>
          </div>

          <div className="p-4 rounded-lg bg-[#F4F5F4]">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-neutral-600">Supabase Storage Privado</span>
              <HardDrive className="w-4 h-4 text-[#0B2E1E]" />
            </div>
            <div className="mt-2">
              <span className="text-lg font-bold text-[#111827] font-mono tabular-nums">
                {health.supabase.bucketsConfiguredCount} / {REQUIRED_STORAGE_BUCKETS.length} Buckets Ativos
              </span>
            </div>
            <p className="text-xs text-neutral-600 mt-1">
              Todos configurados com acesso público desativado.
            </p>
          </div>

          <div className="p-4 rounded-lg bg-[#F4F5F4]">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-neutral-600">Tabelas PostgreSQL Remotas</span>
              <MapPin className="w-4 h-4 text-[#0B2E1E]" />
            </div>
            <div className="mt-2">
              <span className="text-lg font-bold text-[#111827] font-mono tabular-nums">
                {health.supabase.schemaReadiness.deployedTablesCount} / {health.supabase.schemaReadiness.totalPlannedTables} Tabelas
              </span>
            </div>
            <p className="text-xs text-neutral-600 mt-1">
              {health.supabase.schemaReadiness.isSchemaFullyDeployed
                ? 'Migrations implantadas no banco remoto.'
                : '7 migrations prontas para aplicação no SQL Editor.'}
            </p>
          </div>
        </div>
      </section>

      {/* Validação das Variáveis de Ambiente (Sem Expor Segredos) */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-neutral-200 rounded-xl p-6">
          <h3 className="text-base font-bold text-[#111827]">
            01. Validação de Variáveis de Ambiente (Política Zero-Segredos)
          </h3>
          <p className="text-xs text-neutral-600 mt-1">
            Verifica a disponibilidade e integridade das chaves sem jamais exibi-las na interface ou nos logs.
          </p>

          <div className="mt-4 divide-y divide-neutral-200 text-sm">
            {[
              {
                label: 'SUPABASE_URL (Backend)',
                ok: health.environment.hasSupabaseUrl && health.environment.urlValidFormat,
                detail: health.environment.urlValidFormat ? 'Formato HTTPS válido' : 'Formato inválido/ausente',
              },
              {
                label: 'SUPABASE_ANON_KEY (Backend)',
                ok: health.environment.hasSupabaseAnonKey,
                detail: health.environment.hasSupabaseAnonKey ? 'Configurada em memória ([REDACTED])' : 'Ausente',
              },
              {
                label: 'SUPABASE_SERVICE_ROLE_KEY (Exclusiva Backend)',
                ok: health.environment.hasSupabaseServiceRoleKey,
                detail: health.environment.hasSupabaseServiceRoleKey
                  ? 'Isolada no servidor Node.js ([REDACTED])'
                  : 'Ausente',
              },
              {
                label: 'VITE_SUPABASE_URL (Cliente Frontend)',
                ok: Boolean(frontendStatus?.hasViteUrl && health.environment.frontendBackendUrlMatch),
                detail: health.environment.frontendBackendUrlMatch
                  ? 'Sincronizada com o Backend'
                  : 'Divergente ou ausente',
              },
              {
                label: 'VITE_SUPABASE_ANON_KEY (Cliente Frontend)',
                ok: Boolean(frontendStatus?.hasViteAnonKey && frontendStatus?.initialized),
                detail: frontendStatus?.initialized
                  ? 'Cliente Supabase React inicializado'
                  : 'Não inicializado',
              },
            ].map((item) => (
              <div key={item.label} className="py-3 flex items-center justify-between gap-4">
                <span className="font-mono text-xs text-[#111827]">{item.label}</span>
                <div className="flex items-center gap-2 text-xs">
                  {item.ok ? (
                    <CheckCircle2 className="w-4 h-4 text-[#166534] shrink-0" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                  )}
                  <span className={item.ok ? 'text-[#0B2E1E] font-medium' : 'text-amber-700 font-medium'}>
                    {item.detail}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Simulador Oficial de Cobertura Regional (Manhuaçu/MG — Raio 100 km) */}
        <div className="bg-white border border-neutral-200 rounded-xl p-6">
          <h3 className="text-base font-bold text-[#111827]">
            02. Motor de Cobertura Regional — Base Manhuaçu/MG (Até 100 km)
          </h3>
          <p className="text-xs text-neutral-600 mt-1">
            Regra 1.2: Municípios dentro do raio de 100 km não são considerados atendidos automaticamente sem habilitação explícita.
          </p>

          <div className="mt-4">
            <label htmlFor="municipality-select" className="block text-xs font-medium text-neutral-700 mb-1.5">
              Selecionar Município para Testar Elegibilidade Geográfica no Backend
            </label>
            <select
              id="municipality-select"
              value={selectedPresetIndex}
              onChange={(e) => handleEvaluateCoverage(Number(e.target.value))}
              disabled={evaluatingCoverage}
              className="w-full px-3 py-2 text-sm bg-white border border-neutral-300 rounded-lg text-[#111827] focus:outline-none focus:ring-2 focus:ring-[#166534]"
            >
              {MUNICIPALITY_PRESETS.map((m, idx) => (
                <option key={m.name} value={idx}>
                  {m.name} — {m.note}
                </option>
              ))}
            </select>
          </div>

          {coverageResult && (
            <div className="mt-4 p-4 rounded-lg bg-[#F4F5F4] space-y-2 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-xs text-neutral-600">Distância Geodésica da Base Manhuaçu:</span>
                <span className="font-mono font-bold text-[#111827] tabular-nums">
                  {coverageResult.distanceFromBaseKm} km / máx. {coverageResult.maxRadiusKm} km
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs text-neutral-600">Dentro do Raio de 100 km:</span>
                <span className="font-mono text-xs font-semibold">
                  {coverageResult.withinRadius ? 'SIM' : 'NÃO (Excede 100 km)'}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs text-neutral-600">Município Explicitamente Habilitado:</span>
                <span className="font-mono text-xs font-semibold">
                  {coverageResult.municipalityEnabled ? 'SIM (Habilitado)' : 'NÃO (Bloqueado)'}
                </span>
              </div>
              <div className="pt-2 border-t border-neutral-200 flex items-start gap-2">
                {coverageResult.isCovered ? (
                  <CheckCircle2 className="w-4 h-4 text-[#166534] shrink-0 mt-0.5" />
                ) : (
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                )}
                <p className="text-xs font-medium text-[#111827]">{coverageResult.reason}</p>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Etapa 5 — Buckets Privados no Supabase Storage */}
      <section className="bg-white border border-neutral-200 rounded-xl p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-neutral-200">
          <div>
            <h3 className="text-base font-bold text-[#111827]">
              03. Supabase Storage — 6 Buckets Privados Obrigatórios (LGPD)
            </h3>
            <p className="text-xs text-neutral-600 mt-1">
              Documentos pessoais e comprovantes nunca ficam públicos. Acesso controlado por URLs assinadas e RLS em <code className="font-mono">storage.objects</code>.
            </p>
          </div>
          <button
            type="button"
            onClick={handleSyncBuckets}
            disabled={syncingBuckets || isRefreshing}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#0B2E1E] hover:bg-[#166534] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${syncingBuckets ? 'animate-spin' : ''}`} />
            {syncingBuckets ? 'Verificando Storage...' : 'Sincronizar Buckets no Supabase'}
          </button>
        </div>

        {bucketSyncMessage && (
          <div className="mt-4 p-3 rounded-lg bg-[#F1FDF4] text-[#0B2E1E] text-xs font-medium">
            {bucketSyncMessage}
          </div>
        )}

        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-neutral-200 text-xs text-neutral-500">
                <th className="py-2.5 pr-4 font-medium">Bucket ID</th>
                <th className="py-2.5 px-4 font-medium">Visibilidade</th>
                <th className="py-2.5 px-4 font-medium">Limite Tamanho</th>
                <th className="py-2.5 px-4 font-medium">MIME Types Permitidos</th>
                <th className="py-2.5 pl-4 font-medium text-right">Status no Supabase</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-200">
              {REQUIRED_STORAGE_BUCKETS.map((spec) => {
                const remote = health.supabase.buckets.find((b) => b.id === spec.id);
                const isVerified = remote?.status === 'verified';
                const limitMb = (spec.fileSizeLimitBytes / (1024 * 1024)).toFixed(0);
                return (
                  <tr key={spec.id} className="hover:bg-neutral-50">
                    <td className="py-3 pr-4">
                      <div className="font-mono text-xs font-semibold text-[#0B2E1E]">{spec.id}</div>
                      <div className="text-xs text-neutral-500 mt-0.5">{spec.description}</div>
                    </td>
                    <td className="py-3 px-4">
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#111827]">
                        <Lock className="w-3.5 h-3.5 text-[#166534]" />
                        Privado (public: false)
                      </span>
                    </td>
                    <td className="py-3 px-4 font-mono text-xs tabular-nums">{limitMb} MB</td>
                    <td className="py-3 px-4 font-mono text-xs text-neutral-600">
                      {spec.allowedMimeTypes.join(', ')}
                    </td>
                    <td className="py-3 pl-4 text-right">
                      {isVerified ? (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#166534]">
                          <CheckCircle2 className="w-4 h-4" />
                          Criado e Verificado
                        </span>
                      ) : (
                        <span className="text-xs font-semibold text-amber-700">Pendente</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
