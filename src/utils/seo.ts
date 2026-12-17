import { Property } from '../types/property';
import { formatPriceDisplay } from './formatters';

const rawEnvSiteUrl =
  (typeof import.meta !== 'undefined' && import.meta.env?.VITE_SITE_URL) || '';

export const SITE_URL = (
  rawEnvSiteUrl.trim() || 'https://www.tygaestates.com'
).replace(/\/+$/, '');

export function getCanonicalUrl(path = '/'): string {
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  return `${SITE_URL}${cleanPath === '/' ? '/' : cleanPath.split('#')[0].split('?')[0]}`;
}

export function getLivePropertyUrl(slugOrId: string): string {
  const cleanSlug = (slugOrId || '').replace(/^\/+/, '');
  if (typeof window !== 'undefined' && window.location?.origin) {
    const origin = window.location.origin;
    if (origin === 'https://tygaestates.com') {
      return `https://www.tygaestates.com/properties/${cleanSlug}`;
    }
    if (origin.includes('tygaestates')) {
      return `${origin}/properties/${cleanSlug}`;
    }
  }
  return `${SITE_URL}/properties/${cleanSlug}`;
}

export interface SeoMetadataOptions {
  title: string;
  description: string;
  canonicalPath?: string;
  image?: string;
  type?: 'website' | 'article';
  noIndex?: boolean;
  jsonLd?: Record<string, unknown> | Array<Record<string, unknown>>;
}

function upsertMetaTag(
  selectorAttr: 'name' | 'property',
  attrValue: string,
  content: string
): void {
  if (typeof document === 'undefined') return;
  let el = document.head.querySelector(
    `meta[${selectorAttr}="${attrValue}"]`
  ) as HTMLMetaElement | null;
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(selectorAttr, attrValue);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertCanonicalLink(href: string): void {
  if (typeof document === 'undefined') return;
  let link = document.head.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', 'canonical');
    document.head.appendChild(link);
  }
  link.setAttribute('href', href);
}

export function applySeoMetadata(options: SeoMetadataOptions): void {
  if (typeof document === 'undefined') return;

  const canonicalPath = options.canonicalPath || '/';
  const canonicalUrl = getCanonicalUrl(canonicalPath);
  const resolvedImage =
    options.image && /^https?:\/\//i.test(options.image)
      ? options.image
      : `${SITE_URL}/favicon-192x192.png`;

  document.title = options.title;
  upsertCanonicalLink(canonicalUrl);
  upsertMetaTag('name', 'description', options.description);
  upsertMetaTag(
    'name',
    'robots',
    options.noIndex ? 'noindex, nofollow' : 'index, follow'
  );

  // Open Graph
  upsertMetaTag('property', 'og:site_name', 'Tyga Estates');
  upsertMetaTag('property', 'og:title', options.title);
  upsertMetaTag('property', 'og:description', options.description);
  upsertMetaTag('property', 'og:type', options.type || 'website');
  upsertMetaTag('property', 'og:url', canonicalUrl);
  upsertMetaTag('property', 'og:image', resolvedImage);
  upsertMetaTag('property', 'og:image:secure_url', resolvedImage);

  // Twitter / X
  upsertMetaTag('name', 'twitter:card', 'summary_large_image');
  upsertMetaTag('name', 'twitter:title', options.title);
  upsertMetaTag('name', 'twitter:description', options.description);
  upsertMetaTag('name', 'twitter:image', resolvedImage);

  // Homepage Google Site Name WebSite JSON-LD
  const websiteScriptId = 'tyga-website-jsonld';
  const existingWebsiteScript = document.getElementById(websiteScriptId);
  if (canonicalPath === '/') {
    const scriptEl = existingWebsiteScript || document.createElement('script');
    scriptEl.id = websiteScriptId;
    scriptEl.setAttribute('type', 'application/ld+json');
    scriptEl.textContent = JSON.stringify(buildWebSiteJsonLd());
    if (!existingWebsiteScript) {
      document.head.appendChild(scriptEl);
    }
  } else if (existingWebsiteScript) {
    existingWebsiteScript.remove();
  }

  // Schema.org JSON-LD
  const scriptId = 'tyga-jsonld-schema';
  const existing = document.getElementById(scriptId);
  if (options.jsonLd) {
    const scriptEl = existing || document.createElement('script');
    scriptEl.id = scriptId;
    scriptEl.setAttribute('type', 'application/ld+json');
    scriptEl.textContent = JSON.stringify(options.jsonLd);
    if (!existing) {
      document.head.appendChild(scriptEl);
    }
  } else if (existing) {
    existing.remove();
  }
}

export function buildWebSiteJsonLd(): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: 'Tyga Estates',
    alternateName: 'TYGA ESTATES',
    url: `${SITE_URL}/`
  };
}

export function buildRealEstateAgentJsonLd(): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'RealEstateAgent',
    name: 'TYGA ESTATES',
    url: SITE_URL,
    logo: `${SITE_URL}/favicon-192x192.png`,
    image: `${SITE_URL}/favicon-192x192.png`,
    description:
      "Uganda's premier luxury real estate marketplace for verified homes, apartments, titled land, surveying, valuation, and legal estate services in Kampala, Wakiso, Entebbe & Mukono.",
    telephone: ['+256759705328', '+256750529936', '+256764384080', '+256775424746'],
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

export function buildPropertyListingJsonLd(
  property: Property,
  canonicalUrl?: string
): Record<string, unknown> {
  const url = canonicalUrl || `${SITE_URL}/properties/${property.slug}`;
  const validImages = Array.isArray(property.images)
    ? property.images.filter((img) => /^https?:\/\//i.test(img))
    : [];

  return {
    '@context': 'https://schema.org',
    '@type': 'RealEstateListing',
    name: property.title,
    description:
      property.description?.slice(0, 300) ||
      `${property.propertyType} ${property.transaction === 'buy' ? 'for sale' : 'for rent'} in ${property.location}, ${property.district}.`,
    url,
    image: validImages.length > 0 ? validImages : [`${SITE_URL}/favicon-192x192.png`],
    datePosted: property.dateAdded,
    address: {
      '@type': 'PostalAddress',
      streetAddress: property.address || property.location,
      addressLocality: property.location,
      addressRegion: property.district,
      addressCountry: 'UG'
    },
    offers: {
      '@type': 'Offer',
      price: property.price,
      priceCurrency: property.currency || 'UGX',
      availability:
        property.availability === 'Available'
          ? 'https://schema.org/InStock'
          : 'https://schema.org/OutOfStock',
      url,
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

export function buildPropertySeoSummary(property: Property): {
  title: string;
  description: string;
} {
  const priceText = formatPriceDisplay(
    property.price,
    property.transaction,
    property.pricePeriod,
    property.currency || 'UGX',
    true
  );
  const actionLabel = property.transaction === 'buy' ? 'For Sale' : 'For Rent';
  const tenureText = property.tenure ? `${property.tenure} Title • ` : '';
  return {
    title: `${property.title} (${priceText}) – ${property.location}, ${property.district} | TYGA ESTATES`,
    description: `${actionLabel}: ${property.title} in ${property.location}, ${property.district} for ${priceText}. ${tenureText}Verified listings by TYGA ESTATES Kampala.`
  };
}
