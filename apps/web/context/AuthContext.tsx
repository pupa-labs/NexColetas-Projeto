/**
 * NEXCOLETAS 2.0 — CONTEXTO GLOBAL DE AUTENTICAÇÃO E RBAC (SUPABASE AUTH)
 * Etapa C — Login, Cadastro, Sessões e Proteção de Rotas
 *
 * Princípios obrigatórios:
 * - Usa exclusivamente o cliente oficial Supabase Auth no frontend (sem tokens manuais).
 * - Toda decisão de permissão/role vem do backend autenticado (GET /api/auth/me).
 * - Suporta persistência automática de sessão, refresh de token e detecção de expiração.
 */

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import type { Session } from '@supabase/supabase-js';
import {
  hasAnyRole as checkHasAnyRole,
  hasPermissionForRoles,
  PORTAL_ACCESS_POLICIES,
  RegisterAccountRequest,
} from '../../../shared/schemas/index.ts';
import {
  AppRole,
  AuthDatabaseSyncStatus,
  AuthenticatedUserSummary,
  OnboardingProfileSummary,
  PermissionKey,
  PortalKey,
} from '../../../shared/types/index.ts';
import { getFrontendSupabaseClient } from '../lib/supabaseClient.ts';
import { translateAuthErrorToPtBr } from '../lib/authErrors.ts';

export interface RegisterActionResult {
  success: boolean;
  requiresEmailConfirmation?: boolean;
  autoSignedIn?: boolean;
  redirectPath?: string;
  databaseSyncStatus?: AuthDatabaseSyncStatus;
  onboarding?: OnboardingProfileSummary;
  message: string;
  fieldErrors?: Record<string, string>;
}

export interface SignInActionResult {
  success: boolean;
  user?: AuthenticatedUserSummary;
  redirectPath?: string;
  message?: string;
}

export interface BasicActionResult {
  success: boolean;
  message: string;
}

interface AuthContextValue {
  session: Session | null;
  user: AuthenticatedUserSummary | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  isSyncing: boolean;
  sessionExpiredNotice: string | null;
  clearSessionExpiredNotice: () => void;
  signIn: (email: string, password: string) => Promise<SignInActionResult>;
  registerAccount: (payload: RegisterAccountRequest) => Promise<RegisterActionResult>;
  signOut: () => Promise<void>;
  requestPasswordRecovery: (email: string) => Promise<BasicActionResult>;
  updatePassword: (newPassword: string) => Promise<BasicActionResult>;
  refreshSession: () => Promise<BasicActionResult>;
  refreshUserContext: () => Promise<AuthenticatedUserSummary | null>;
  hasRole: (role: AppRole) => boolean;
  hasAnyRole: (roles: AppRole[]) => boolean;
  hasPermission: (permission: PermissionKey) => boolean;
  canAccessPortal: (portalKey: PortalKey) => boolean;
}

const AuthContext = createContext<AuthContextValue | null>(null);

async function fetchBackendUserSummary(
  accessToken: string,
  syncSession = false
): Promise<{
  ok: boolean;
  status: number;
  user?: AuthenticatedUserSummary;
  errorCode?: string;
  message?: string;
}> {
  const endpoint = syncSession ? '/api/auth/session-sync' : '/api/auth/me';
  const method = syncSession ? 'POST' : 'GET';

  const res = await fetch(endpoint, {
    method,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
  });

  const payload = await res.json().catch(() => ({}));
  if (!res.ok) {
    return {
      ok: false,
      status: res.status,
      errorCode: payload?.error,
      message: payload?.message,
    };
  }

  return {
    ok: true,
    status: res.status,
    user: payload.user as AuthenticatedUserSummary,
  };
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<AuthenticatedUserSummary | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [sessionExpiredNotice, setSessionExpiredNotice] = useState<string | null>(null);

  const manualSignOutRef = useRef<boolean>(false);
  const hadAuthenticatedSessionRef = useRef<boolean>(false);

  const resolveSessionFromBackend = useCallback(
    async (activeSession: Session | null, shouldSync = false): Promise<AuthenticatedUserSummary | null> => {
      if (!activeSession?.access_token) {
        setSession(null);
        setUser(null);
        return null;
      }

      setIsSyncing(true);
      try {
        let result = await fetchBackendUserSummary(activeSession.access_token, shouldSync);

        // Se o token expirou no servidor (401), tenta uma renovação real no Supabase Auth
        if (!result.ok && result.status === 401) {
          const supabase = getFrontendSupabaseClient();
          if (supabase) {
            const { data: refreshed, error: refreshErr } = await supabase.auth.refreshSession();
            if (!refreshErr && refreshed.session?.access_token) {
              activeSession = refreshed.session;
              result = await fetchBackendUserSummary(refreshed.session.access_token, false);
            }
          }
        }

        if (result.ok && result.user) {
          setSession(activeSession);
          setUser(result.user);
          hadAuthenticatedSessionRef.current = true;
          setSessionExpiredNotice(null);
          return result.user;
        }

        // Sessão realmente inválida ou conta suspensa -> encerra sessão local com segurança
        const supabase = getFrontendSupabaseClient();
        if (supabase) {
          manualSignOutRef.current = true;
          await supabase.auth.signOut().catch(() => undefined);
          manualSignOutRef.current = false;
        }

        setSession(null);
        setUser(null);
        setSessionExpiredNotice(
          result.status === 403
            ? translateAuthErrorToPtBr(result.message, result.errorCode)
            : 'Sua sessão expirou por segurança. Faça login novamente para continuar.'
        );
        return null;
      } catch {
        setSession(activeSession);
        return null;
      } finally {
        setIsSyncing(false);
      }
    },
    []
  );

  // Inicialização da sessão persistida + assinatura de eventos Supabase Auth
  useEffect(() => {
    let isMounted = true;
    const supabase = getFrontendSupabaseClient();
    if (!supabase) {
      setIsLoading(false);
      return;
    }

    const bootstrap = async () => {
      try {
        const { data, error } = await supabase.auth.getSession();
        if (!isMounted) return;
        if (error) {
          setSession(null);
          setUser(null);
        } else if (data.session) {
          await resolveSessionFromBackend(data.session, false);
        } else {
          setSession(null);
          setUser(null);
        }
      } finally {
        if (isMounted) setIsLoading(false);
      }
    };

    bootstrap();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, nextSession) => {
      if (!isMounted) return;

      if (event === 'SIGNED_OUT') {
        const wasLoggedIn = hadAuthenticatedSessionRef.current;
        const wasManual = manualSignOutRef.current;
        hadAuthenticatedSessionRef.current = false;
        manualSignOutRef.current = false;
        setSession(null);
        setUser(null);
        if (wasLoggedIn && !wasManual) {
          setSessionExpiredNotice('Sua sessão foi encerrada ou expirou. Faça login novamente.');
        }
        return;
      }

      if (
        event === 'SIGNED_IN' ||
        event === 'TOKEN_REFRESHED' ||
        event === 'USER_UPDATED'
      ) {
        if (nextSession) {
          void resolveSessionFromBackend(nextSession, event === 'SIGNED_IN');
        }
      }
    });

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, [resolveSessionFromBackend]);

  const signIn = useCallback(
    async (email: string, password: string): Promise<SignInActionResult> => {
      try {
        const supabase = getFrontendSupabaseClient();
        if (!supabase) {
          return {
            success: false,
            message: 'Cliente Supabase Auth indisponível no navegador. Verifique VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY.',
          };
        }
        setSessionExpiredNotice(null);

        const { data, error } = await supabase.auth.signInWithPassword({
          email: email.trim().toLowerCase(),
          password,
        });

        if (error || !data.session) {
          return {
            success: false,
            message: translateAuthErrorToPtBr(error?.message),
          };
        }

        const verifiedUser = await resolveSessionFromBackend(data.session, true);
        if (!verifiedUser) {
          return {
            success: false,
            message: 'Não foi possível validar suas permissões no servidor. Tente novamente.',
          };
        }

        return {
          success: true,
          user: verifiedUser,
          redirectPath: verifiedUser.defaultRoute,
        };
      } catch (err) {
        return {
          success: false,
          message: translateAuthErrorToPtBr(err instanceof Error ? err.message : undefined),
        };
      }
    },
    [resolveSessionFromBackend]
  );

  const registerAccount = useCallback(
    async (payload: RegisterAccountRequest): Promise<RegisterActionResult> => {
      try {
        const res = await fetch('/api/auth/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });

        const data = await res.json().catch(() => ({}));

        if (!res.ok) {
          const fieldErrors: Record<string, string> = {};
          if (Array.isArray(data.issues)) {
            for (const issue of data.issues) {
              if (issue?.path && issue?.message && !fieldErrors[issue.path]) {
                fieldErrors[issue.path] = issue.message;
              }
            }
          }
          return {
            success: false,
            message: translateAuthErrorToPtBr(data.message, data.error),
            fieldErrors: Object.keys(fieldErrors).length > 0 ? fieldErrors : undefined,
          };
        }

        // Se o Supabase não exigir confirmação prévia de e-mail, já autentica a sessão no cliente
        if (!data.requiresEmailConfirmation) {
          const signInRes = await signIn(payload.email, payload.password);
          if (signInRes.success) {
            return {
              success: true,
              requiresEmailConfirmation: false,
              autoSignedIn: true,
              redirectPath: signInRes.redirectPath || data.redirectPath,
              databaseSyncStatus: data.databaseSyncStatus,
              onboarding: data.onboarding,
              message: data.message,
            };
          }
        }

        return {
          success: true,
          requiresEmailConfirmation: Boolean(data.requiresEmailConfirmation),
          autoSignedIn: false,
          redirectPath: data.redirectPath,
          databaseSyncStatus: data.databaseSyncStatus,
          onboarding: data.onboarding,
          message:
            data.message ||
            'Cadastro criado com sucesso! Verifique seu e-mail para confirmar a conta.',
        };
      } catch (err) {
        return {
          success: false,
          message: translateAuthErrorToPtBr(err instanceof Error ? err.message : undefined),
        };
      }
    },
    [signIn]
  );

  const signOut = useCallback(async (): Promise<void> => {
    manualSignOutRef.current = true;
    try {
      if (session?.access_token) {
        await fetch('/api/auth/logout', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${session.access_token}`,
          },
        }).catch(() => undefined);
      }

      const supabase = getFrontendSupabaseClient();
      if (supabase) {
        await supabase.auth.signOut();
      }
    } finally {
      hadAuthenticatedSessionRef.current = false;
      setSession(null);
      setUser(null);
      setSessionExpiredNotice(null);
      manualSignOutRef.current = false;
    }
  }, [session?.access_token]);

  const requestPasswordRecovery = useCallback(async (email: string): Promise<BasicActionResult> => {
    try {
      const redirectTo = `${window.location.origin}/redefinir-senha`;
      const res = await fetch('/api/auth/password-recovery', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim().toLowerCase(), redirectTo }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        return {
          success: false,
          message: translateAuthErrorToPtBr(data.message, data.error),
        };
      }

      return {
        success: true,
        message:
          data.message ||
          'Se o e-mail estiver cadastrado, enviaremos um link seguro para redefinição de senha.',
      };
    } catch (err) {
      return {
        success: false,
        message: translateAuthErrorToPtBr(err instanceof Error ? err.message : undefined),
      };
    }
  }, []);

  const updatePassword = useCallback(async (newPassword: string): Promise<BasicActionResult> => {
    try {
      const supabase = getFrontendSupabaseClient();
      if (!supabase) {
        return {
          success: false,
          message: 'Cliente Supabase Auth indisponível no navegador.',
        };
      }
      const { data, error } = await supabase.auth.updateUser({ password: newPassword });

      if (error || !data.user) {
        return {
          success: false,
          message: translateAuthErrorToPtBr(error?.message),
        };
      }

      const { data: sessionData } = await supabase.auth.getSession();
      if (sessionData.session?.access_token) {
        await fetch('/api/auth/audit-password-reset', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${sessionData.session.access_token}`,
          },
        }).catch(() => undefined);
      }

      return {
        success: true,
        message: 'Sua senha foi redefinida com sucesso!',
      };
    } catch (err) {
      return {
        success: false,
        message: translateAuthErrorToPtBr(err instanceof Error ? err.message : undefined),
      };
    }
  }, []);

  const refreshSession = useCallback(async (): Promise<BasicActionResult> => {
    try {
      const supabase = getFrontendSupabaseClient();
      if (!supabase) {
        return {
          success: false,
          message: 'Cliente Supabase Auth indisponível no navegador.',
        };
      }
      const { data, error } = await supabase.auth.refreshSession();
      if (error || !data.session) {
        return {
          success: false,
          message: translateAuthErrorToPtBr(error?.message || 'session_not_found'),
        };
      }
      await resolveSessionFromBackend(data.session, false);
      return {
        success: true,
        message: 'Sessão renovada com sucesso junto ao Supabase Auth.',
      };
    } catch (err) {
      return {
        success: false,
        message: translateAuthErrorToPtBr(err instanceof Error ? err.message : undefined),
      };
    }
  }, [resolveSessionFromBackend]);

  const refreshUserContext = useCallback(async (): Promise<AuthenticatedUserSummary | null> => {
    if (!session) return null;
    return resolveSessionFromBackend(session, false);
  }, [resolveSessionFromBackend, session]);

  const hasRole = useCallback(
    (role: AppRole) => Boolean(user?.roles.includes(role)),
    [user?.roles]
  );

  const hasAnyRole = useCallback(
    (roles: AppRole[]) => Boolean(user && checkHasAnyRole(user.roles, roles)),
    [user]
  );

  const hasPermission = useCallback(
    (permission: PermissionKey) => Boolean(user && hasPermissionForRoles(user.roles, permission)),
    [user]
  );

  const canAccessPortal = useCallback(
    (portalKey: PortalKey) => {
      const policy = PORTAL_ACCESS_POLICIES[portalKey];
      return Boolean(policy && user && checkHasAnyRole(user.roles, policy.allowedRoles));
    },
    [user]
  );

  const clearSessionExpiredNotice = useCallback(() => {
    setSessionExpiredNotice(null);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      user,
      isAuthenticated: Boolean(session && user),
      isLoading,
      isSyncing,
      sessionExpiredNotice,
      clearSessionExpiredNotice,
      signIn,
      registerAccount,
      signOut,
      requestPasswordRecovery,
      updatePassword,
      refreshSession,
      refreshUserContext,
      hasRole,
      hasAnyRole,
      hasPermission,
      canAccessPortal,
    }),
    [
      session,
      user,
      isLoading,
      isSyncing,
      sessionExpiredNotice,
      clearSessionExpiredNotice,
      signIn,
      registerAccount,
      signOut,
      requestPasswordRecovery,
      updatePassword,
      refreshSession,
      refreshUserContext,
      hasRole,
      hasAnyRole,
      hasPermission,
      canAccessPortal,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth deve ser utilizado dentro de <AuthProvider>.');
  }
  return ctx;
}
