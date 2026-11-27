import React, { useState } from 'react';
import { Copy, Check, FileCode, Search, CheckCircle2, Clock } from 'lucide-react';
import { MigrationFileSpec, PlannedTableSpec } from '../../../shared/types/index.ts';

interface DatabaseMigrationsViewProps {
  migrationsData: {
    migrations: MigrationFileSpec[];
    seedSql: string;
    consolidatedSql: string;
    tables: PlannedTableSpec[];
    summary: {
      totalMigrations: number;
      totalPlannedTables: number;
      deployedTablesCount: number;
      isSchemaFullyDeployed: boolean;
    };
  } | null;
}

export const DatabaseMigrationsView: React.FC<DatabaseMigrationsViewProps> = ({
  migrationsData,
}) => {
  const [selectedMigrationId, setSelectedMigrationId] = useState<string>('0001');
  const [selectedModuleFilter, setSelectedModuleFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  if (!migrationsData) {
    return (
      <div className="bg-white border border-neutral-200 rounded-xl p-8 text-center">
        <p className="text-sm text-neutral-600">Carregando catálogo de migrations e tabelas planejadas...</p>
      </div>
    );
  }

  const { migrations, seedSql, consolidatedSql, tables, summary } = migrationsData;

  const moduleGroups = Array.from(new Set(tables.map((t) => t.moduleGroup)));

  const filteredTables = tables.filter((t) => {
    const matchesGroup = selectedModuleFilter === 'ALL' || t.moduleGroup === selectedModuleFilter;
    const matchesSearch =
      searchQuery.trim() === '' ||
      t.tableName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.description.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesGroup && matchesSearch;
  });

  const activeMigration =
    selectedMigrationId === 'SEED'
      ? {
          id: 'SEED',
          filename: 'supabase/seed/0001_manhuacu_operational_base.sql',
          title: 'Seed 0001 — Base Operacional Manhuaçu/MG e Parâmetros Iniciais',
          description:
            'Insere idempotentemente a Base de Manhuaçu (-20.2572, -42.0336), municípios habilitados, categorias de coleta, departamentos NexSupport e versão inicial de preços.',
          tablesCreated: [],
          sqlContent: seedSql,
        }
      : migrations.find((m) => m.id === selectedMigrationId) || migrations[0];

  const handleCopySql = async (sqlText: string, key: string) => {
    try {
      await navigator.clipboard.writeText(sqlText);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 2500);
    } catch {
      // Fallback caso clipboard não esteja disponível
    }
  };

  return (
    <div className="space-y-8">
      {/* Cabeçalho das Migrations Versionadas */}
      <section className="bg-white border border-neutral-200 rounded-xl p-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 pb-6 border-b border-neutral-200">
          <div>
            <div className="text-xs text-[#166534] font-medium">
              Etapa 3 · Planejamento Completo do Banco de Dados e Migrations SQL Versionadas
            </div>
            <h2 className="text-xl font-bold text-[#111827] mt-1">
              Migrations SQL Não-Destrutivas ({summary.totalMigrations} Arquivos + Seed Manhuaçu)
            </h2>
            <p className="text-sm text-neutral-600 mt-1">
              Todas as {summary.totalPlannedTables} tabelas utilizam <code className="font-mono text-xs">CREATE TABLE IF NOT EXISTS</code> e valores financeiros em centavos inteiros (<code className="font-mono text-xs">BIGINT</code>), sem risco de apagar dados existentes.
            </p>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => handleCopySql(consolidatedSql, 'CONSOLIDATED')}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-[#0B2E1E] hover:bg-[#166534] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {copiedKey === 'CONSOLIDATED' ? (
                <>
                  <Check className="w-4 h-4" />
                  SQL Consolidado Copiado!
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4" />
                  Copiar SQL Consolidado para Supabase SQL Editor
                </>
              )}
            </button>
          </div>
        </div>

        {/* Seletor de Migration + Visualizador SQL */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-6">
          <div className="lg:col-span-5 space-y-2">
            {migrations.map((m) => {
              const isSelected = selectedMigrationId === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setSelectedMigrationId(m.id)}
                  className={`w-full text-left p-3.5 rounded-lg border transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-[#F1FDF4] border-[#166534] text-[#0B2E1E]'
                      : 'bg-white border-neutral-200 hover:bg-neutral-50 text-[#111827]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-semibold">{m.filename}</span>
                    <span className="font-mono text-xs text-neutral-500 tabular-nums">
                      {m.tablesCreated.length > 0 ? `${m.tablesCreated.length} tabelas` : ' Políticas / Enums'}
                    </span>
                  </div>
                  <div className="text-xs font-semibold mt-1">{m.title}</div>
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => setSelectedMigrationId('SEED')}
              className={`w-full text-left p-3.5 rounded-lg border transition-colors cursor-pointer ${
                selectedMigrationId === 'SEED'
                  ? 'bg-[#F1FDF4] border-[#166534] text-[#0B2E1E]'
                  : 'bg-white border-neutral-200 hover:bg-neutral-50 text-[#111827]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-xs font-semibold">0001_manhuacu_operational_base.sql</span>
                <span className="font-mono text-xs text-neutral-500">Seed Regional</span>
              </div>
              <div className="text-xs font-semibold mt-1">
                Seed 0001 — Base Operacional de Manhuaçu/MG e Categorias
              </div>
            </button>
          </div>

          <div className="lg:col-span-7 flex flex-col bg-[#111827] text-neutral-100 rounded-xl overflow-hidden">
            <div className="flex items-center justify-between px-4 py-3 bg-neutral-900 border-b border-neutral-800">
              <div className="flex items-center gap-2">
                <FileCode className="w-4 h-4 text-[#22C55E]" />
                <span className="font-mono text-xs font-medium text-white">
                  {activeMigration?.filename}
                </span>
              </div>
              <button
                type="button"
                onClick={() => handleCopySql(activeMigration?.sqlContent || '', activeMigration?.id || '')}
                className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium text-neutral-200 bg-neutral-800 hover:bg-neutral-700 rounded-md transition-colors cursor-pointer"
              >
                {copiedKey === activeMigration?.id ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[#22C55E]" />
                    Copiado
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    Copiar Arquivo SQL
                  </>
                )}
              </button>
            </div>
            <div className="px-4 py-2.5 bg-neutral-800/70 text-xs text-neutral-300 border-b border-neutral-800">
              {activeMigration?.description}
            </div>
            <pre className="p-4 text-xs font-mono text-neutral-200 overflow-x-auto max-h-[420px] overflow-y-auto leading-relaxed">
              <code>{activeMigration?.sqlContent}</code>
            </pre>
          </div>
        </div>
      </section>

      {/* Catálogo Completo das 66 Tabelas Planejadas e Políticas RLS */}
      <section className="bg-white border border-neutral-200 rounded-xl p-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 pb-4 border-b border-neutral-200">
          <div>
            <h3 className="text-base font-bold text-[#111827]">
              Catálogo Oficial de Tabelas e Políticas RLS ({filteredTables.length} de {tables.length} exibidas)
            </h3>
            <p className="text-xs text-neutral-600 mt-1">
              Mapeamento completo contemplando Usuários, Clientes, NexDriver, Empresas B2B, Coletas, NexDispatch, NexVerify, NexPay, NexPartners, NexSupport e Administração.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <div className="relative">
              <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar tabela ou descrição..."
                aria-label="Buscar tabela ou descrição"
                className="pl-9 pr-3 py-1.5 text-xs bg-white border border-neutral-300 rounded-lg text-[#111827] focus:outline-none focus:ring-2 focus:ring-[#166534]"
              />
            </div>

            <select
              aria-label="Filtrar por módulo"
              value={selectedModuleFilter}
              onChange={(e) => setSelectedModuleFilter(e.target.value)}
              className="px-3 py-1.5 text-xs bg-white border border-neutral-300 rounded-lg text-[#111827] focus:outline-none focus:ring-2 focus:ring-[#166534]"
            >
              <option value="ALL">Todos os Módulos ({tables.length})</option>
              {moduleGroups.map((group) => (
                <option key={group} value={group}>
                  {group}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-neutral-200 text-xs text-neutral-500">
                <th className="py-2.5 pr-4 font-medium">Tabela PostgreSQL</th>
                <th className="py-2.5 px-4 font-medium">Módulo</th>
                <th className="py-2.5 px-4 font-medium">Finalidade & Regra de Domínio</th>
                <th className="py-2.5 px-4 font-medium">Política RLS (Row Level Security)</th>
                <th className="py-2.5 pl-4 font-medium text-right">Status Remoto</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-200">
              {filteredTables.map((t) => (
                <tr key={t.tableName} className="hover:bg-neutral-50">
                  <td className="py-2.5 pr-4 font-mono text-xs font-semibold text-[#0B2E1E]">
                    public.{t.tableName}
                  </td>
                  <td className="py-2.5 px-4 text-xs text-neutral-700 whitespace-nowrap">
                    {t.moduleGroup}
                  </td>
                  <td className="py-2.5 px-4 text-xs text-neutral-600">{t.description}</td>
                  <td className="py-2.5 px-4 text-xs text-neutral-600">{t.rlsPolicySummary}</td>
                  <td className="py-2.5 pl-4 text-right whitespace-nowrap">
                    {t.existsInRemote ? (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#166534]">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Ativa no Banco
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-xs text-neutral-600 font-mono">
                        <Clock className="w-3.5 h-3.5 text-amber-600" />
                        Pronta ({t.migrationFile.slice(0, 4)})
                      </span>
                    )}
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
