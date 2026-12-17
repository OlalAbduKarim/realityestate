import fs from 'node:fs/promises';
import path from 'node:path';
import type { IncomingMessage, ServerResponse } from 'node:http';
import {
  injectHeadAndBody,
  resolveSiteUrl,
  resolveSsrRoute
} from './_lib/seoCore';

let cachedTemplate: string | null = null;

async function loadIndexTemplate(siteUrl: string): Promise<string> {
  if (cachedTemplate) return cachedTemplate;

  const candidates = [
    path.join(process.cwd(), 'dist', 'index.html'),
    path.join(process.cwd(), 'index.html')
  ];

  for (const candidate of candidates) {
    try {
      const content = await fs.readFile(candidate, 'utf-8');
      if (content && content.includes('<div id="root">')) {
        cachedTemplate = content;
        return content;
      }
    } catch {
      // Try next location
    }
  }

  try {
    const res = await fetch(`${siteUrl}/index.html`, {
      signal: AbortSignal.timeout(3000)
    });
    if (res.ok) {
      const content = await res.text();
      if (content && content.includes('<div id="root">')) {
        cachedTemplate = content;
        return content;
      }
    }
  } catch {
    // Fall through to safe shell
  }

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>TYGA ESTATES</title>
    <meta name="description" content="TYGA ESTATES Uganda" />
    <link rel="canonical" href="${siteUrl}/" />
    <meta property="og:title" content="TYGA ESTATES" />
    <meta property="og:description" content="TYGA ESTATES Uganda" />
    <meta property="og:type" content="website" />
    <meta property="og:url" content="${siteUrl}/" />
    <meta property="og:image" content="${siteUrl}/favicon-192x192.png" />
    <meta name="twitter:title" content="TYGA ESTATES" />
    <meta name="twitter:description" content="TYGA ESTATES Uganda" />
    <meta name="twitter:image" content="${siteUrl}/favicon-192x192.png" />
  </head>
  <body><div id="root"></div></body>
</html>`;
}

function extractRequestedPath(
  req: IncomingMessage & { query?: Record<string, string | string[]> }
): string {
  const queryPath = req.query?.__path;
  if (typeof queryPath === 'string' && queryPath) {
    return queryPath.startsWith('/') ? queryPath : `/${queryPath}`;
  }
  if (Array.isArray(queryPath) && queryPath[0]) {
    return queryPath[0].startsWith('/') ? queryPath[0] : `/${queryPath[0]}`;
  }

  const rawUrl = req.url || '/';
  try {
    const parsed = new URL(rawUrl, 'https://www.tygaestates.com');
    const qParam = parsed.searchParams.get('__path');
    if (qParam) {
      return qParam.startsWith('/') ? qParam : `/${qParam}`;
    }
    if (parsed.pathname && parsed.pathname !== '/api/ssr') {
      return parsed.pathname;
    }
  } catch {
    // Fallback below
  }

  return '/';
}

export default async function handler(
  req: IncomingMessage & { query?: Record<string, string | string[]> },
  res: ServerResponse
): Promise<void> {
  const siteUrl = resolveSiteUrl(req.headers);
  const reqPath = extractRequestedPath(req);
  const [template, ssr] = await Promise.all([
    loadIndexTemplate(siteUrl),
    resolveSsrRoute(reqPath, siteUrl)
  ]);

  const html = injectHeadAndBody(template, ssr, siteUrl);
  const statusCode = ssr.statusCode || 200;

  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  if (ssr.noIndex || statusCode === 404) {
    res.setHeader('X-Robots-Tag', 'noindex, nofollow');
    res.setHeader('Cache-Control', 'no-store');
  } else {
    res.setHeader(
      'Cache-Control',
      'public, max-age=0, s-maxage=60, stale-while-revalidate=300'
    );
  }
  res.end(html);
}
