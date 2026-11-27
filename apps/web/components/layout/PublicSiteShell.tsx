import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Menu, X, Download, Layers, LayoutGrid, LogOut } from 'lucide-react';
import { BrandLogo } from '../ui/BrandLogo.tsx';
import {
  PUBLIC_LEGAL_AND_SUPPORT_LINKS,
  PUBLIC_SITE_NAV_ITEMS,
} from '../../design-system/tokens.ts';
import { useAuth } from '../../context/AuthContext.tsx';

interface PublicSiteShellProps {
  /** Modo opcional de callbacks para a vitrine isolada da Etapa A (/sistema/etapa-a) */
  activeNavId?: string;
  onSelectNav?: (navId: string) => void;
  onSwitchToWorkspace?: () => void;
  onOpenFoundationConsole?: () => void;
  onOpenPwaModal: () => void;
  children: React.ReactNode;
}

const DESKTOP_PRIMARY_LINKS = [
  { id: 'como-funciona', label: 'Como Funciona', path: '/como-funciona' },
  { id: 'empresas', label: 'Empresas', path: '/empresas' },
  { id: 'seja-operador', label: 'Operadores', path: '/seja-operador' },
  { id: 'afiliados', label: 'Afiliados', path: '/afiliados' },
  { id: 'cobertura', label: 'Cobertura', path: '/cobertura' },
] as const;

/**
 * Shell Responsivo do Site Público Institucional (ETAPA A + ETAPA B)
 * Segue o Top Bar Contract (3 zonas: Marca 1 linha — 5 links concisos — 1 CTA primário)
 * e navegação mobile expansível + rodapé institucional completo.
 */
export const PublicSiteShell: React.FC<PublicSiteShellProps> = ({
  activeNavId,
  onSelectNav,
  onSwitchToWorkspace,
  onOpenFoundationConsole,
  onOpenPwaModal,
  children,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const location = useLocation();
  const { isAuthenticated, user, signOut } = useAuth();
  const isCallbackMode = Boolean(onSelectNav);

  const isPathActive = (itemId: string, itemPath: string) => {
    if (isCallbackMode && activeNavId) {
      return activeNavId === itemId;
    }
    return location.pathname === itemPath;
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAF9] text-[#111827]">
      {/* Top Bar Contract: 3 zonas separadas por gap-8 */}
      <header className="bg-[#0B2E1E] text-white border-b border-[#166534]/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between gap-4 sm:gap-8">
          {/* Zona 1: Marca Oficial NexColetas (Compacta no mobile estreito, Horizontal completa em >= sm) */}
          {isCallbackMode ? (
            <button
              type="button"
              onClick={() => onSelectNav?.('inicio')}
              className="text-left cursor-pointer whitespace-nowrap shrink-0 flex items-center"
              aria-label="NexColetas — Logística de Coletas Urbanas (Início)"
            >
              <span className="sm:hidden">
                <BrandLogo variant="compact" size="sm" onDarkSurface />
              </span>
              <span className="hidden sm:inline-flex">
                <BrandLogo variant="dark" size="md" />
              </span>
            </button>
          ) : (
            <Link
              to="/"
              className="text-left whitespace-nowrap shrink-0 flex items-center"
              aria-label="NexColetas — Logística de Coletas Urbanas (Início)"
            >
              <span className="sm:hidden">
                <BrandLogo variant="compact" size="sm" onDarkSurface />
              </span>
              <span className="hidden sm:inline-flex">
                <BrandLogo variant="dark" size="md" />
              </span>
            </Link>
          )}

          {/* Zona 2: 5 links concisos de navegação em linha única */}
          <nav
            className="hidden lg:flex items-center gap-6 text-sm font-medium"
            aria-label="Navegação Principal do Site"
          >
            {DESKTOP_PRIMARY_LINKS.map((item) => {
              const active = isPathActive(item.id, item.path);
              const classes = `py-1 transition-colors whitespace-nowrap shrink-0 border-b-2 ${
                active
                  ? 'text-white border-[#84CC16]'
                  : 'text-white/80 border-transparent hover:text-white'
              }`;

              if (isCallbackMode) {
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onSelectNav?.(item.id)}
                    className={`${classes} cursor-pointer`}
                  >
                    {item.label}
                  </button>
                );
              }

              return (
                <Link key={item.id} to={item.path} className={classes}>
                  {item.label}
                </Link>
              );
            })}
          </nav>

          {/* Zona 3: 1 Ação Primária (Desktop) + Botão Menu (Mobile) */}
          <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
            {isCallbackMode && onSwitchToWorkspace ? (
              <button
                type="button"
                onClick={onSwitchToWorkspace}
                className="px-4 py-2 text-xs font-semibold text-white bg-[#166534] hover:bg-[#22C55E] hover:text-[#0B2E1E] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Explorar Painéis da Plataforma
              </button>
            ) : isAuthenticated && user ? (
              <Link
                to={user.defaultRoute}
                className="px-4 py-2 text-xs font-bold text-[#0B2E1E] bg-[#22C55E] hover:bg-[#84CC16] rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                Meu Painel
              </Link>
            ) : (
              <Link
                to="/entrar"
                className="px-4 py-2 text-xs font-bold text-[#0B2E1E] bg-[#22C55E] hover:bg-[#84CC16] rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                Acessar Conta
              </Link>
            )}

            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              aria-label={mobileMenuOpen ? 'Fechar menu de navegação' : 'Abrir menu de navegação'}
              className="lg:hidden p-2 rounded-lg text-white hover:bg-[#166534]/60 transition-colors cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Drawer Mobile */}
        {mobileMenuOpen && (
          <div className="lg:hidden bg-[#0B2E1E] border-t border-[#166534]/50 px-5 py-4 space-y-3">
            <div className="grid grid-cols-2 gap-2">
              {PUBLIC_SITE_NAV_ITEMS.map((item) => {
                const active = isPathActive(item.id, item.path);
                const classes = `px-3 py-2 text-left text-xs font-semibold rounded-lg transition-colors ${
                  active ? 'bg-[#166534] text-white' : 'text-white/85 hover:bg-white/10'
                }`;

                if (isCallbackMode) {
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        onSelectNav?.(item.id);
                        setMobileMenuOpen(false);
                      }}
                      className={`${classes} cursor-pointer`}
                    >
                      {item.label}
                    </button>
                  );
                }

                return (
                  <Link
                    key={item.id}
                    to={item.path}
                    onClick={() => setMobileMenuOpen(false)}
                    className={classes}
                  >
                    {item.label}
                  </Link>
                );
              })}
              {!isCallbackMode && (
                <Link
                  to="/contato"
                  onClick={() => setMobileMenuOpen(false)}
                  className={`px-3 py-2 text-left text-xs font-semibold rounded-lg transition-colors ${
                    location.pathname === '/contato'
                      ? 'bg-[#166534] text-white'
                      : 'text-white/85 hover:bg-white/10'
                  }`}
                >
                  Contato
                </Link>
              )}
            </div>

            <div className="pt-2 border-t border-white/15 flex flex-wrap items-center gap-2">
              {!isCallbackMode &&
                (isAuthenticated && user ? (
                  <>
                    <Link
                      to={user.defaultRoute}
                      onClick={() => setMobileMenuOpen(false)}
                      className="px-3 py-2 text-xs font-bold text-[#0B2E1E] bg-[#22C55E] rounded-lg"
                    >
                      Meu Painel
                    </Link>
                    <button
                      type="button"
                      onClick={() => {
                        setMobileMenuOpen(false);
                        void signOut();
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-red-200 bg-red-950/50 rounded-lg cursor-pointer"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span>Sair</span>
                    </button>
                  </>
                ) : (
                  <>
                    <Link
                      to="/entrar"
                      onClick={() => setMobileMenuOpen(false)}
                      className="px-3 py-2 text-xs font-semibold text-white bg-white/10 rounded-lg"
                    >
                      Entrar
                    </Link>
                    <Link
                      to="/cadastro"
                      onClick={() => setMobileMenuOpen(false)}
                      className="px-3 py-2 text-xs font-bold text-[#0B2E1E] bg-[#22C55E] rounded-lg"
                    >
                      Criar Conta
                    </Link>
                  </>
                ))}
              <button
                type="button"
                onClick={() => {
                  onOpenPwaModal();
                  setMobileMenuOpen(false);
                }}
                className="px-3 py-2 text-xs font-semibold text-[#F1FDF4] bg-white/10 rounded-lg cursor-pointer"
              >
                Instalar App (PWA)
              </button>
            </div>
          </div>
        )}
      </header>

      {/* Conteúdo Principal */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-10">{children}</main>

      {/* Rodapé Institucional Oficial */}
      <footer className="bg-white border-t border-neutral-200 mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8 pb-8 border-b border-neutral-200">
            <div className="space-y-3">
              <BrandLogo variant="light" size="md" />
              <p className="text-xs text-neutral-600 leading-relaxed pt-1">
                Plataforma SaaS regional de logística, intermediação, gerenciamento e operação de coletas e entregas urbanas. Base operacional em Manhuaçu - MG com cobertura configurável em raio de até 100 km.
              </p>
            </div>

            <div>
              <h3 className="text-xs font-bold text-[#0B2E1E] mb-3">Site Institucional</h3>
              <ul className="space-y-2 text-xs text-neutral-600">
                {PUBLIC_SITE_NAV_ITEMS.map((item) => (
                  <li key={item.id}>
                    {isCallbackMode ? (
                      <button
                        type="button"
                        onClick={() => onSelectNav?.(item.id)}
                        className="hover:text-[#166534] transition-colors cursor-pointer"
                      >
                        {item.label}
                      </button>
                    ) : (
                      <Link
                        to={item.path}
                        className="hover:text-[#166534] transition-colors"
                      >
                        {item.label}
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="text-xs font-bold text-[#0B2E1E] mb-3">Jurídico, LGPD & Ajuda</h3>
              <ul className="space-y-2 text-xs text-neutral-600">
                {PUBLIC_LEGAL_AND_SUPPORT_LINKS.map((link) => (
                  <li key={link.path}>
                    {isCallbackMode ? (
                      <button
                        type="button"
                        onClick={() => onSelectNav?.(link.path.replace('/', ''))}
                        className="hover:text-[#166534] transition-colors cursor-pointer"
                      >
                        {link.label}
                      </button>
                    ) : (
                      <Link
                        to={link.path}
                        className="hover:text-[#166534] transition-colors"
                      >
                        {link.label}
                      </Link>
                    )}
                  </li>
                ))}
                {!isCallbackMode && (
                  <>
                    <li>
                      <Link to="/entrar" className="hover:text-[#166534] transition-colors">
                        Entrar
                      </Link>
                    </li>
                    <li>
                      <Link to="/cadastro" className="hover:text-[#166534] transition-colors">
                        Criar Conta
                      </Link>
                    </li>
                  </>
                )}
              </ul>
            </div>

            <div className="space-y-3">
              <h3 className="text-xs font-bold text-[#0B2E1E]">Aplicativo Web (PWA) & Engenharia</h3>
              <p className="text-xs text-neutral-600">
                Compatível com Android, iOS/Safari, tablets e computadores.
              </p>
              <div className="flex flex-col gap-2">
                <button
                  type="button"
                  onClick={onOpenPwaModal}
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#0B2E1E] hover:bg-[#166534] rounded-lg transition-colors cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5 text-[#22C55E]" />
                  <span>Como Instalar o App (PWA)</span>
                </button>

                {isCallbackMode && onOpenFoundationConsole ? (
                  <button
                    type="button"
                    onClick={onOpenFoundationConsole}
                    className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#0B2E1E] bg-[#F1FDF4] border border-[#166534]/20 hover:bg-[#22C55E]/20 rounded-lg transition-colors cursor-pointer"
                  >
                    <Layers className="w-3.5 h-3.5 text-[#166534]" />
                    <span>Console Técnico Fase 01 (Supabase)</span>
                  </button>
                ) : (
                  <>
                    <Link
                      to="/sistema/etapa-a"
                      className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#0B2E1E] bg-[#F1FDF4] border border-[#166534]/20 hover:bg-[#22C55E]/20 rounded-lg transition-colors"
                    >
                      <LayoutGrid className="w-3.5 h-3.5 text-[#166534]" />
                      <span>Design System & Identidade (Etapa A)</span>
                    </Link>
                    <Link
                      to="/sistema/fundacao"
                      className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#111827] bg-neutral-100 hover:bg-neutral-200/80 rounded-lg transition-colors"
                    >
                      <Layers className="w-3.5 h-3.5 text-neutral-600" />
                      <span>Console Técnico Fase 01 (Supabase)</span>
                    </Link>
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-neutral-500">
            <div>
              <span className="font-display font-bold text-[#0B2E1E]">NexColetas</span> · Logística de Coletas Urbanas — Sua coleta. Nossa conexão.
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2">
              <span className="font-medium text-[#111827]">Manhuaçu - MG</span>
              <span aria-hidden="true">·</span>
              <span>Moeda: BRL</span>
              <span aria-hidden="true">·</span>
              <span>Fuso: America/Sao_Paulo</span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};
