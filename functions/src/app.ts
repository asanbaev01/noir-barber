import express, { Router } from 'express';
import helmet from 'helmet';
import swaggerUi from 'swagger-ui-express';
import { errorHandler, notFound } from './errors';
import { db, projectId } from './firebase';
import { openApiDocument } from './openapi';
import { adminRouter } from './routes/admin';
import { accountRouter } from './routes/account';
import { authRouter } from './routes/auth';
import { barberRouter } from './routes/staff';
import { publicRouter } from './routes/public';

export const API_VERSION = process.env.NOIR_RELEASE ?? 'dev';

/**
 * The whole HTTP API. Routes are mounted under /api so paths are identical behind the Hosting rewrite
 * (/api/** → function "api") and when calling the function URL directly.
 * No CORS: the site and the API share one origin (Hosting), and Vite proxies /api in development.
 */
export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', true);
  app.use(helmet());
  app.use(express.json({ limit: '100kb' }));

  const api = Router();

  api.get('/health', async (_req, res) => {
    const base = { version: API_VERSION, projectId: projectId(), time: new Date().toISOString() };
    try {
      await db().doc('settings/public').get();
      res.set('Cache-Control', 'no-store').json({ status: 'ok', ...base, firestore: 'ok' });
    } catch {
      res
        .status(503)
        .set('Cache-Control', 'no-store')
        .json({ status: 'degraded', ...base, firestore: 'error' });
    }
  });

  const spec = openApiDocument(API_VERSION);
  api.get('/openapi.json', (_req, res) => {
    res.json(spec);
  });
  // Swagger UI needs inline styles and its own scripts; relax CSP for /api/docs only.
  api.use(
    '/docs',
    helmet.contentSecurityPolicy({
      directives: { 'script-src': ["'self'", "'unsafe-inline'"], 'img-src': ["'self'", 'data:'] },
    }),
    swaggerUi.serve,
    swaggerUi.setup(spec, { customSiteTitle: 'NOIR API' }),
  );

  api.use(publicRouter());
  api.use(authRouter());
  api.use(accountRouter());
  api.use('/barber', barberRouter());
  api.use('/admin', adminRouter());
  api.use(notFound);

  app.use('/api', api);
  app.use(notFound);
  app.use(errorHandler);
  return app;
}
