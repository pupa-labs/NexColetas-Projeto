/**
 * NEXCOLETAS 2.0 — APLICAÇÃO PRINCIPAL FRONTEND
 * Roteamento real do Site Institucional Completo (ETAPA B),
 * preservando integralmente o Design System & Navegação (ETAPA A em /sistema/etapa-a)
 * e o Console Técnico da Fundação (FASE 01 em /sistema/fundacao).
 */

import React, { useEffect, useState, useCallback } from 'react';
import {
  BrowserRouter,
  Link,
  Navigate,
  Route,
  Routes,
  useLocation,
  useNavigate,
} from 'react-router-dom';
import { RefreshCw, ArrowLeft } from 'lucide-react';
import {
  HealthCheckReport,
  MigrationFileSpec,
  PlannedTableSpec,
} from '../../shared/types/index.ts';
import { verifyFrontendSupabaseClient } from './lib/supabaseClient.ts';
import { InfrastructureView } from './components/InfrastructureView.tsx';
import { DatabaseMigrationsView } from './components/DatabaseMigrationsView.tsx';
import { SecurityAuthRbacView } from './components/SecurityAuthRbacView.tsx';
import { DocumentationView } from './components/DocumentationView.tsx';
import { PublicSiteShell } from './components/layout/PublicSiteShell.tsx';
import { WorkspaceShell } from './components/layout/WorkspaceShell.tsx';
import { PwaInstallGuideModal } from './components/ui/PwaInstallGuideModal.tsx';
import { BrandLogo } from './components/ui/BrandLogo.tsx';
import { DesignSystemEtapaAPage } from './pages/DesignSystemEtapaAPage.tsx';
import {
  WORKSPACE_NAVIGATION_MAP,
  WorkspaceProfileKey,
} from './design-system/tokens.ts';

// Páginas Públicas Oficiais — ETAPA B
import { HomePage } from './pages/public/HomePage.tsx';
import { AboutPage } from './pages/public/AboutPage.tsx';
import { HowItWorksPage } from './pages/public/HowItWorksPage.tsx';
import { BusinessPage } from './pages/public/BusinessPage.tsx';
import { BecomeDriverPage } from './pages/public/BecomeDriverPage.tsx';
import { AffiliatesPage } from './pages/public/AffiliatesPage.tsx';
import { CoveragePage } from './pages/public/CoveragePage.tsx';
import { HelpFaqPage } from './pages/public/HelpFaqPage.tsx';
import { ContactPage } from './pages/public/ContactPage.tsx';
import { LegalDocumentsPage } from './pages/public/LegalDocumentsPage.tsx';

// Autenticação, Cadastro e RBAC — ETAPA C
import { PORTAL_ACCESS_POLICIES } from '../../shared/schemas/index.ts';
import { AuthProvider } from './context/AuthContext.tsx';
import { ProtectedRoute } from './components/auth/ProtectedRoute.tsx';
import { LoginPage } from './pages/auth/LoginPage.tsx';
import { RegisterPage } from './pages/auth/RegisterPage.tsx';
import { ForgotPasswordPage } from './pages/auth/ForgotPasswordPage.tsx';
import { ResetPasswordPage } from './pages/auth/ResetPasswordPage.tsx';
import { AuthCallbackPage } from './pages/auth/AuthCallbackPage.tsx';
import { AccessDeniedPage } from './pages/auth/AccessDeniedPage.tsx';
import { ProtectedPortalPage } from './pages/app/ProtectedPortalPage.tsx';

type FoundationSection = 'infrastructure' | 'database' | 'security' | 'docs';

function ScrollToTopOnRouteChange() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [pathname]);
  return null;
}

function NexColetasRouterApp() {
  const navigate = useNavigate();
  const [pwaModalOpen, setPwaModalOpen] = useState<boolean>(false);

  // Estado preservado da Etapa A (Vitrine Design System & 6 Painéis)
  const [etapaAShellMode, setEtapaAShellMode] = useState<'workspace' | 'public'>('workspace');
  const [activeProfile, setActiveProfile] = useState<WorkspaceProfileKey>('cliente');
  const [activeWorkspaceItemId, setActiveWorkspaceItemId] = useState<string>('inicio');
  const [activePublicNavId, setActivePublicNavId] = useState<string>('inicio');

  // Estado preservado da Fase 01 — Console Técnico de Fundação
  const [activeFoundationTab, setActiveFoundationTab] =
    useState<FoundationSection>('infrastructure');
  const [health, setHealth] = useState<HealthCheckReport | null>(null);
  const [frontendStatus, setFrontendStatus] = useState<{
    initialized: boolean;
    hasViteUrl: boolean;
    hasViteAnonKey: boolean;
    authSessionReachable: boolean;
    error: string | null;
  } | null>(null);
  const [migrationsData, setMigrationsData] = useState<{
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
  } | null>(null);
  const [docs, setDocs] = useState<
    Array<{ id: string; filename: string; title: string; content: string }>
  >([]);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);

  const loadFoundationDiagnostics = useCallback(async () => {
    setIsRefreshing(true);
    try {
      const [healthRes, migrationsRes, docsRes, feCheck] = await Promise.all([
        fetch('/api/health').then((r) => r.json()),
        fetch('/api/system/migrations').then((r) => r.json()),
        fetch('/api/system/docs').then((r) => r.json()),
        verifyFrontendSupabaseClient(),
      ]);

      setHealth(healthRes);
      setMigrationsData(migrationsRes);
      setDocs(docsRes.docs || []);
      setFrontendStatus(feCheck);
    } catch {
      // Estado tratado pelos componentes da Fase 01
    } finally {
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadFoundationDiagnostics();
  }, [loadFoundationDiagnostics]);

  const handleProfileChange = (nextProfile: WorkspaceProfileKey) => {
    setActiveProfile(nextProfile);
    const firstItem = WORKSPACE_NAVIGATION_MAP[nextProfile].items[0];
    setActiveWorkspaceItemId(firstItem?.id || 'inicio');
  };

  const handleOpenFoundationConsole = (tab: FoundationSection = 'infrastructure') => {
    setActiveFoundationTab(tab);
    navigate('/sistema/fundacao');
  };

  const deployedTablesCount =
    health?.supabase.schemaReadiness.deployedTablesCount ?? 0;
  const totalPlannedTables =
    health?.supabase.schemaReadiness.totalPlannedTables ?? 76;

  // Renderizador preservado do Console Técnico da Fase 01 (/sistema/fundacao)
  const renderFoundationConsole = () => (
    <div className="min-h-screen flex flex-col bg-[#F8FAF9] text-[#111827]">
      <header className="bg-[#0B2E1E] text-white border-b border-[#166534]/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3.5 flex items-center justify-between gap-4 sm:gap-8">
          <div className="flex items-center gap-3 shrink-0">
            <Link
              to="/"
              className="inline-flex items-center gap-2 text-xs font-semibold text-white/85 hover:text-[#84CC16] transition-colors whitespace-nowrap shrink-0"
              aria-label="Voltar ao Site NexColetas"
            >
              <ArrowLeft className="w-4 h-4" />
              <BrandLogo variant="compact" size="sm" onDarkSurface />
            </Link>
          </div>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium">
            <button
              type="button"
              onClick={() => setActiveFoundationTab('infrastructure')}
              className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 ${
                activeFoundationTab === 'infrastructure'
                  ? 'text-white border-[#84CC16]'
                  : 'text-white/80 border-transparent hover:text-white'
              }`}
            >
              Infraestrutura & Supabase
            </button>
            <button
              type="button"
              onClick={() => setActiveFoundationTab('database')}
              className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 ${
                activeFoundationTab === 'database'
                  ? 'text-white border-[#84CC16]'
                  : 'text-white/80 border-transparent hover:text-white'
              }`}
            >
              Banco de Dados & Migrations
            </button>
            <button
              type="button"
              onClick={() => setActiveFoundationTab('security')}
              className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 ${
                activeFoundationTab === 'security'
                  ? 'text-white border-[#84CC16]'
                  : 'text-white/80 border-transparent hover:text-white'
              }`}
            >
              Segurança, Auth & RBAC
            </button>
            <button
              type="button"
              onClick={() => setActiveFoundationTab('docs')}
              className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 ${
                activeFoundationTab === 'docs'
                  ? 'text-white border-[#84CC16]'
                  : 'text-white/80 border-transparent hover:text-white'
              }`}
            >
              Documentação Oficial
            </button>
          </nav>

          <button
            type="button"
            onClick={loadFoundationDiagnostics}
            disabled={isRefreshing}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-bold text-[#0B2E1E] bg-[#22C55E] hover:bg-[#84CC16] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-70"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
            {isRefreshing ? 'Validando...' : 'Revalidar Conectividade'}
          </button>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-6 py-8">
        {activeFoundationTab === 'infrastructure' && (
          <InfrastructureView
            health={health}
            frontendStatus={frontendStatus}
            isRefreshing={isRefreshing}
            onRefresh={loadFoundationDiagnostics}
          />
        )}
        {activeFoundationTab === 'database' && (
          <DatabaseMigrationsView migrationsData={migrationsData} />
        )}
        {activeFoundationTab === 'security' && <SecurityAuthRbacView />}
        {activeFoundationTab === 'docs' && <DocumentationView docs={docs} />}
      </main>
    </div>
  );

  // Renderizador preservado da Etapa A (/sistema/etapa-a)
  const renderEtapaAShowcase = () => {
    const etapaAContent = (
      <DesignSystemEtapaAPage
        shellMode={etapaAShellMode}
        activeProfile={activeProfile}
        activeWorkspaceItemId={activeWorkspaceItemId}
        activePublicNavId={activePublicNavId}
        health={health}
        onChangeShellMode={setEtapaAShellMode}
        onOpenFoundationConsole={handleOpenFoundationConsole}
        onOpenPwaModal={() => setPwaModalOpen(true)}
      />
    );

    if (etapaAShellMode === 'workspace') {
      return (
        <WorkspaceShell
          activeProfile={activeProfile}
          activeItemId={activeWorkspaceItemId}
          onChangeProfile={handleProfileChange}
          onSelectItem={setActiveWorkspaceItemId}
          onSwitchToPublicSite={() => navigate('/')}
          onOpenFoundationConsole={() => handleOpenFoundationConsole('infrastructure')}
          onOpenPwaModal={() => setPwaModalOpen(true)}
          deployedTablesCount={deployedTablesCount}
          totalPlannedTables={totalPlannedTables}
        >
          {etapaAContent}
        </WorkspaceShell>
      );
    }

    return (
      <PublicSiteShell
        activeNavId={activePublicNavId}
        onSelectNav={setActivePublicNavId}
        onSwitchToWorkspace={() => setEtapaAShellMode('workspace')}
        onOpenFoundationConsole={() => handleOpenFoundationConsole('infrastructure')}
        onOpenPwaModal={() => setPwaModalOpen(true)}
      >
        {etapaAContent}
      </PublicSiteShell>
    );
  };

  // Wrapper padrão do Site Público Institucional (ETAPA B)
  const wrapPublicPage = (content: React.ReactNode) => (
    <PublicSiteShell onOpenPwaModal={() => setPwaModalOpen(true)}>
      {content}
    </PublicSiteShell>
  );

  return (
    <>
      <ScrollToTopOnRouteChange />
      <Routes>
        {/* ETAPA B — 13 Rotas Públicas Oficiais */}
        <Route
          path="/"
          element={wrapPublicPage(<HomePage onOpenPwaModal={() => setPwaModalOpen(true)} />)}
        />
        <Route path="/sobre" element={wrapPublicPage(<AboutPage />)} />
        <Route path="/como-funciona" element={wrapPublicPage(<HowItWorksPage />)} />
        <Route path="/empresas" element={wrapPublicPage(<BusinessPage />)} />
        <Route path="/seja-operador" element={wrapPublicPage(<BecomeDriverPage />)} />
        <Route path="/afiliados" element={wrapPublicPage(<AffiliatesPage />)} />
        <Route path="/cobertura" element={wrapPublicPage(<CoveragePage />)} />
        <Route
          path="/ajuda"
          element={wrapPublicPage(<HelpFaqPage onOpenPwaModal={() => setPwaModalOpen(true)} />)}
        />
        <Route path="/contato" element={wrapPublicPage(<ContactPage />)} />
        <Route
          path="/termos-de-uso"
          element={wrapPublicPage(<LegalDocumentsPage documentType="termos" />)}
        />
        <Route
          path="/privacidade"
          element={wrapPublicPage(<LegalDocumentsPage documentType="privacidade" />)}
        />
        <Route
          path="/cookies"
          element={wrapPublicPage(<LegalDocumentsPage documentType="cookies" />)}
        />
        {/* ETAPA C — Autenticação, Cadastro, Recuperação e Redefinição */}
        <Route path="/entrar" element={wrapPublicPage(<LoginPage />)} />
        <Route path="/cadastro" element={wrapPublicPage(<RegisterPage />)} />
        <Route path="/recuperar-senha" element={wrapPublicPage(<ForgotPasswordPage />)} />
        <Route path="/redefinir-senha" element={wrapPublicPage(<ResetPasswordPage />)} />
        <Route path="/auth/callback" element={wrapPublicPage(<AuthCallbackPage />)} />
        <Route path="/acesso-negado" element={<AccessDeniedPage />} />

        {/* ETAPA C — Rotas Protegidas por Autenticação + RBAC */}
        <Route
          path="/app/cliente"
          element={
            <ProtectedRoute
              portalKey="cliente"
              allowedRoles={PORTAL_ACCESS_POLICIES.cliente.allowedRoles}
            >
              <ProtectedPortalPage portalKey="cliente" />
            </ProtectedRoute>
          }
        />
        <Route
          path="/app/operador"
          element={
            <ProtectedRoute
              portalKey="operador"
              allowedRoles={PORTAL_ACCESS_POLICIES.operador.allowedRoles}
            >
              <ProtectedPortalPage portalKey="operador" />
            </ProtectedRoute>
          }
        />
        <Route
          path="/app/empresa"
          element={
            <ProtectedRoute
              portalKey="empresa"
              allowedRoles={PORTAL_ACCESS_POLICIES.empresa.allowedRoles}
            >
              <ProtectedPortalPage portalKey="empresa" />
            </ProtectedRoute>
          }
        />
        <Route
          path="/app/afiliado"
          element={
            <ProtectedRoute
              portalKey="afiliado"
              allowedRoles={PORTAL_ACCESS_POLICIES.afiliado.allowedRoles}
            >
              <ProtectedPortalPage portalKey="afiliado" />
            </ProtectedRoute>
          }
        />
        <Route
          path="/app/suporte"
          element={
            <ProtectedRoute
              portalKey="suporte"
              allowedRoles={PORTAL_ACCESS_POLICIES.suporte.allowedRoles}
            >
              <ProtectedPortalPage portalKey="suporte" />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin"
          element={
            <ProtectedRoute
              portalKey="admin"
              allowedRoles={PORTAL_ACCESS_POLICIES.admin.allowedRoles}
            >
              <ProtectedPortalPage portalKey="admin" />
            </ProtectedRoute>
          }
        />

        {/* Rotas Preservadas da Etapa A e da Fase 01 */}
        <Route path="/sistema/etapa-a" element={renderEtapaAShowcase()} />
        <Route path="/sistema/fundacao" element={renderFoundationConsole()} />

        {/* Fallback limpo para o Site Institucional */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>

      <PwaInstallGuideModal
        isOpen={pwaModalOpen}
        onClose={() => setPwaModalOpen(false)}
      />
    </>
  );
}

export function NexColetasFoundationApp() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <NexColetasRouterApp />
      </AuthProvider>
    </BrowserRouter>
  );
}

export default NexColetasFoundationApp;
