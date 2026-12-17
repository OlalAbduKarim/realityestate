import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import {
  buildLiveSitemapXml,
  buildRobotsTxt,
  injectHeadAndBody,
  resolveSiteUrl,
  resolveSsrRoute
} from './api/_lib/seoCore';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PRODUCTION = process.env.NODE_ENV === 'production';

async function startServer(): Promise<void> {
  const app = express();

  app.get('/robots.txt', (req: Request, res: Response) => {
    const siteUrl = resolveSiteUrl(req.headers);
    res
      .status(200)
      .set('Content-Type', 'text/plain; charset=utf-8')
      .set('Cache-Control', 'public, max-age=0, s-maxage=3600')
      .send(buildRobotsTxt(siteUrl));
  });

  app.get('/sitemap.xml', async (req: Request, res: Response) => {
    const siteUrl = resolveSiteUrl(req.headers);
    const xml = await buildLiveSitemapXml(siteUrl);
    res
      .status(200)
      .set('Content-Type', 'application/xml; charset=utf-8')
      .set('Cache-Control', 'public, max-age=0, s-maxage=60, stale-while-revalidate=300')
      .send(xml);
  });

  if (!IS_PRODUCTION) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'custom'
    });
    app.use(vite.middlewares);

    app.use(async (req: Request, res: Response, next: NextFunction) => {
      if (req.method !== 'GET' && req.method !== 'HEAD') {
        return next();
      }
      try {
        const siteUrl = resolveSiteUrl(req.headers);
        const rawTemplate = await fs.readFile(path.resolve(__dirname, 'index.html'), 'utf-8');
        const transformed = await vite.transformIndexHtml(req.originalUrl, rawTemplate);
        const ssr = await resolveSsrRoute(req.path, siteUrl);
        const finalHtml = injectHeadAndBody(transformed, ssr, siteUrl);
        const statusCode = ssr.statusCode || 200;
        if (ssr.noIndex || statusCode === 404) {
          res.set('X-Robots-Tag', 'noindex, nofollow');
        }
        res.status(statusCode).set({ 'Content-Type': 'text/html; charset=utf-8' }).end(finalHtml);
      } catch (err) {
        if (err instanceof Error) {
          vite.ssrFixStacktrace(err);
        }
        next(err);
      }
    });
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir, { index: false }));

    app.use(async (req: Request, res: Response, next: NextFunction) => {
      if (req.method !== 'GET' && req.method !== 'HEAD') {
        return next();
      }
      try {
        const siteUrl = resolveSiteUrl(req.headers);
        const template = await fs.readFile(path.join(distDir, 'index.html'), 'utf-8');
        const ssr = await resolveSsrRoute(req.path, siteUrl);
        const finalHtml = injectHeadAndBody(template, ssr, siteUrl);
        const statusCode = ssr.statusCode || 200;
        if (ssr.noIndex || statusCode === 404) {
          res.set('X-Robots-Tag', 'noindex, nofollow');
        }
        res.status(statusCode).set({ 'Content-Type': 'text/html; charset=utf-8' }).end(finalHtml);
      } catch (err) {
        next(err);
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[TYGA ESTATES] Server listening on http://0.0.0.0:${PORT} (prod=${IS_PRODUCTION})`);
  });
}

void startServer();
