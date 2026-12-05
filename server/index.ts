import express, { type NextFunction, type Request, type Response } from 'express';
import multer from 'multer';
import { healthRouter } from './routes/health.ts';
import { onboardingRouter } from './routes/onboarding.ts';

/**
 * Núcleo do servidor backend Node.js / Express (Monólito Modular).
 */
export function createServerApp() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '2mb' }));

  app.use('/api', healthRouter);
  app.use('/api', onboardingRouter);

  // Qualquer rota /api/* inexistente retorna JSON 404
  app.use('/api', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'Endpoint não encontrado.' });
  });

  // Tratamento centralizado de erros (incluindo upload multer)
  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        res.status(413).json({
          error: 'Arquivo muito grande. O limite máximo por arquivo é de 15 MB.',
        });
        return;
      }
      res.status(400).json({ error: `Erro no envio do arquivo: ${err.message}` });
      return;
    }

    if (err instanceof Error) {
      res.status(400).json({ error: err.message });
      return;
    }

    res.status(500).json({ error: 'Erro interno inesperado no servidor.' });
  });

  return app;
}
