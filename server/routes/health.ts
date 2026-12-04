import { Router } from 'express';

export const healthRouter = Router();

healthRouter.get('/health', (_req, res) => {
  res.json({
    service: 'sebo-platform-api',
    stage: 'foundation-etapa-1',
    supabaseConfigured: Boolean(
      process.env.SUPABASE_URL && process.env.SUPABASE_ANON_KEY,
    ),
    timestamp: new Date().toISOString(),
  });
});
