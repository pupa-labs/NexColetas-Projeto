/**
 * NEXCOLETAS 2.0 — TRATAMENTO CENTRALIZADO DE ERROS E LOGS ESTRUTURADOS
 * Fase 01 — Fundação | Sanitização automática contra vazamento de credenciais
 */

import { NextFunction, Request, Response } from 'express';

const SENSITIVE_PATTERNS = [
  /sb_secret_[A-Za-z0-9_-]+/g,
  /sb_publishable_[A-Za-z0-9_-]+/g,
  /eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+/g,
];

export function redactSensitiveText(input: string): string {
  let sanitized = input;
  for (const pattern of SENSITIVE_PATTERNS) {
    sanitized = sanitized.replace(pattern, '[REDACTED_CREDENTIAL]');
  }
  return sanitized;
}

export function centralErrorHandler(
  err: unknown,
  req: Request,
  res: Response,
  _next: NextFunction
): void {
  const rawMessage = err instanceof Error ? err.message : 'Erro interno inesperado no servidor.';
  const safeMessage = redactSensitiveText(rawMessage);

  console.error(
    JSON.stringify({
      level: 'error',
      timestamp: new Date().toISOString(),
      method: req.method,
      path: req.originalUrl,
      message: safeMessage,
    })
  );

  res.status(500).json({
    error: 'INTERNAL_SERVER_ERROR',
    message: 'Ocorreu um erro interno ao processar a solicitação.',
    details: safeMessage,
  });
}
