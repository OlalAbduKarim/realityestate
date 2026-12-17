import type { IncomingMessage, ServerResponse } from 'node:http';
import { buildLiveSitemapXml, resolveSiteUrl } from './_lib/seoCore';

export default async function handler(
  req: IncomingMessage,
  res: ServerResponse
): Promise<void> {
  const siteUrl = resolveSiteUrl(req.headers);
  const xml = await buildLiveSitemapXml(siteUrl);

  res.statusCode = 200;
  res.setHeader('Content-Type', 'application/xml; charset=utf-8');
  res.setHeader(
    'Cache-Control',
    'public, max-age=0, s-maxage=60, stale-while-revalidate=300'
  );
  res.end(xml);
}
