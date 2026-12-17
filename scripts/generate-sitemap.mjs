import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const rootDir = resolve(__dirname, '..');

const DEFAULT_SITE_URL = 'https://www.tygaestates.com';
const DEFAULT_SUPABASE_URL = 'https://lkzqjhlrmogspwvamnvh.supabase.co';
const DEFAULT_SUPABASE_KEY = 'sb_publishable_16Zi8k1dUMoqegjnw5ezWQ_WxPmc4XS';

function parseDotEnv(filePath) {
  if (!existsSync(filePath)) return {};
  const result = {};
  const raw = readFileSync(filePath, 'utf-8');
  for (const lineRaw of raw.split(/\r?\n/)) {
    const line = lineRaw.trim();
    if (!line || line.startsWith('#')) continue;
    const idx = line.indexOf('=');
    if (idx === -1) continue;
    const key = line.slice(0, idx).trim();
    let val = line.slice(idx + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    if (key) result[key] = val;
  }
  return result;
}

const envVars = {
  ...parseDotEnv(resolve(rootDir, '.env')),
  ...parseDotEnv(resolve(rootDir, '.env.production')),
  ...parseDotEnv(resolve(rootDir, '.env.local')),
  ...process.env
};

const SITE_URL = (envVars.VITE_SITE_URL || DEFAULT_SITE_URL)
  .trim()
  .replace(/\/+$/, '');

const SUPABASE_URL = (envVars.VITE_SUPABASE_URL || DEFAULT_SUPABASE_URL)
  .trim()
  .replace(/\/rest\/v1\/?$/i, '')
  .replace(/\/+$/, '');

const SUPABASE_KEY = (
  envVars.VITE_SUPABASE_PUBLISHABLE_KEY ||
  envVars.VITE_SUPABASE_ANON_KEY ||
  DEFAULT_SUPABASE_KEY
).trim();

const PRIVATE_PREFIXES = [
  '/admin',
  '/dashboard',
  '/list-property',
  '/edit-property',
  '/auth/confirm',
  '/auth/callback',
  '/auth/verified',
  '/auth/confirmed'
];

const STATIC_PUBLIC_ENTRIES = [
  { loc: '/', changefreq: 'daily', priority: '1.0' },
  { loc: '/properties', changefreq: 'daily', priority: '0.9' },
  { loc: '/land', changefreq: 'daily', priority: '0.9' },
  { loc: '/rentals', changefreq: 'daily', priority: '0.9' },
  { loc: '/properties/kampala', changefreq: 'daily', priority: '0.85' },
  { loc: '/properties/wakiso', changefreq: 'daily', priority: '0.85' },
  { loc: '/properties/mukono', changefreq: 'daily', priority: '0.85' },
  { loc: '/properties/entebbe', changefreq: 'daily', priority: '0.85' },
  { loc: '/guides', changefreq: 'weekly', priority: '0.8' },
  {
    loc: '/guides/understanding-uganda-land-titles-mailo-freehold-leasehold',
    changefreq: 'monthly',
    priority: '0.75'
  },
  {
    loc: '/guides/diaspora-guide-buying-property-in-kampala-uganda',
    changefreq: 'monthly',
    priority: '0.75'
  },
  {
    loc: '/guides/getting-papers-of-administration-and-wills-uganda',
    changefreq: 'monthly',
    priority: '0.75'
  },
  {
    loc: '/guides/land-surveying-and-property-valuation-before-building',
    changefreq: 'monthly',
    priority: '0.75'
  },
  { loc: '/contact', changefreq: 'monthly', priority: '0.7' }
];

function escapeXml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function isDisallowedPath(loc) {
  return PRIVATE_PREFIXES.some(
    (prefix) => loc === prefix || loc.startsWith(`${prefix}/`)
  );
}

async function fetchPublishedProperties() {
  if (!SUPABASE_URL || !SUPABASE_KEY) return [];

  const selectCols = 'id,slug,listing_status,updated_at,created_at';
  const url = `${SUPABASE_URL}/rest/v1/properties?select=${encodeURIComponent(
    selectCols
  )}&listing_status=eq.published&order=featured.desc,created_at.desc&limit=1000`;

  try {
    const res = await fetch(url, {
      headers: {
        apikey: SUPABASE_KEY,
        Authorization: `Bearer ${SUPABASE_KEY}`
      },
      signal: AbortSignal.timeout(5000)
    });
    if (!res.ok) return [];
    const rows = await res.json();
    return Array.isArray(rows) ? rows : [];
  } catch (err) {
    console.warn(
      '[generate-sitemap] Could not fetch live properties from Supabase; writing static public URLs:',
      err instanceof Error ? err.message : String(err)
    );
    return [];
  }
}

async function main() {
  const properties = await fetchPublishedProperties();
  const seenLocs = new Set();
  const allEntries = [];

  for (const entry of STATIC_PUBLIC_ENTRIES) {
    if (isDisallowedPath(entry.loc) || seenLocs.has(entry.loc)) continue;
    seenLocs.add(entry.loc);
    allEntries.push(entry);
  }

  for (const prop of properties) {
    const slugOrId = String(prop?.slug || prop?.id || '').trim();
    if (!slugOrId) continue;
    const loc = `/properties/${slugOrId}`;
    if (isDisallowedPath(loc) || seenLocs.has(loc)) continue;
    seenLocs.add(loc);
    const rawDate = String(prop?.updated_at || prop?.created_at || '').trim();
    const lastmod = /^\d{4}-\d{2}-\d{2}/.test(rawDate) ? rawDate.slice(0, 10) : '';
    allEntries.push({
      loc,
      lastmod,
      changefreq: 'daily',
      priority: '0.8'
    });
  }

  const urlNodes = allEntries
    .map((entry) => {
      const fullUrl = `${SITE_URL}${entry.loc === '/' ? '/' : entry.loc}`;
      const lastmodXml = entry.lastmod
        ? `\n    <lastmod>${escapeXml(entry.lastmod)}</lastmod>`
        : '';
      return `  <url>
    <loc>${escapeXml(fullUrl)}</loc>${lastmodXml}
    <changefreq>${entry.changefreq}</changefreq>
    <priority>${entry.priority}</priority>
  </url>`;
    })
    .join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urlNodes}
</urlset>
`;

  const publicSitemapPath = resolve(rootDir, 'public', 'sitemap.xml');
  mkdirSync(dirname(publicSitemapPath), { recursive: true });
  writeFileSync(publicSitemapPath, xml, 'utf-8');

  console.log(
    `[generate-sitemap] Wrote ${allEntries.length} URL(s) (${properties.length} live properties) to public/sitemap.xml`
  );
}

await main();
