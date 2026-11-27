/**
 * NEXCOLETAS 2.0 — APLICAÇÃO EXPRESS (BACKEND API)
 * Fase 01 — Fundação
 */

import express from 'express';
import { centralErrorHandler } from './middleware/errorHandler.ts';
import { apiRouter } from './routes/index.ts';

export function createApiApp() {
  const app = express();

  // Cabeçalhos de segurança e desativação de assinatura de servidor
  app.disable('x-powered-by');
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-XSS-Protection', '0');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  app.use(express.json({ limit: '2mb' }));

  // Rotas oficiais da API REST
  app.use('/api', apiRouter);

  // Fallback 404 para rotas /api/* inexistentes
  app.use('/api/*', (_req, res) => {
    res.status(404).json({
      error: 'NOT_FOUND',
      message: 'Endpoint da API NexColetas não encontrado.',
    });
  });

  // Tratamento centralizado de erros
  app.use(centralErrorHandler);

  return app;
}
