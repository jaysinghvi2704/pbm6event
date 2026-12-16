import 'dotenv/config';
import serverless from 'serverless-http';
import { createApiApp } from '../../server/app.ts';

const app = createApiApp();

const serverlessHandler = serverless(app, {
  binary: [
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'application/octet-stream',
  ],
});

export async function handler(event: Record<string, unknown>, context: Record<string, unknown>) {
  // Normalize Netlify path when rewritten from /api/* -> /.netlify/functions/api/:splat
  if (typeof event.path === 'string' && event.path === '/.netlify/functions/api') {
    const rawUrl = typeof event.rawUrl === 'string' ? event.rawUrl : '';
    if (rawUrl) {
      try {
        const parsed = new URL(rawUrl);
        if (parsed.pathname.startsWith('/api/')) {
          event = { ...event, path: parsed.pathname };
        }
      } catch {
        // Ignore invalid rawUrl and let Express handle normalized path
      }
    }
  }

  return serverlessHandler(event, context);
}
