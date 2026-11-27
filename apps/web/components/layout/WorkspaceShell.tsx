import React, { useState } from 'react';
import {
  Menu,
  X,
  Database,
  Globe,
  Download,
  ChevronRight,
  ShieldCheck,
} from 'lucide-react';
import { BrandLogo } from '../ui/BrandLogo.tsx';
import {
  WORKSPACE_NAVIGATION_MAP,
  WorkspaceProfileKey,
} from '../../design-system/tokens.ts';

interface WorkspaceShellProps {
  activeProfile: WorkspaceProfileKey;
  activeItemId: string;
  onChangeProfile: (profile: WorkspaceProfileKey) => void;
  onSelectItem: (itemId: string) => void;
  onSwitchToPublicSite: () => void;
  onOpenFoundationConsole: () => void;
  onOpenPwaModal: () => void;
  deployedTablesCount: number;
  totalPlannedTables: number;
  children: React.ReactNode;
}

const PROFILE_OPTIONS: Array<{ key: WorkspaceProfileKey; shortLabel: string }> = [
  { key: 'cliente', shortLabel: 'Painel Cliente' },
  { key: 'operador', shortLabel: 'NexDriver (Operador)' },
  { key: 'empresa', shortLabel: 'Empresa B2B' },
  { key: 'afiliado', shortLabel: 'NexPartners (Afiliado)' },
  { key: 'suporte', shortLabel: 'NexSupport' },
  { key: 'admin', shortLabel: 'NexColetas Control' },
];

/**
 * Shell Responsivo de Painéis Operacionais (ETAPA A)
 * - Desktop (>= 1024px): Sidebar lateral fixa em #0B2E1E (268px) + Topbar com breadcrumb.
 * - Mobile (< 1024px): Topbar compacta + Drawer + Bottom Navigation Bar adaptada ao toque.
 */
export const WorkspaceShell: React.FC<WorkspaceShellProps> = ({
  activeProfile,
  activeItemId,
  onChangeProfile,
  onSelectItem,
  onSwitchToPublicSite,
  onOpenFoundationConsole,
  onOpenPwaModal,
  deployedTablesCount,
  totalPlannedTables,
  children,
}) => {
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

  const profileSpec = WORKSPACE_NAVIGATION_MAP[activeProfile];
  const activeItem =
    profileSpec.items.find((i) => i.id === activeItemId) || profileSpec.items[0];
  const mobileBottomItems = profileSpec.items
    .filter((i) => i.mobileBottomNav)
    .slice(0, 5);

  return (
    <div className="min-h-screen flex bg-[#F8FAF9] text-[#111827]">
      {/* SIDEBAR DESKTOP (Fixa em Verde Floresta #0B2E1E) */}
      <aside className="hidden lg:flex lg:flex-col w-68 bg-[#0B2E1E] text-white shrink-0 border-r border-[#166534]/40">
        <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between">
          <BrandLogo variant="dark" size="sm" />
        </div>

        {/* Seletor de Perfil do Ecossistema (Para inspeção estrutural na Etapa A) */}
        <div className="px-4 py-3.5 border-b border-white/10 bg-black/15">
          <label
            htmlFor="sidebar-profile-select"
            className="block text-[11px] font-semibold text-[#84CC16] mb-1.5"
          >
            Ambiente / Perfil em Inspeção (Etapa A)
          </label>
          <select
            id="sidebar-profile-select"
            value={activeProfile}
            onChange={(e) => onChangeProfile(e.target.value as WorkspaceProfileKey)}
            className="w-full px-2.5 py-1.5 text-xs font-semibold bg-[#166534] text-white border border-[#22C55E]/50 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#22C55E] cursor-pointer"
          >
            {PROFILE_OPTIONS.map((opt) => (
              <option key={opt.key} value={opt.key} className="bg-[#0B2E1E] text-white">
                {opt.shortLabel}
              </option>
            ))}
          </select>
        </div>

        {/* Links de Navegação Lateral do Perfil Ativo */}
        <nav
          className="flex-1 px-3 py-4 space-y-1 overflow-y-auto"
          aria-label={`Menu ${profileSpec.title}`}
        >
          <div className="px-2.5 pb-2 text-[11px] font-semibold text-white/60">
            {profileSpec.title} · {profileSpec.plannedStage}
          </div>
          {profileSpec.items.map((item) => {
            const isSelected = item.id === activeItem.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectItem(item.id)}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-[#166534] text-white font-semibold'
                    : 'text-white/80 hover:bg-white/10 hover:text-white'
                }`}
              >
                <span className="truncate">{item.label}</span>
                <span className="font-mono text-[10px] text-white/65 ml-2 shrink-0">
                  {item.plannedStage.replace('ETAPA ', 'E-')}
                </span>
              </button>
            );
          })}
        </nav>

        {/* Atalhos de Governança Técnica (Fase 01 Preservada) */}
        <div className="p-3 border-t border-white/10 space-y-1.5 bg-black/20">
          <button
            type="button"
            onClick={onOpenFoundationConsole}
            className="w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-semibold text-[#F1FDF4] bg-white/10 hover:bg-white/15 transition-colors cursor-pointer"
          >
            <span className="inline-flex items-center gap-2 truncate">
              <Database className="w-3.5 h-3.5 text-[#22C55E] shrink-0" />
              <span>Fundação & Supabase</span>
            </span>
            <span className="font-mono text-[11px] tabular-nums">
              {deployedTablesCount}/{totalPlannedTables}
            </span>
          </button>

          <button
            type="button"
            onClick={onSwitchToPublicSite}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium text-white/80 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
          >
            <Globe className="w-3.5 h-3.5 text-[#22C55E] shrink-0" />
            <span className="truncate">Estrutura do Site Público</span>
          </button>
        </div>
      </aside>

      {/* COLUNA PRINCIPAL (Topbar + Main Content + Mobile Bottom Bar) */}
      <div className="flex-1 flex flex-col min-w-0 pb-16 lg:pb-0">
        {/* Topbar do Painel (SaaS Top Bar Contract: Breadcrumb à esquerda + 1-2 ações à direita) */}
        <header className="bg-white border-b border-neutral-200 px-4 sm:px-6 py-3.5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileDrawerOpen(true)}
              aria-label="Abrir menu lateral do painel"
              className="lg:hidden p-2 rounded-lg text-[#0B2E1E] bg-[#F1FDF4] hover:bg-[#22C55E]/20 transition-colors cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>

            {/* Breadcrumb Contextual */}
            <div className="flex items-center gap-1.5 text-xs text-neutral-500 truncate">
              <span className="font-semibold text-[#0B2E1E] whitespace-nowrap">
                {profileSpec.title}
              </span>
              <ChevronRight className="w-3.5 h-3.5 text-neutral-400 shrink-0" />
              <span className="font-semibold text-[#111827] truncate">
                {activeItem.label}
              </span>
              <span aria-hidden="true" className="hidden sm:inline mx-1">
                ·
              </span>
              <span className="hidden sm:inline font-mono text-[11px] text-[#166534]">
                Role: {activeItem.requiredRole}
              </span>
            </div>
          </div>

          {/* Ações Primárias à Direita */}
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onOpenPwaModal}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#0B2E1E] bg-[#F1FDF4] border border-[#166534]/20 hover:bg-[#22C55E]/20 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-[#166534]" />
              <span>Instalar PWA</span>
            </button>

            <button
              type="button"
              onClick={onOpenFoundationConsole}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-[#0B2E1E] hover:bg-[#166534] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-[#22C55E]" />
              <span>Console Fase 01</span>
            </button>
          </div>
        </header>

        {/* Drawer Mobile para Troca de Perfil e Menu Completo */}
        {mobileDrawerOpen && (
          <div
            className="fixed inset-0 z-50 lg:hidden bg-black/50 flex"
            role="dialog"
            aria-modal="true"
            aria-label="Menu de navegação móvel"
          >
            <div className="w-72 max-w-[85vw] bg-[#0B2E1E] text-white h-full flex flex-col p-4">
              <div className="flex items-center justify-between pb-4 border-b border-white/15">
                <BrandLogo variant="compact" size="sm" onDarkSurface />
                <button
                  type="button"
                  onClick={() => setMobileDrawerOpen(false)}
                  aria-label="Fechar menu lateral"
                  className="p-1.5 rounded-lg text-white/80 hover:bg-white/10 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="py-3 border-b border-white/15">
                <label
                  htmlFor="mobile-profile-select"
                  className="block text-[11px] font-semibold text-[#84CC16] mb-1"
                >
                  Trocar Painel em Inspeção
                </label>
                <select
                  id="mobile-profile-select"
                  value={activeProfile}
                  onChange={(e) => {
                    onChangeProfile(e.target.value as WorkspaceProfileKey);
                  }}
                  className="w-full px-2.5 py-1.5 text-xs font-semibold bg-[#166534] text-white border border-[#22C55E]/50 rounded-lg"
                >
                  {PROFILE_OPTIONS.map((opt) => (
                    <option key={opt.key} value={opt.key} className="bg-[#0B2E1E]">
                      {opt.shortLabel}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex-1 py-3 space-y-1 overflow-y-auto">
                {profileSpec.items.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      onSelectItem(item.id);
                      setMobileDrawerOpen(false);
                    }}
                    className={`w-full text-left px-3 py-2 rounded-lg text-xs font-medium cursor-pointer ${
                      item.id === activeItem.id
                        ? 'bg-[#166534] text-white font-semibold'
                        : 'text-white/80 hover:bg-white/10'
                    }`}
                  >
                    {item.label} ({item.plannedStage})
                  </button>
                ))}
              </div>

              <div className="pt-3 border-t border-white/15 space-y-1.5">
                <button
                  type="button"
                  onClick={() => {
                    onSwitchToPublicSite();
                    setMobileDrawerOpen(false);
                  }}
                  className="w-full text-left px-3 py-2 rounded-lg text-xs font-semibold text-[#F1FDF4] bg-white/10 cursor-pointer"
                >
                  Ir para Estrutura do Site Público
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Viewport Principal */}
        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6">
          {children}
        </main>

        {/* Barra Inferior Mobile Adaptada ao Toque (< 1024px) */}
        <nav
          className="lg:hidden fixed bottom-0 inset-x-0 z-40 h-14 bg-white border-t border-neutral-200 px-2 flex items-center justify-around"
          aria-label="Navegação Rápida Mobile"
        >
          {mobileBottomItems.map((item) => {
            const isSelected = item.id === activeItem.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectItem(item.id)}
                className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold transition-colors whitespace-nowrap truncate max-w-[19%] cursor-pointer ${
                  isSelected
                    ? 'bg-[#F1FDF4] text-[#166534]'
                    : 'text-neutral-600 hover:text-[#0B2E1E]'
                }`}
              >
                {item.label.split(' ')[0]}
              </button>
            );
          })}
        </nav>
      </div>
    </div>
  );
};
