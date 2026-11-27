/**
 * NEXCOLETAS 2.0 — TRADUÇÃO DE ERROS DE AUTENTICAÇÃO E RÓTULOS DE PERFIS (PT-BR)
 * Etapa C — Login, Cadastro e Autenticação
 */

import { AppRole } from '../../../shared/types/index.ts';

export const ROLE_LABELS_PT: Record<AppRole, string> = {
  [AppRole.CUSTOMER]: 'Cliente',
  [AppRole.NEXDRIVER]: 'Operador (NexDriver)',
  [AppRole.BUSINESS]: 'Empresa (B2B)',
  [AppRole.NEXPARTNER]: 'Afiliado (NexPartners)',
  [AppRole.SUPPORT]: 'Suporte (NexSupport)',
  [AppRole.OPERATIONAL]: 'Operacional',
  [AppRole.FINANCIAL]: 'Financeiro',
  [AppRole.ANALYST]: 'Analista',
  [AppRole.ADMIN]: 'Administrador',
  [AppRole.SUPERADMIN]: 'Superadministrador',
};

export function translateAuthErrorToPtBr(rawMessage?: string | null, code?: string): string {
  const msg = (rawMessage || '').toLowerCase();
  const errCode = (code || '').toUpperCase();

  if (errCode === 'FORBIDDEN_ROLE_ESCALATION') {
    return rawMessage || 'Operação bloqueada: não é permitido solicitar perfis administrativos no cadastro público.';
  }
  if (errCode === 'EMAIL_ALREADY_REGISTERED') {
    return 'Este e-mail já está cadastrado na NexColetas. Tente fazer login ou recuperar sua senha.';
  }
  if (errCode === 'ACCOUNT_SUSPENDED') {
    return 'Sua conta encontra-se suspensa ou inativa. Entre em contato com o suporte NexColetas.';
  }
  if (errCode === 'AUTH_RATE_LIMITED' || errCode === 'RECOVERY_RATE_LIMITED') {
    return 'Muitas tentativas em sequência. Aguarde alguns instantes e tente novamente.';
  }

  if (msg.includes('invalid login credentials') || msg.includes('invalid_credentials')) {
    return 'E-mail ou senha incorretos. Verifique seus dados e tente novamente.';
  }
  if (msg.includes('email not confirmed') || msg.includes('email_not_confirmed')) {
    return 'Seu e-mail ainda não foi confirmado. Verifique sua caixa de entrada e clique no link enviado pela NexColetas.';
  }
  if (msg.includes('user already registered') || msg.includes('already exists')) {
    return 'Este e-mail já está cadastrado na NexColetas. Faça login ou recupere sua senha.';
  }
  if (msg.includes('password should be at least') || msg.includes('weak password')) {
    return 'A senha deve conter no mínimo 8 caracteres, incluindo letras e números.';
  }
  if (msg.includes('same password') || msg.includes('different from the old password')) {
    return 'A nova senha deve ser diferente da senha atual.';
  }
  if (msg.includes('token has expired') || msg.includes('jwt expired') || msg.includes('session_not_found')) {
    return 'Sua sessão ou link de recuperação expirou. Solicite novamente.';
  }
  if (msg.includes('rate limit') || msg.includes('too many requests') || msg.includes('for security purposes')) {
    return 'Limite temporário de tentativas atingido por segurança. Aguarde alguns instantes.';
  }
  if (msg.includes('failed to fetch') || msg.includes('networkerror')) {
    return 'Falha de conexão com o servidor. Verifique sua internet e tente novamente.';
  }

  if (rawMessage && /[áàâãéêíóôõúç]/i.test(rawMessage)) {
    return rawMessage;
  }

  return 'Não foi possível concluir a autenticação. Verifique os dados informados e tente novamente.';
}
