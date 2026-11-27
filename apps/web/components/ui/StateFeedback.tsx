import React from 'react';
import {
  Inbox,
  AlertCircle,
  Lock,
  Database,
  RefreshCw,
  ArrowRight,
} from 'lucide-react';
import { AppRole } from '../../../../shared/types/index.ts';

interface EmptyStateProps {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  title,
  description,
  actionLabel,
  onAction,
}) => (
  <div className="bg-white border border-neutral-200 rounded-xl p-8 text-center">
    <div className="w-11 h-11 rounded-xl bg-[#F8FAF9] text-[#0B2E1E] flex items-center justify-center mx-auto">
      <Inbox className="w-5 h-5" />
    </div>
    <h3 className="text-sm font-bold text-[#111827] mt-3">{title}</h3>
    <p className="text-xs text-neutral-600 mt-1 max-w-md mx-auto leading-relaxed">
      {description}
    </p>
    {actionLabel && onAction && (
      <button
        type="button"
        onClick={onAction}
        className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#0B2E1E] hover:bg-[#166534] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
      >
        <span>{actionLabel}</span>
        <ArrowRight className="w-3.5 h-3.5" />
      </button>
    )}
  </div>
);

interface LoadingStateProps {
  label?: string;
  rows?: number;
}

export const LoadingState: React.FC<LoadingStateProps> = ({
  label = 'Sincronizando dados reais com o backend e Supabase...',
  rows = 3,
}) => (
  <div className="bg-white border border-neutral-200 rounded-xl p-6 space-y-4">
    <div className="flex items-center gap-2 text-xs font-medium text-[#0B2E1E]">
      <RefreshCw className="w-3.5 h-3.5 animate-spin text-[#166534]" />
      <span>{label}</span>
    </div>
    <div className="space-y-2.5">
      {Array.from({ length: rows }).map((_, i) => (
        <div
          key={i}
          className="h-10 rounded-lg bg-[#F8FAF9] animate-pulse"
        />
      ))}
    </div>
  </div>
);

interface ErrorStateProps {
  title?: string;
  message: string;
  onRetry?: () => void;
}

export const ErrorState: React.FC<ErrorStateProps> = ({
  title = 'Falha ao carregar informações',
  message,
  onRetry,
}) => (
  <div className="bg-white border border-red-200 rounded-xl p-6">
    <div className="flex items-start gap-3">
      <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
      <div className="flex-1">
        <h3 className="text-sm font-bold text-[#111827]">{title}</h3>
        <p className="text-xs text-neutral-600 mt-1">{message}</p>
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="mt-3 inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-[#0B2E1E] bg-[#F1FDF4] hover:bg-[#22C55E]/30 rounded-lg transition-colors cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Tentar novamente</span>
          </button>
        )}
      </div>
    </div>
  </div>
);

interface PermissionDeniedStateProps {
  requiredRole: AppRole;
  requiredPermission?: string;
  currentRoles?: AppRole[];
  onNavigateAuth?: () => void;
}

export const PermissionDeniedState: React.FC<PermissionDeniedStateProps> = ({
  requiredRole,
  requiredPermission,
  currentRoles = [],
  onNavigateAuth,
}) => (
  <div className="bg-white border border-neutral-200 rounded-xl p-6">
    <div className="flex items-start gap-3.5">
      <div className="w-10 h-10 rounded-xl bg-[#F8FAF9] text-[#0B2E1E] flex items-center justify-center shrink-0">
        <Lock className="w-5 h-5" />
      </div>
      <div className="flex-1">
        <div className="text-xs font-semibold text-[#166534]">
          Proteção RBAC & RLS Ativa
        </div>
        <h3 className="text-sm font-bold text-[#111827] mt-0.5">
          Acesso restrito ao perfil {requiredRole}
        </h3>
        <p className="text-xs text-neutral-600 mt-1 leading-relaxed">
          Esta área exige autenticação válida no Supabase Auth com o papel{' '}
          <code className="font-mono font-semibold text-[#0B2E1E]">{requiredRole}</code>
          {requiredPermission ? (
            <>
              {' '}e permissão <code className="font-mono">{requiredPermission}</code>
            </>
          ) : null}
          . Nenhum usuário pode elevar permissões pelo frontend.
        </p>
        <div className="mt-2.5 flex flex-wrap items-center gap-3 text-xs text-neutral-500 font-mono">
          <span>
            Perfis atuais na sessão:{' '}
            {currentRoles.length > 0 ? currentRoles.join(', ') : 'Nenhuma sessão autenticada'}
          </span>
        </div>
        {onNavigateAuth && (
          <button
            type="button"
            onClick={onNavigateAuth}
            className="mt-3 inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#0B2E1E] hover:bg-[#166534] rounded-lg transition-colors cursor-pointer"
          >
            <span>Testar Autenticação & RBAC</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
    </div>
  </div>
);

interface DatabaseTablesPendingStateProps {
  moduleTitle: string;
  plannedStage: string;
  requiredTables: string[];
  deployedTablesCount: number;
  totalPlannedTables: number;
  onOpenMigrations: () => void;
}

export const DatabaseTablesPendingState: React.FC<DatabaseTablesPendingStateProps> = ({
  moduleTitle,
  plannedStage,
  requiredTables,
  deployedTablesCount,
  totalPlannedTables,
  onOpenMigrations,
}) => (
  <div className="bg-white border border-neutral-200 rounded-xl p-6">
    <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 pb-4 border-b border-neutral-200">
      <div className="flex items-start gap-3">
        <div className="w-10 h-10 rounded-xl bg-[#F1FDF4] text-[#0B2E1E] flex items-center justify-center shrink-0">
          <Database className="w-5 h-5" />
        </div>
        <div>
          <div className="flex items-center gap-2 text-xs text-[#166534] font-semibold">
            <span>Estado Real do Banco Supabase</span>
            <span aria-hidden="true">·</span>
            <span>Implementação Funcional Programada: {plannedStage}</span>
          </div>
          <h3 className="text-base font-bold text-[#111827] mt-0.5">
            {moduleTitle} — Estrutura de Navegação Validada (ETAPA A)
          </h3>
        </div>
      </div>

      <button
        type="button"
        onClick={onOpenMigrations}
        className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#0B2E1E] hover:bg-[#166534] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
      >
        <span>Inspecionar Migrations SQL ({deployedTablesCount}/{totalPlannedTables} Tabelas)</span>
        <ArrowRight className="w-3.5 h-3.5" />
      </button>
    </div>

    <div className="pt-4 space-y-3 text-xs text-neutral-600">
      <p className="leading-relaxed">
        Conforme as regras inegociáveis da NexColetas 2.0, esta tela <strong>não exibe saldos, coletas ou transações fictícias</strong>. A interface operacional completa deste módulo será conectada na <strong>{plannedStage}</strong> diretamente às tabelas reais abaixo:
      </p>
      <div className="flex flex-wrap items-center gap-2 font-mono text-xs text-[#0B2E1E]">
        {requiredTables.map((tbl, idx) => (
          <React.Fragment key={tbl}>
            <span className="font-semibold">public.{tbl}</span>
            {idx < requiredTables.length - 1 && (
              <span aria-hidden="true" className="text-neutral-400">
                ·
              </span>
            )}
          </React.Fragment>
        ))}
      </div>
    </div>
  </div>
);
