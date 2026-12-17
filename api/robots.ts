import type { IncomingMessage, ServerResponse } from 'node:http';
import { buildRobotsTxt, resolveSiteUrl } from './_lib/seoCore';

export default function handler(
  req: IncomingMessage,
  res: ServerResponse
): void {
  const siteUrl = resolveSiteUrl(req.headers);
  const txt = buildRobotsTxt(siteUrl);

  res.statusCode = 200;
  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=3600');
  res.end(txt);
}
