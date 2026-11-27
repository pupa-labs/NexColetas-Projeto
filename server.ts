/**
 * NEXCOLETAS 2.0 — SERVIDOR INTEGRADO NODE.JS + EXPRESS + VITE
 * Fase 01 — Fundação
 */

import express from 'express';
import fs from 'fs';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { createApiApp } from './apps/api/app.ts';

async function startServer() {
  const app = createApiApp();
  const port = Number(process.env.PORT || 3000);
  const isProd = process.env.NODE_ENV === 'production' && fs.existsSync(path.resolve(process.cwd(), 'dist'));

  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`[NexColetas 2.0] Servidor Fundação ativo em http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('[NexColetas 2.0] Falha crítica ao iniciar o servidor:', err);
  process.exit(1);
});
