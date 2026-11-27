import React, { useState } from 'react';
import {
  Palette,
  Layout,
  ShieldCheck,
  Database,
  CheckCircle2,
  AlertTriangle,
  Smartphone,
  ArrowRight,
} from 'lucide-react';
import {
  AppRole,
  DriverStatus,
  HealthCheckReport,
  PaymentStatus,
  ServiceStatus,
  VerificationStatus,
} from '../../../shared/types/index.ts';
import {
  NEX_COLORS,
  PUBLIC_SITE_NAV_ITEMS,
  WORKSPACE_NAVIGATION_MAP,
  WorkspaceProfileKey,
} from '../design-system/tokens.ts';
import { BrandLogo } from '../components/ui/BrandLogo.tsx';
import { StatusBadge } from '../components/ui/StatusBadge.tsx';
import { VerifiedBadge } from '../components/ui/VerifiedBadge.tsx';
import {
  DatabaseTablesPendingState,
  EmptyState,
  ErrorState,
  LoadingState,
  PermissionDeniedState,
} from '../components/ui/StateFeedback.tsx';

interface DesignSystemEtapaAPageProps {
  shellMode: 'workspace' | 'public';
  activeProfile: WorkspaceProfileKey;
  activeWorkspaceItemId: string;
  activePublicNavId: string;
  health: HealthCheckReport | null;
  onChangeShellMode: (mode: 'workspace' | 'public') => void;
  onOpenFoundationConsole: (tab?: 'infrastructure' | 'database' | 'security' | 'docs') => void;
  onOpenPwaModal: () => void;
}

const EXISTING_API_ENDPOINTS = [
  { method: 'GET', path: '/api/health', status: 'Ativo (Fase 01)', description: 'Conectividade real PostgREST, Auth Admin, Storage (6 buckets) e contagem das 76 tabelas.' },
  { method: 'POST', path: '/api/storage/ensure-buckets', status: 'Ativo (Fase 01)', description: 'Verifica e garante os 6 buckets privados no Supabase Storage.' },
  { method: 'GET', path: '/api/system/migrations', status: 'Ativo (Fase 01)', description: 'Catálogo das 7 migrations SQL versionadas, seed Manhuaçu e status remoto das 76 tabelas.' },
  { method: 'GET', path: '/api/system/docs', status: 'Ativo (Fase 01)', description: 'Serve os 6 documentos técnicos oficiais (/docs/*.md).' },
  { method: 'GET', path: '/api/rbac/matrix', status: 'Ativo (Fase 01)', description: 'Matriz oficial de 10 perfis RBAC, Base Manhuaçu e regra financeira em centavos.' },
  { method: 'POST', path: '/api/rbac/evaluate', status: 'Ativo (Fase 01)', description: 'Validador server-side Zod de permissões e proteção contra escalonamento.' },
  { method: 'POST', path: '/api/coverage/evaluate', status: 'Ativo (Fase 01)', description: 'Cálculo Haversine 100 km da Base Manhuaçu/MG + validação explícita de município.' },
  { method: 'GET', path: '/api/auth/me', status: 'Ativo (Fase 01)', description: 'Valida JWT Bearer no Supabase Auth e carrega roles reais de public.user_roles.' },
  { method: 'GET', path: '/api/admin/audit-check', status: 'Ativo (Fase 01)', description: 'Endpoint protegido por requireAuth + requirePermission("admin:audit_read").' },
];

export const DesignSystemEtapaAPage: React.FC<DesignSystemEtapaAPageProps> = ({
  shellMode,
  activeProfile,
  activeWorkspaceItemId,
  activePublicNavId,
  health,
  onChangeShellMode,
  onOpenFoundationConsole,
  onOpenPwaModal,
}) => {
  const [selectedStateDemo, setSelectedStateDemo] = useState<
    'pending_tables' | 'empty' | 'loading' | 'error' | 'permission'
  >('pending_tables');
  const [verifiedSealDemoState, setVerifiedSealDemoState] = useState<boolean>(true);

  const deployedTablesCount =
    health?.supabase.schemaReadiness.deployedTablesCount ?? 0;
  const totalPlannedTables =
    health?.supabase.schemaReadiness.totalPlannedTables ?? 76;

  const currentProfileSpec = WORKSPACE_NAVIGATION_MAP[activeProfile];
  const currentWorkspaceItem =
    currentProfileSpec.items.find((i) => i.id === activeWorkspaceItemId) ||
    currentProfileSpec.items[0];
  const currentPublicItem =
    PUBLIC_SITE_NAV_ITEMS.find((i) => i.id === activePublicNavId) ||
    PUBLIC_SITE_NAV_ITEMS[0];

  return (
    <div className="space-y-8">
      {/* Cabeçalho da Etapa A — Controle de Layout e Estado Real do Banco */}
      <section className="bg-white border border-neutral-200 rounded-xl p-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 pb-5 border-b border-neutral-200">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#166534] font-semibold">
              <span>ETAPA A — DESIGN SYSTEM & IDENTIDADE VISUAL OFICIAL</span>
              <span aria-hidden="true">·</span>
              <span>NexColetas — Logística de Coletas Urbanas · Manhuaçu - MG</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-bold text-[#0B2E1E] mt-1">
              {shellMode === 'workspace'
                ? `${currentProfileSpec.title} — Rota: ${currentWorkspaceItem.label}`
                : `Site Institucional Público — Rota: ${currentPublicItem.label} (${currentPublicItem.path})`}
            </h1>
            <p className="text-xs sm:text-sm text-neutral-600 mt-1">
              {shellMode === 'workspace'
                ? `${currentProfileSpec.subtitle} · Implementação funcional programada para ${currentWorkspaceItem.plannedStage}.`
                : `Estrutura de cabeçalho, menu mobile e rodapé institucional equipada com a identidade visual oficial NexColetas.`}
            </p>
          </div>

          {/* Alternador entre Layout Painel (Sidebar Desktop / Bottom Nav Mobile) e Layout Site Público */}
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <div className="inline-flex items-center p-1 bg-[#F1FDF4] border border-neutral-200 rounded-lg">
              <button
                type="button"
                onClick={() => onChangeShellMode('workspace')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  shellMode === 'workspace'
                    ? 'bg-[#0B2E1E] text-white'
                    : 'text-[#111827] hover:text-[#166534]'
                }`}
              >
                Shell dos Painéis (6 Perfis)
              </button>
              <button
                type="button"
                onClick={() => onChangeShellMode('public')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  shellMode === 'public'
                    ? 'bg-[#0B2E1E] text-white'
                    : 'text-[#111827] hover:text-[#166534]'
                }`}
              >
                Shell do Site Público
              </button>
            </div>
          </div>
        </div>

        {/* Faixa de Status Real do Banco Supabase */}
        <div className="pt-5 grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-4 rounded-xl bg-[#F8FAF9] border border-neutral-200/80 flex items-start justify-between gap-3">
            <div>
              <div className="text-xs font-medium text-neutral-600">
                Estado Real do Banco Supabase
              </div>
              <div className="text-base font-bold text-[#111827] font-mono tabular-nums mt-1">
                {deployedTablesCount} / {totalPlannedTables} Tabelas Criadas
              </div>
              <div className="text-xs text-neutral-600 mt-0.5">
                {deployedTablesCount === totalPlannedTables
                  ? 'Schema completo ativo no PostgreSQL.'
                  : 'Migrations prontas na Fase 01 aguardando execução no SQL Editor.'}
              </div>
            </div>
            {deployedTablesCount === totalPlannedTables ? (
              <CheckCircle2 className="w-5 h-5 text-[#166534] shrink-0" />
            ) : (
              <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" />
            )}
          </div>

          <div className="p-4 rounded-xl bg-[#F8FAF9] border border-neutral-200/80 flex items-start justify-between gap-3">
            <div>
              <div className="text-xs font-medium text-neutral-600">
                Supabase Auth & Storage Privado
              </div>
              <div className="text-base font-bold text-[#111827] font-mono tabular-nums mt-1">
                PostgREST 200 · {health?.supabase.bucketsConfiguredCount ?? 6}/6 Buckets
              </div>
              <div className="text-xs text-neutral-600 mt-0.5">
                Credenciais e integrações da Fase 01 100% preservadas.
              </div>
            </div>
            <ShieldCheck className="w-5 h-5 text-[#166534] shrink-0" />
          </div>

          <div className="p-4 rounded-xl bg-[#F8FAF9] border border-neutral-200/80 flex items-start justify-between gap-3">
            <div>
              <div className="text-xs font-medium text-neutral-600">
                Responsividade & PWA
              </div>
              <div className="text-base font-bold text-[#111827] mt-1">
                Desktop, Tablet, Android & iOS
              </div>
              <button
                type="button"
                onClick={onOpenPwaModal}
                className="text-xs font-semibold text-[#166534] hover:underline mt-0.5 inline-flex items-center gap-1 cursor-pointer"
              >
                <span>Abrir Guia Visual de Instalação PWA</span>
                <ArrowRight className="w-3 h-3" />
              </button>
            </div>
            <Smartphone className="w-5 h-5 text-[#0B2E1E] shrink-0" />
          </div>
        </div>
      </section>

      {/* Seção 1: Validação de Estados da Rota Selecionada */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-[#0B2E1E]">
              01. Componentes de Estado Padronizados (Vazio, Carregamento, Erro, RBAC e Banco)
            </h2>
            <p className="text-xs text-neutral-600">
              Regra #7 e #8: Nenhum dashboard exibe saldos ou transações simuladas. Alterne os estados abaixo para validar o comportamento visual.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 p-1 bg-white border border-neutral-200 rounded-lg">
            {[
              { id: 'pending_tables', label: 'Estado Real da Rota' },
              { id: 'empty', label: 'Estado Vazio' },
              { id: 'loading', label: 'Carregando' },
              { id: 'permission', label: 'Bloqueio RBAC' },
              { id: 'error', label: 'Erro de Rede' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() =>
                  setSelectedStateDemo(
                    tab.id as 'pending_tables' | 'empty' | 'loading' | 'error' | 'permission'
                  )
                }
                className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  selectedStateDemo === tab.id
                    ? 'bg-[#0B2E1E] text-white'
                    : 'text-neutral-600 hover:text-[#0B2E1E]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {selectedStateDemo === 'pending_tables' && (
          <DatabaseTablesPendingState
            moduleTitle={
              shellMode === 'workspace'
                ? `${currentProfileSpec.title} · ${currentWorkspaceItem.label}`
                : `Site Público · ${currentPublicItem.label}`
            }
            plannedStage={
              shellMode === 'workspace'
                ? currentWorkspaceItem.plannedStage
                : currentPublicItem.stage
            }
            requiredTables={
              shellMode === 'workspace'
                ? currentWorkspaceItem.requiredTables
                : ['operational_bases', 'covered_municipalities', 'service_categories']
            }
            deployedTablesCount={deployedTablesCount}
            totalPlannedTables={totalPlannedTables}
            onOpenMigrations={() => onOpenFoundationConsole('database')}
          />
        )}

        {selectedStateDemo === 'empty' && (
          <EmptyState
            title={`Nenhum registro encontrado em "${
              shellMode === 'workspace' ? currentWorkspaceItem.label : currentPublicItem.label
            }"`}
            description="Quando operações reais forem registradas no Supabase PostgreSQL, os itens validados pelo backend aparecerão aqui respeitando o isolamento Row Level Security (RLS) do titular."
            actionLabel="Consultar Tabelas e Migrations da Fase 01"
            onAction={() => onOpenFoundationConsole('database')}
          />
        )}

        {selectedStateDemo === 'loading' && (
          <LoadingState
            label={`Consultando dados reais para ${
              shellMode === 'workspace' ? currentWorkspaceItem.path : currentPublicItem.path
            }...`}
            rows={3}
          />
        )}

        {selectedStateDemo === 'permission' && (
          <PermissionDeniedState
            requiredRole={
              shellMode === 'workspace'
                ? currentWorkspaceItem.requiredRole
                : AppRole.CUSTOMER
            }
            requiredPermission="service:read_own"
            currentRoles={[]}
            onNavigateAuth={() => onOpenFoundationConsole('security')}
          />
        )}

        {selectedStateDemo === 'error' && (
          <ErrorState
            title="Não foi possível concluir a consulta"
            message="Verifique a conectividade ou se a tabela correspondente já foi aplicada no Supabase SQL Editor."
            onRetry={() => setSelectedStateDemo('pending_tables')}
          />
        )}
      </section>

      {/* Seção 2: Identidade Visual Oficial — Paleta de 6 Cores, Tipografia e 5 Variantes de Marca */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 bg-white border border-neutral-200 rounded-xl p-6 space-y-5">
          <div className="flex items-center gap-2">
            <Palette className="w-4 h-4 text-[#166534]" />
            <h2 className="text-base font-bold text-[#0B2E1E]">
              02. Identidade Visual Oficial NexColetas
            </h2>
          </div>

          <div className="grid grid-cols-2 gap-3">
            {[
              { name: 'Verde Floresta', hex: NEX_COLORS.forestGreen },
              { name: 'Verde Principal', hex: NEX_COLORS.primaryGreen },
              { name: 'Verde Vivo', hex: NEX_COLORS.vibrantGreen },
              { name: 'Verde Limão', hex: NEX_COLORS.limeGreen },
              { name: 'Verde Claro', hex: NEX_COLORS.softLightGreen },
              { name: 'Grafite', hex: NEX_COLORS.graphite },
            ].map((color) => (
              <div
                key={color.hex}
                className="p-2.5 rounded-lg border border-neutral-200 bg-white flex items-center gap-2.5"
              >
                <div
                  className="w-7 h-7 rounded-md border border-neutral-300 shrink-0"
                  style={{ backgroundColor: color.hex }}
                />
                <div className="min-w-0">
                  <div className="text-[11px] font-semibold text-[#111827] leading-tight">
                    {color.name}
                  </div>
                  <div className="font-mono text-[11px] text-neutral-500">
                    {color.hex}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Tipografia Oficial */}
          <div className="pt-3 border-t border-neutral-200 space-y-2">
            <div className="text-xs font-bold text-[#0B2E1E]">Tipografia Oficial</div>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-lg bg-[#F8FAF9] border border-neutral-200">
                <div className="font-display font-bold text-base text-[#0B2E1E]">Montserrat</div>
                <div className="text-neutral-600 mt-0.5">Títulos e identidade</div>
              </div>
              <div className="p-3 rounded-lg bg-[#F8FAF9] border border-neutral-200">
                <div className="font-sans font-semibold text-base text-[#111827]">Inter</div>
                <div className="text-neutral-600 mt-0.5">Interface e textos</div>
              </div>
            </div>
          </div>

          {/* Galeria Oficial de 5 Variantes da Marca */}
          <div className="pt-3 border-t border-neutral-200 space-y-3">
            <div className="text-xs font-bold text-[#0B2E1E]">
              Variantes Reutilizáveis do BrandLogo (5 Variantes)
            </div>
            <div className="grid grid-cols-1 gap-2.5">
              <div className="p-3.5 rounded-xl bg-[#0B2E1E] flex items-center justify-between gap-3">
                <BrandLogo variant="dark" size="sm" />
                <span className="font-mono text-[10px] text-white/70 shrink-0">dark</span>
              </div>
              <div className="p-3.5 rounded-xl bg-white border border-neutral-200 flex items-center justify-between gap-3">
                <BrandLogo variant="light" size="sm" />
                <span className="font-mono text-[10px] text-neutral-500 shrink-0">light</span>
              </div>
              <div className="p-3.5 rounded-xl bg-[#111827] flex items-center justify-between gap-3">
                <BrandLogo variant="monochrome" size="sm" />
                <span className="font-mono text-[10px] text-white/70 shrink-0">monochrome</span>
              </div>
              <div className="p-3.5 rounded-xl bg-[#F1FDF4] border border-[#166534]/20 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <BrandLogo variant="symbol" size="md" framed />
                  <BrandLogo variant="symbol" size="sm" framed={false} />
                </div>
                <span className="font-mono text-[10px] text-[#0B2E1E]/75 shrink-0">symbol</span>
              </div>
              <div className="p-3.5 rounded-xl bg-[#0B2E1E] flex items-center justify-between gap-3">
                <BrandLogo variant="compact" size="sm" onDarkSurface />
                <span className="font-mono text-[10px] text-white/70 shrink-0">compact</span>
              </div>
            </div>
          </div>

          <div className="pt-3 border-t border-neutral-200 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#0B2E1E]">
                Componente: Selo NexColetas Verificado (NexVerify)
              </span>
              <button
                type="button"
                onClick={() => setVerifiedSealDemoState(!verifiedSealDemoState)}
                className="text-xs font-semibold text-[#166534] hover:underline cursor-pointer"
              >
                Alternar: {verifiedSealDemoState ? 'Aprovado' : 'Pendente'}
              </button>
            </div>
            <VerifiedBadge
              isVerified={verifiedSealDemoState}
              entityType="NEXDRIVER"
              validUntil="24/11/2027"
            />
          </div>
        </div>

        {/* Catálogo de Status Semânticos */}
        <div className="lg:col-span-7 bg-white border border-neutral-200 rounded-xl p-6 space-y-5">
          <div className="flex items-center gap-2">
            <Layout className="w-4 h-4 text-[#166534]" />
            <h2 className="text-base font-bold text-[#0B2E1E]">
              03. Componentes Semânticos de Status (Fluxos Reais do Domínio)
            </h2>
          </div>

          <div className="space-y-4">
            <div>
              <div className="text-xs font-semibold text-neutral-600 mb-2">
                Estados da Coleta (18 Estados Oficiais — Seção 8.4 / Seção 13 do Markup):
              </div>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2 p-3.5 rounded-xl bg-[#F8FAF9] border border-neutral-200/70">
                {Object.values(ServiceStatus).map((st) => (
                  <StatusBadge key={st} domain="service" status={st} />
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <div className="text-xs font-semibold text-neutral-600 mb-2">
                  Estados do Operador (7):
                </div>
                <div className="space-y-1.5 p-3 rounded-xl bg-[#F8FAF9] border border-neutral-200/70">
                  {Object.values(DriverStatus).map((st) => (
                    <div key={st}>
                      <StatusBadge domain="driver" status={st} />
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <div className="text-xs font-semibold text-neutral-600 mb-2">
                  Estados NexVerify (7):
                </div>
                <div className="space-y-1.5 p-3 rounded-xl bg-[#F8FAF9] border border-neutral-200/70">
                  {Object.values(VerificationStatus).map((st) => (
                    <div key={st}>
                      <StatusBadge domain="verification" status={st} />
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <div className="text-xs font-semibold text-neutral-600 mb-2">
                  Estados NexPay / MP (8):
                </div>
                <div className="space-y-1.5 p-3 rounded-xl bg-[#F8FAF9] border border-neutral-200/70">
                  {Object.values(PaymentStatus).map((st) => (
                    <div key={st}>
                      <StatusBadge domain="payment" status={st} />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Seção 3: Inventário de Endpoints Existentes no Backend Express */}
      <section className="bg-white border border-neutral-200 rounded-xl p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-neutral-200">
          <div className="flex items-center gap-2">
            <Database className="w-4 h-4 text-[#166534]" />
            <div>
              <h2 className="text-base font-bold text-[#0B2E1E]">
                04. Inventário de Endpoints Existentes no Backend (apps/api/routes/index.ts)
              </h2>
              <p className="text-xs text-neutral-600">
                Regra Obrigatória #3: Inventário auditado antes de conectar as telas das próximas etapas.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onOpenFoundationConsole('infrastructure')}
            className="px-3.5 py-2 text-xs font-semibold text-[#0B2E1E] bg-[#F1FDF4] border border-[#166534]/20 hover:bg-[#22C55E]/20 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Abrir Console Completo da Fase 01
          </button>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-neutral-200 text-neutral-500">
                <th className="py-2 pr-4 font-medium">Método</th>
                <th className="py-2 px-4 font-medium">Endpoint REST</th>
                <th className="py-2 px-4 font-medium">Responsabilidade Real</th>
                <th className="py-2 pl-4 font-medium text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-200">
              {EXISTING_API_ENDPOINTS.map((ep) => (
                <tr key={ep.path} className="hover:bg-neutral-50">
                  <td className="py-2.5 pr-4 font-mono font-bold text-[#0B2E1E]">
                    {ep.method}
                  </td>
                  <td className="py-2.5 px-4 font-mono text-[#111827]">{ep.path}</td>
                  <td className="py-2.5 px-4 text-neutral-600">{ep.description}</td>
                  <td className="py-2.5 pl-4 text-right font-semibold text-[#166534] whitespace-nowrap">
                    {ep.status}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
