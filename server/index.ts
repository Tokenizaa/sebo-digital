import express from 'express';
import { healthRouter } from './routes/health.ts';

/**
 * Núcleo do servidor backend Node.js / Express (Monólito Modular).
 * Rotas operacionais (/api/catalog, /api/acquisitions, /api/sales, etc.)
 * serão montadas aqui a partir da Etapa 3/5 após validação do schema e Supabase.
 */
export function createServerApp() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  app.use('/api', healthRouter);

  return app;
}
