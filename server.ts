import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PRODUCTION = process.env.NODE_ENV === 'production';

const DEFAULT_SITE_URL = 'https://tygaestates.com';
const SITE_URL = (process.env.VITE_SITE_URL || DEFAULT_SITE_URL).trim().replace(/\/+$/, '');

const SUPABASE_URL = (
  process.env.VITE_SUPABASE_URL || 'https://lkzqjhlrmogspwvamnvh.supabase.co'
)
  .trim()
  .replace(/\/rest\/v1\/?$/i, '')
  .replace(/\/+$/, '');

const SUPABASE_PUBLISHABLE_KEY = (
  process.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
  process.env.VITE_SUPABASE_ANON_KEY ||
  'sb_publishable_16Zi8k1dUMoqegjnw5ezWQ_WxPmc4XS'
).trim();

interface SsrPropertyImageRow {
  public_url?: string | null;
  sort_order?: number | null;
}

interface SsrPropertyRow {
  id: string;
  slug?: string | null;
  title?: string | null;
  description?: string | null;
  price?: number | null;
  currency?: string | null;
  transaction?: string | null;
  price_period?: string | null;
  property_type?: string | null;
  location?: string | null;
  district?: string | null;
  address?: string | null;
  tenure?: string | null;
  listing_status?: string | null;
  verification_status?: string | null;
  availability?: string | null;
  featured?: boolean | null;
  created_at?: string | null;
  updated_at?: string | null;
  floor_plan_url?: string | null;
  property_images?: SsrPropertyImageRow[] | null;
}

interface SsrMetaPayload {
  title: string;
  description: string;
  canonicalPath: string;
  image: string;
  ogType: 'website' | 'article';
  noIndex?: boolean;
  statusCode?: number;
  jsonLd?: Record<string, unknown>;
  bodyHtml: string;
}

interface SsrLandingDef {
  path: string;
  h1: string;
  seoTitle: string;
  seoDescription: string;
  intro: string;
  highlights: string[];
  district?: string;
  location?: string;
  transaction?: string;
  propertyType?: string;
}

const SSR_LANDING_PAGES: Record<string, SsrLandingDef> = {
  '/properties/kampala': {
    path: '/properties/kampala',
    h1: 'Luxury Homes, Apartments & Land for Sale & Rent in Kampala',
    seoTitle: 'Properties for Sale & Rent in Kampala | TYGA ESTATES Uganda',
    seoDescription:
      'Browse verified houses, luxury apartments, commercial buildings, and titled land in Kololo, Naguru, Nakasero, Bugolobi, Muyenga, and Rubaga, Kampala.',
    intro:
      'Explore verified residential villas, executive apartments, commercial offices, and titled urban plots across Kampala including Kololo, Naguru, Nakasero, Muyenga, Bugolobi, Ntinda, and Rubaga.',
    highlights: [
      'Mailo & Freehold titles verified at Kampala Ministry Zonal Offices',
      'Diplomatic & executive residences in Kololo, Nakasero & Naguru',
      'Escorted physical walkthroughs coordinated from Rubaga Road'
    ],
    district: 'Kampala'
  },
  '/properties/wakiso': {
    path: '/properties/wakiso',
    h1: 'Verified Homes & Titled Plots in Wakiso District',
    seoTitle: 'Homes & Land for Sale in Wakiso (Kira, Najjera, Lubowa) | TYGA ESTATES',
    seoDescription:
      'Find family homes, residential estates, and surveyed land plots in Kira, Najjera, Lubowa, Gayaza, and Nansana in Wakiso District with TYGA ESTATES.',
    intro:
      'Discover newly built family homes, gated community townhouses, and surveyed residential plots across Kira, Najjera, Lubowa, Bulindo, and Seguku in Wakiso.',
    highlights: [
      'Family residences in Kira, Najjera, Lubowa & Bulindo',
      'Professional boundary opening & cadastral GPS surveys available',
      'Ideal for diaspora investors & growing families'
    ],
    district: 'Wakiso'
  },
  '/properties/mukono': {
    path: '/properties/mukono',
    h1: 'Land, Acreage & Family Homes for Sale in Mukono',
    seoTitle: 'Land & Houses for Sale in Mukono | TYGA ESTATES Uganda',
    seoDescription:
      'Explore surveyed Mailo and Freehold land, residential bungalows, and commercial warehouse plots in Mukono, Seeta, and Namanve with TYGA ESTATES.',
    intro:
      'From residential estates in Seeta to industrial and agricultural acreage along the Kampala–Jinja corridor, Mukono delivers strong capital growth backed by full title due diligence.',
    highlights: [
      'Spacious residential plots in Seeta & Mukono Municipality',
      'Industrial & warehousing land near Kampala–Jinja Expressway',
      'Full land valuation & title processing services'
    ],
    district: 'Mukono'
  },
  '/properties/entebbe': {
    path: '/properties/entebbe',
    h1: 'Lakeside Homes, Villas & Land for Sale & Rent in Entebbe',
    seoTitle: 'Properties & Lakeside Homes in Entebbe | TYGA ESTATES Uganda',
    seoDescription:
      'Discover lakeside villas, furnished apartments, and titled plots in Entebbe, Bugonga, Kitooro, and Garuga with TYGA ESTATES.',
    intro:
      'Browse verified lake-view villas, UN/NGO-grade furnished rentals, and freehold plots along Bugonga, Kitooro, Akright, and Garuga in Entebbe.',
    highlights: [
      'Scenic Lake Victoria frontage & Bugonga diplomatic residences',
      'Furnished executive apartments for short & long-term stays',
      'End-to-end diaspora acquisition & legal conveyancing'
    ],
    location: 'Entebbe'
  },
  '/land': {
    path: '/land',
    h1: 'Verified Land & Titled Plots for Sale in Uganda',
    seoTitle: 'Land & Plots for Sale in Uganda (Mailo, Freehold, Leasehold) | TYGA ESTATES',
    seoDescription:
      'Buy verified Mailo, Freehold, and Leasehold land across Kampala, Wakiso, Mukono, and Entebbe. Full surveying, boundary opening, and title processing included.',
    intro:
      'Browse surveyed residential plots, commercial roadside parcels, and investment acreage across Uganda backed by TYGA ESTATES valuation, RTK boundary surveying, and Ministry title searches.',
    highlights: [
      'Clear Mailo, Freehold, Leasehold & Customary tenure disclosure',
      'Physical beacon verification & cadastral deed plan checks',
      'In-house title transfer, mutation & legal advocate support'
    ],
    propertyType: 'Land',
    transaction: 'buy'
  },
  '/rentals': {
    path: '/rentals',
    h1: 'Luxury Apartments, Houses & Offices for Rent in Uganda',
    seoTitle: 'Houses, Apartments & Offices for Rent in Kampala & Entebbe | TYGA ESTATES',
    seoDescription:
      'Find verified houses, furnished apartments, and commercial office spaces for rent across Kampala, Kololo, Naguru, Najjera, and Entebbe.',
    intro:
      'Find verified residential homes, serviced executive apartments, and Grade-A office spaces in Kampala, Wakiso, and Entebbe.',
    highlights: [
      'Monthly & annual rental options in UGX and USD',
      'Furnished diplomatic suites & spacious family compounds',
      'Optional shifting transportation & inventory storage support'
    ],
    transaction: 'rent'
  }
};

const SSR_GUIDES = [
  {
    slug: 'understanding-uganda-land-titles-mailo-freehold-leasehold',
    title: 'Understanding Mailo, Freehold, Leasehold & Customary Land Titles in Uganda',
    excerpt:
      'A practical guide for local and diaspora buyers on how Uganda’s four legal land tenure systems work and what due diligence to perform before paying a deposit.',
    seoDescription:
      'Complete guide to Mailo, Freehold, Leasehold, and Customary land tenure in Uganda, including Ministry Zonal Office searches and title transfers.'
  },
  {
    slug: 'diaspora-guide-buying-property-in-kampala-uganda',
    title: 'How Ugandans in the Diaspora Can Safely Buy Property in Kampala & Wakiso',
    excerpt:
      'Learn the step-by-step escrow, surveying, valuation, and legal framework for buying land or a home in Uganda from abroad.',
    seoDescription:
      'Step-by-step guide for Ugandan diaspora buyers purchasing verified houses and titled land in Kampala, Wakiso, Entebbe, and Mukono safely.'
  },
  {
    slug: 'getting-papers-of-administration-and-wills-uganda',
    title: 'Getting Papers of Administration & Protecting Family Property with a Valid Will',
    excerpt:
      'How families can lawfully transfer or sell inherited land in Uganda through getting papers of administration, Administrator General clearances, and proper will drafting.',
    seoDescription:
      'Guide to getting papers of administration, letters of administration, and making valid wills for Ugandan property and land succession.'
  },
  {
    slug: 'land-surveying-and-property-valuation-before-building',
    title: 'Land Surveying, Boundary Opening & Property Valuation Before Building in Uganda',
    excerpt:
      'Why boundary opening, contour surveys, and professional valuation save homeowners millions of shillings in boundary disputes and foundation costs.',
    seoDescription:
      'Learn why boundary opening, RTK land surveying, and certified valuation are critical before buying land or starting house construction in Uganda.'
  }
];

const SSR_SERVICE_SUMMARIES = [
  'Land & Property Valuation',
  'Professional Surveying of Land',
  'Getting Papers of Administration',
  'Making Wills & Estate Planning',
  'Processing Land Titles',
  'Construction of Houses',
  'Transportation During Shifting',
  'Inventory & Storage Facilities',
  'Renovations & Interior Designs',
  'Legal Services with Professional Lawyers'
];

function escapeHtml(value: string): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function escapeXml(value: string): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function extractFallbackImages(floorPlanUrl?: string | null): string[] {
  if (!floorPlanUrl || typeof floorPlanUrl !== 'string') return [];
  const trimmed = floorPlanUrl.trim();
  if (!trimmed.startsWith('{')) return [];
  try {
    const parsed = JSON.parse(trimmed) as { __re_meta_v1?: boolean; images?: unknown };
    if (parsed && parsed.__re_meta_v1 && Array.isArray(parsed.images)) {
      return parsed.images.filter(
        (u): u is string => typeof u === 'string' && /^https?:\/\//i.test(u)
      );
    }
  } catch {
    return [];
  }
  return [];
}

function getPropertyImages(row: SsrPropertyRow): string[] {
  const fromTable = Array.isArray(row.property_images)
    ? [...row.property_images]
        .sort((a, b) => (Number(a.sort_order) || 0) - (Number(b.sort_order) || 0))
        .map((img) => img.public_url)
        .filter((u): u is string => typeof u === 'string' && /^https?:\/\//i.test(u))
    : [];

  if (fromTable.length > 0) return fromTable;
  return extractFallbackImages(row.floor_plan_url);
}

function formatPriceSimple(row: SsrPropertyRow): string {
  const price = Number(row.price) || 0;
  const currency = row.currency || 'UGX';
  const period =
    row.transaction === 'rent'
      ? row.price_period === 'year'
        ? '/yr'
        : '/mo'
      : '';
  return `${currency} ${price.toLocaleString('en-US')}${period}`;
}

function isUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    value
  );
}

async function fetchPublishedProperties(limit = 100): Promise<SsrPropertyRow[]> {
  if (!SUPABASE_URL || !SUPABASE_PUBLISHABLE_KEY) return [];

  const selectCols =
    'id,slug,title,description,price,currency,transaction,price_period,property_type,location,district,address,tenure,listing_status,verification_status,availability,featured,created_at,updated_at,floor_plan_url,property_images(public_url,sort_order)';
  const url = `${SUPABASE_URL}/rest/v1/properties?select=${encodeURIComponent(
    selectCols
  )}&listing_status=eq.published&order=featured.desc,created_at.desc&limit=${limit}`;

  try {
    const res = await fetch(url, {
      headers: {
        apikey: SUPABASE_PUBLISHABLE_KEY,
        Authorization: `Bearer ${SUPABASE_PUBLISHABLE_KEY}`
      },
      signal: AbortSignal.timeout(4000)
    });
    if (!res.ok) return [];
    const rows = (await res.json()) as unknown;
    return Array.isArray(rows) ? (rows as SsrPropertyRow[]) : [];
  } catch {
    return [];
  }
}

async function fetchPropertyBySlugOrId(slugOrId: string): Promise<SsrPropertyRow | null> {
  if (!SUPABASE_URL || !SUPABASE_PUBLISHABLE_KEY || !slugOrId) return null;

  const selectCols =
    'id,slug,title,description,price,currency,transaction,price_period,property_type,location,district,address,tenure,listing_status,verification_status,availability,featured,created_at,updated_at,floor_plan_url,property_images(public_url,sort_order)';

  const filterParam = isUuid(slugOrId)
    ? `or=(slug.eq.${encodeURIComponent(slugOrId)},id.eq.${encodeURIComponent(slugOrId)})`
    : `slug=eq.${encodeURIComponent(slugOrId)}`;

  const url = `${SUPABASE_URL}/rest/v1/properties?select=${encodeURIComponent(
    selectCols
  )}&${filterParam}&limit=1`;

  try {
    const res = await fetch(url, {
      headers: {
        apikey: SUPABASE_PUBLISHABLE_KEY,
        Authorization: `Bearer ${SUPABASE_PUBLISHABLE_KEY}`
      },
      signal: AbortSignal.timeout(4000)
    });
    if (!res.ok) return null;
    const rows = (await res.json()) as unknown;
    return Array.isArray(rows) && rows.length > 0 ? (rows[0] as SsrPropertyRow) : null;
  } catch {
    return null;
  }
}

function buildRealEstateAgentJsonLd(): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'RealEstateAgent',
    name: 'TYGA ESTATES',
    url: SITE_URL,
    logo: `${SITE_URL}/favicon-192x192.png`,
    image: `${SITE_URL}/favicon-192x192.png`,
    description:
      "Uganda's premier luxury real estate marketplace for verified homes, apartments, titled land, surveying, valuation, and legal estate services in Kampala, Wakiso, Entebbe & Mukono.",
    telephone: ['+256759705328', '+256764384080'],
    email: 'info@tygaestates.ug',
    address: {
      '@type': 'PostalAddress',
      streetAddress: 'Rubaga Road',
      addressLocality: 'Kampala',
      addressRegion: 'Central Region',
      addressCountry: 'UG'
    },
    areaServed: ['Kampala', 'Wakiso', 'Mukono', 'Entebbe', 'Uganda'],
    openingHours: 'Mo-Sa 08:00-18:30'
  };
}

function buildPropertyListingJsonLd(row: SsrPropertyRow, canonicalUrl: string): Record<string, unknown> {
  const images = getPropertyImages(row);
  return {
    '@context': 'https://schema.org',
    '@type': 'RealEstateListing',
    name: row.title || 'Verified Property in Uganda',
    description: (row.description || '').slice(0, 300),
    url: canonicalUrl,
    image: images.length > 0 ? images : [`${SITE_URL}/favicon-192x192.png`],
    datePosted: row.created_at || undefined,
    address: {
      '@type': 'PostalAddress',
      streetAddress: row.address || row.location || 'Kampala',
      addressLocality: row.location || 'Kampala',
      addressRegion: row.district || 'Kampala',
      addressCountry: 'UG'
    },
    offers: {
      '@type': 'Offer',
      price: Number(row.price) || 0,
      priceCurrency: row.currency || 'UGX',
      availability:
        row.availability === 'Available' || !row.availability
          ? 'https://schema.org/InStock'
          : 'https://schema.org/OutOfStock',
      url: canonicalUrl,
      seller: {
        '@type': 'RealEstateAgent',
        name: 'TYGA ESTATES',
        telephone: '+256759705328',
        address: {
          '@type': 'PostalAddress',
          streetAddress: 'Rubaga Road',
          addressLocality: 'Kampala',
          addressCountry: 'UG'
        }
      }
    }
  };
}

function renderPropertyCardsHtml(rows: SsrPropertyRow[]): string {
  if (rows.length === 0) {
    return `<p>Browse verified residential homes, luxury apartments, and titled Mailo &amp; Freehold land across Kampala, Wakiso, Mukono, and Entebbe.</p>`;
  }
  const items = rows
    .slice(0, 18)
    .map((p) => {
      const slug = p.slug || p.id;
      const imgs = getPropertyImages(p);
      const thumb = imgs[0] || `${SITE_URL}/favicon-192x192.png`;
      const action = p.transaction === 'rent' ? 'For Rent' : 'For Sale';
      return `<article>
        <a href="/properties/${escapeHtml(slug)}">
          <img src="${escapeHtml(thumb)}" alt="${escapeHtml(p.title || 'Property')}" width="400" height="300" />
          <h3>${escapeHtml(p.title || 'Verified Property')}</h3>
        </a>
        <p>${escapeHtml(action)} • ${escapeHtml(p.tenure || 'Verified Title')} • ${escapeHtml(formatPriceSimple(p))}</p>
        <p>${escapeHtml(p.location || '')}, ${escapeHtml(p.district || '')}</p>
      </article>`;
    })
    .join('\n');
  return `<section aria-label="Featured Properties">${items}</section>`;
}

async function resolveSsrRoute(reqPath: string): Promise<SsrMetaPayload> {
  const cleanPath = (reqPath || '/').split('?')[0].split('#')[0] || '/';
  const defaultImage = `${SITE_URL}/favicon-192x192.png`;

  if (cleanPath === '/' || cleanPath === '') {
    const props = await fetchPublishedProperties(18);
    const servicesHtml = SSR_SERVICE_SUMMARIES.map((title) => `<li>${escapeHtml(title)}</li>`).join(
      '\n'
    );

    return {
      title: "TYGA ESTATES – Uganda's Premier Luxury Property Marketplace",
      description:
        "TYGA ESTATES is Uganda's premier real estate marketplace for verified homes, luxury apartments, titled land, surveying, valuation, and legal estate services across Kampala, Wakiso, Entebbe & Mukono.",
      canonicalPath: '/',
      image: defaultImage,
      ogType: 'website',
      jsonLd: buildRealEstateAgentJsonLd(),
      bodyHtml: `
        <header>
          <a href="/">TYGA ESTATES</a>
          <nav>
            <a href="/properties">Properties</a>
            <a href="/land">Land</a>
            <a href="/rentals">Rentals</a>
            <a href="/properties/kampala">Kampala</a>
            <a href="/properties/wakiso">Wakiso</a>
            <a href="/properties/mukono">Mukono</a>
            <a href="/properties/entebbe">Entebbe</a>
            <a href="/guides">Guides</a>
            <a href="/contact">Contact</a>
          </nav>
        </header>
        <main>
          <h1>Verified Real Estate, Homes &amp; Titled Land Across Uganda</h1>
          <p>TYGA ESTATES connects buyers, tenants, and diaspora investors with verified residential homes, luxury apartments, and titled Mailo &amp; Freehold land from our Rubaga Road, Kampala offices.</p>
          ${renderPropertyCardsHtml(props)}
          <section aria-label="Rubaga Road Specialized Services">
            <h2>Comprehensive Estate, Surveying, Valuation &amp; Legal Services</h2>
            <ul>${servicesHtml}</ul>
          </section>
        </main>
      `
    };
  }

  if (cleanPath === '/properties' || cleanPath === '/search') {
    const props = await fetchPublishedProperties(24);
    return {
      title: 'Browse Verified Properties for Sale & Rent in Uganda | TYGA ESTATES',
      description:
        'Search verified houses, apartments, commercial properties, and titled land across Kampala, Wakiso, Entebbe, Mukono, and all Ugandan districts.',
      canonicalPath: '/properties',
      image: defaultImage,
      ogType: 'website',
      bodyHtml: `
        <main>
          <h1>Verified Ugandan Properties for Sale &amp; Rent</h1>
          ${renderPropertyCardsHtml(props)}
        </main>
      `
    };
  }

  if (SSR_LANDING_PAGES[cleanPath]) {
    const cfg = SSR_LANDING_PAGES[cleanPath];
    const allProps = await fetchPublishedProperties(40);
    const matching = allProps.filter((p) => {
      if (cfg.district && (p.district || '').toLowerCase() !== cfg.district.toLowerCase()) {
        return false;
      }
      if (cfg.location) {
        const needle = cfg.location.toLowerCase();
        const hay = `${p.location || ''} ${p.district || ''} ${p.address || ''}`.toLowerCase();
        if (!hay.includes(needle)) return false;
      }
      if (cfg.transaction && p.transaction !== cfg.transaction) {
        return false;
      }
      if (cfg.propertyType && p.property_type !== cfg.propertyType) {
        return false;
      }
      return true;
    });

    return {
      title: cfg.seoTitle,
      description: cfg.seoDescription,
      canonicalPath: cfg.path,
      image: defaultImage,
      ogType: 'website',
      bodyHtml: `
        <main>
          <h1>${escapeHtml(cfg.h1)}</h1>
          <p>${escapeHtml(cfg.intro)}</p>
          <ul>${cfg.highlights.map((h) => `<li>${escapeHtml(h)}</li>`).join('')}</ul>
          ${renderPropertyCardsHtml(matching)}
        </main>
      `
    };
  }

  if (cleanPath.startsWith('/properties/')) {
    const slugOrId = cleanPath.replace('/properties/', '').replace(/^\/+|\/+$/g, '');
    const prop = await fetchPropertyBySlugOrId(slugOrId);
    if (!prop) {
      return {
        title: 'Property Not Found | TYGA ESTATES',
        description: 'The property listing you requested could not be found on TYGA ESTATES.',
        canonicalPath: cleanPath,
        image: defaultImage,
        ogType: 'website',
        noIndex: true,
        statusCode: 404,
        bodyHtml: `<main><h1>Property Not Found</h1><p>This listing may have been sold, removed, or renamed.</p><a href="/properties">Browse All Properties</a></main>`
      };
    }

    const canonicalSlug = prop.slug || prop.id;
    const canonicalPath = `/properties/${canonicalSlug}`;
    const canonicalUrl = `${SITE_URL}${canonicalPath}`;
    const images = getPropertyImages(prop);
    const heroImg = images[0] || defaultImage;
    const priceText = formatPriceSimple(prop);
    const actionLabel = prop.transaction === 'rent' ? 'For Rent' : 'For Sale';
    const tenureText = prop.tenure ? `${prop.tenure} Title • ` : '';

    return {
      title: `${prop.title || 'Property'} (${priceText}) – ${prop.location || ''}, ${prop.district || ''} | TYGA ESTATES`,
      description: `${actionLabel}: ${prop.title || ''} in ${prop.location || ''}, ${prop.district || ''} for ${priceText}. ${tenureText}Verified listings by TYGA ESTATES Kampala.`,
      canonicalPath,
      image: heroImg,
      ogType: 'website',
      jsonLd: buildPropertyListingJsonLd(prop, canonicalUrl),
      bodyHtml: `
        <main>
          <h1>${escapeHtml(prop.title || 'Verified Property')}</h1>
          <p>${escapeHtml(actionLabel)} • ${escapeHtml(prop.tenure || 'Verified Title')} • ${escapeHtml(priceText)}</p>
          <p>${escapeHtml(prop.location || '')}, ${escapeHtml(prop.district || '')}</p>
          <img src="${escapeHtml(heroImg)}" alt="${escapeHtml(prop.title || 'Property')}" width="800" height="600" />
          <p>${escapeHtml(prop.description || '')}</p>
        </main>
      `
    };
  }

  if (cleanPath === '/guides') {
    const articlesHtml = SSR_GUIDES.map(
      (g) => `<article>
        <h2><a href="/guides/${escapeHtml(g.slug)}">${escapeHtml(g.title)}</a></h2>
        <p>${escapeHtml(g.excerpt)}</p>
      </article>`
    ).join('\n');

    return {
      title: 'Uganda Real Estate, Land Title & Investment Guides | TYGA ESTATES',
      description:
        'Expert Ugandan real estate guides on Mailo & Freehold land titles, diaspora property buying, getting papers of administration, wills, and land surveying.',
      canonicalPath: '/guides',
      image: defaultImage,
      ogType: 'website',
      bodyHtml: `<main><h1>TYGA ESTATES Real Estate Guides &amp; Legal Insights</h1>${articlesHtml}</main>`
    };
  }

  if (cleanPath.startsWith('/guides/')) {
    const guideSlug = cleanPath.replace('/guides/', '').replace(/^\/+|\/+$/g, '');
    const guide = SSR_GUIDES.find((g) => g.slug === guideSlug);
    if (!guide) {
      return {
        title: 'Guide Not Found | TYGA ESTATES',
        description: 'Read Uganda real estate and land title guides by TYGA ESTATES.',
        canonicalPath: '/guides',
        image: defaultImage,
        ogType: 'website',
        noIndex: true,
        statusCode: 404,
        bodyHtml: `<main><h1>Guide Not Found</h1><a href="/guides">View All Guides</a></main>`
      };
    }

    return {
      title: `${guide.title} | TYGA ESTATES Guides`,
      description: guide.seoDescription,
      canonicalPath: `/guides/${guide.slug}`,
      image: defaultImage,
      ogType: 'article',
      bodyHtml: `
        <article>
          <h1>${escapeHtml(guide.title)}</h1>
          <p>${escapeHtml(guide.excerpt)}</p>
        </article>
      `
    };
  }

  if (cleanPath === '/contact') {
    return {
      title: 'Contact TYGA ESTATES | Rubaga Road Office, Kampala',
      description:
        'Visit TYGA ESTATES head offices on Rubaga Road, Kampala or call/WhatsApp +256 759 705 328 and +256 764 384 080.',
      canonicalPath: '/contact',
      image: defaultImage,
      ogType: 'website',
      bodyHtml: `<main><h1>Contact TYGA ESTATES</h1><p>Rubaga Road, Kampala, Uganda • Airtel: +256 759 705 328 • MTN: +256 764 384 080</p></main>`
    };
  }

  if (
    cleanPath === '/auth/confirm' ||
    cleanPath === '/auth/verified' ||
    cleanPath === '/auth/callback' ||
    cleanPath === '/auth/confirmed' ||
    cleanPath === '/dashboard' ||
    cleanPath === '/list-property' ||
    cleanPath.startsWith('/edit-property/') ||
    cleanPath === '/admin'
  ) {
    return {
      title: 'TYGA ESTATES | Account & Verification',
      description: 'TYGA ESTATES secure account portal and property verification.',
      canonicalPath: cleanPath,
      image: defaultImage,
      ogType: 'website',
      noIndex: true,
      bodyHtml: `<main><h1>TYGA ESTATES</h1><p>Loading your verified account workspace...</p></main>`
    };
  }

  return {
    title: 'Property Not Found | TYGA ESTATES',
    description: 'The requested page could not be found on TYGA ESTATES.',
    canonicalPath: cleanPath,
    image: defaultImage,
    ogType: 'website',
    noIndex: true,
    statusCode: 404,
    bodyHtml: `<main><h1>Property Not Found</h1><p>Explore verified Ugandan properties at <a href="/properties">TYGA ESTATES</a>.</p></main>`
  };
}

function injectHeadAndBody(templateHtml: string, ssr: SsrMetaPayload): string {
  const canonicalUrl = `${SITE_URL}${ssr.canonicalPath === '/' ? '/' : ssr.canonicalPath}`;
  const jsonLdTag = ssr.jsonLd
    ? `<script id="tyga-jsonld-schema" type="application/ld+json">${JSON.stringify(
        ssr.jsonLd
      )}</script>`
    : '';
  const robotsTag = `<meta name="robots" content="${
    ssr.noIndex ? 'noindex, nofollow' : 'index, follow'
  }" />`;

  let html = templateHtml
    .replace(/<title>[\s\S]*?<\/title>/i, `<title>${escapeHtml(ssr.title)}</title>`)
    .replace(
      /<meta\s+name="description"[\s\S]*?\/>/i,
      `<meta name="description" content="${escapeHtml(ssr.description)}" />`
    )
    .replace(
      /<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/i,
      `<link rel="canonical" href="${escapeHtml(canonicalUrl)}" />`
    )
    .replace(
      /<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/i,
      `<meta property="og:title" content="${escapeHtml(ssr.title)}" />`
    )
    .replace(
      /<meta\s+property="og:description"[\s\S]*?\/>/i,
      `<meta property="og:description" content="${escapeHtml(ssr.description)}" />`
    )
    .replace(
      /<meta\s+property="og:type"\s+content="[^"]*"\s*\/?>/i,
      `<meta property="og:type" content="${escapeHtml(ssr.ogType)}" />`
    )
    .replace(
      /<meta\s+property="og:url"\s+content="[^"]*"\s*\/?>/i,
      `<meta property="og:url" content="${escapeHtml(canonicalUrl)}" />`
    )
    .replace(
      /<meta\s+property="og:image"\s+content="[^"]*"\s*\/?>/i,
      `<meta property="og:image" content="${escapeHtml(ssr.image)}" />`
    )
    .replace(
      /<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/?>/i,
      `<meta name="twitter:title" content="${escapeHtml(ssr.title)}" />`
    )
    .replace(
      /<meta\s+name="twitter:description"[\s\S]*?\/>/i,
      `<meta name="twitter:description" content="${escapeHtml(ssr.description)}" />`
    )
    .replace(
      /<meta\s+name="twitter:image"\s+content="[^"]*"\s*\/?>/i,
      `<meta name="twitter:image" content="${escapeHtml(ssr.image)}" />`
    );

  if (ssr.canonicalPath !== '/') {
    html = html.replace(/<script\s+id="tyga-website-jsonld"[\s\S]*?<\/script>\s*/i, '');
  }

  html = html.replace('</head>', `    ${robotsTag}\n    ${jsonLdTag}\n  </head>`);
  html = html.replace('<div id="root"></div>', `<div id="root">${ssr.bodyHtml}</div>`);
  return html;
}

async function startServer(): Promise<void> {
  const app = express();

  app.get('/robots.txt', (_req: Request, res: Response) => {
    const robotsTxt = [
      'User-agent: Googlebot',
      'Allow: /',
      'Allow: /sitemap.xml',
      'Allow: /favicon.ico',
      'Allow: /favicon-48x48.png',
      'Allow: /favicon-96x96.png',
      'Allow: /favicon-192x192.png',
      'Allow: /apple-touch-icon.png',
      'Allow: /assets/',
      'Disallow: /admin',
      'Disallow: /dashboard',
      'Disallow: /list-property',
      'Disallow: /edit-property',
      'Disallow: /auth/confirm',
      'Disallow: /auth/callback',
      '',
      'User-agent: Googlebot-Image',
      'Allow: /',
      'Allow: /sitemap.xml',
      'Allow: /favicon.ico',
      'Allow: /favicon-48x48.png',
      'Allow: /favicon-96x96.png',
      'Allow: /favicon-192x192.png',
      'Allow: /apple-touch-icon.png',
      'Allow: /assets/',
      '',
      'User-agent: *',
      'Allow: /',
      'Allow: /sitemap.xml',
      'Allow: /favicon.ico',
      'Allow: /favicon-48x48.png',
      'Allow: /favicon-96x96.png',
      'Allow: /favicon-192x192.png',
      'Allow: /apple-touch-icon.png',
      'Allow: /assets/',
      'Disallow: /admin',
      'Disallow: /dashboard',
      'Disallow: /list-property',
      'Disallow: /edit-property',
      'Disallow: /auth/confirm',
      'Disallow: /auth/callback',
      '',
      `Sitemap: ${SITE_URL}/sitemap.xml`,
      ''
    ].join('\n');

    res.status(200).set('Content-Type', 'text/plain; charset=utf-8').send(robotsTxt);
  });

  app.get('/sitemap.xml', async (_req: Request, res: Response) => {
    const staticPaths = [
      { loc: '/', changefreq: 'daily', priority: '1.0' },
      { loc: '/properties', changefreq: 'daily', priority: '0.9' },
      { loc: '/land', changefreq: 'daily', priority: '0.9' },
      { loc: '/rentals', changefreq: 'daily', priority: '0.9' },
      { loc: '/properties/kampala', changefreq: 'daily', priority: '0.85' },
      { loc: '/properties/wakiso', changefreq: 'daily', priority: '0.85' },
      { loc: '/properties/mukono', changefreq: 'daily', priority: '0.85' },
      { loc: '/properties/entebbe', changefreq: 'daily', priority: '0.85' },
      { loc: '/guides', changefreq: 'weekly', priority: '0.8' },
      ...SSR_GUIDES.map((g) => ({
        loc: `/guides/${g.slug}`,
        changefreq: 'monthly',
        priority: '0.75'
      })),
      { loc: '/contact', changefreq: 'monthly', priority: '0.7' }
    ];

    const publishedProps = await fetchPublishedProperties(500);
    const propertyEntries = publishedProps.map((p) => {
      const slug = p.slug || p.id;
      const lastmod = (p.updated_at || p.created_at || '').slice(0, 10);
      return {
        loc: `/properties/${slug}`,
        changefreq: 'daily',
        priority: '0.8',
        lastmod
      };
    });

    const allEntries: Array<{
      loc: string;
      changefreq: string;
      priority: string;
      lastmod?: string;
    }> = [...staticPaths, ...propertyEntries];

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
</urlset>`;

    res.status(200).set('Content-Type', 'application/xml; charset=utf-8').send(xml);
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
        const rawTemplate = await fs.readFile(path.resolve(__dirname, 'index.html'), 'utf-8');
        const transformed = await vite.transformIndexHtml(req.originalUrl, rawTemplate);
        const ssr = await resolveSsrRoute(req.path);
        const finalHtml = injectHeadAndBody(transformed, ssr);
        res.status(ssr.statusCode || 200).set({ 'Content-Type': 'text/html' }).end(finalHtml);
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
        const template = await fs.readFile(path.join(distDir, 'index.html'), 'utf-8');
        const ssr = await resolveSsrRoute(req.path);
        const finalHtml = injectHeadAndBody(template, ssr);
        res.status(ssr.statusCode || 200).set({ 'Content-Type': 'text/html' }).end(finalHtml);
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
