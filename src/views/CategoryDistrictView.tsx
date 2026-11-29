import React, { useEffect, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import { SeoLandingConfig, SEO_LANDING_PAGES } from '../data/seoLandingData';
import { PropertyCard } from '../components/PropertyCard';
import { PropertyGridSkeleton } from '../components/PropertyCardSkeleton';
import { applySeoMetadata, SITE_URL } from '../utils/seo';
import {
  MapPin,
  ShieldCheck,
  ArrowRight,
  CheckCircle2,
  Building2,
  Compass,
  LandPlot,
  BookOpen
} from 'lucide-react';

interface CategoryDistrictViewProps {
  config: SeoLandingConfig;
}

export const CategoryDistrictView: React.FC<CategoryDistrictViewProps> = ({ config }) => {
  const {
    properties,
    isDataLoading,
    navigateTo,
    displayCurrency,
    setDisplayCurrency
  } = useApp();

  const matchingProperties = useMemo(() => {
    return properties.filter((p) => {
      if (p.listingStatus !== 'published') return false;
      if (
        config.filter.district &&
        p.district.toLowerCase() !== config.filter.district.toLowerCase()
      ) {
        return false;
      }
      if (config.filter.location) {
        const q = config.filter.location.toLowerCase();
        const matchLoc =
          p.location.toLowerCase().includes(q) ||
          p.district.toLowerCase().includes(q) ||
          p.address.toLowerCase().includes(q) ||
          p.title.toLowerCase().includes(q);
        if (!matchLoc) return false;
      }
      if (
        config.filter.transaction &&
        config.filter.transaction !== 'all' &&
        p.transaction !== config.filter.transaction
      ) {
        return false;
      }
      if (
        config.filter.propertyType &&
        config.filter.propertyType !== 'all' &&
        p.propertyType !== config.filter.propertyType
      ) {
        return false;
      }
      return true;
    });
  }, [properties, config]);

  useEffect(() => {
    applySeoMetadata({
      title: config.seoTitle,
      description: config.seoDescription,
      canonicalPath: config.path,
      jsonLd: {
        '@context': 'https://schema.org',
        '@type': 'CollectionPage',
        name: config.h1,
        description: config.seoDescription,
        url: `${SITE_URL}${config.path}`,
        isPartOf: {
          '@type': 'WebSite',
          name: 'TYGA ESTATES',
          url: SITE_URL
        }
      }
    });
  }, [config]);

  const siblingPages = Object.values(SEO_LANDING_PAGES).filter(
    (item) => item.path !== config.path
  );

  return (
    <div className="min-h-screen bg-white dark:bg-[#0B0B0C] pb-20 transition-colors">
      {/* Luxury Dark Header Banner */}
      <section className="bg-[#0B0B0C] text-white border-b border-stone-800 py-14 sm:py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8">
            <div className="max-w-3xl space-y-4">
              <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-stone-900 border border-[#D4AF37]/40 text-[#D4AF37] text-xs font-semibold uppercase tracking-widest">
                {config.kind === 'district' ? (
                  <MapPin className="w-3.5 h-3.5" />
                ) : (
                  <LandPlot className="w-3.5 h-3.5" />
                )}
                <span>{config.eyebrow}</span>
              </div>

              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-serif font-bold tracking-tight leading-tight text-white">
                {config.h1}
              </h1>

              <p className="text-stone-300 text-sm sm:text-base leading-relaxed max-w-2xl">
                {config.intro}
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                {config.highlights.map((item, idx) => (
                  <div
                    key={idx}
                    className="flex items-start gap-2 text-xs text-stone-300 bg-stone-900/70 border border-stone-800 rounded-xl p-3"
                  >
                    <CheckCircle2 className="w-4 h-4 text-[#D4AF37] shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex flex-col sm:flex-row lg:flex-col items-start sm:items-center lg:items-end gap-3 shrink-0">
              <div className="inline-flex items-center rounded-xl bg-stone-900 border border-stone-700 p-1 text-xs font-bold">
                <span className="px-2.5 text-stone-400">Currency:</span>
                <button
                  type="button"
                  onClick={() => setDisplayCurrency('UGX')}
                  className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer ${
                    displayCurrency === 'UGX'
                      ? 'bg-[#D4AF37] text-[#0B0B0C]'
                      : 'text-stone-300 hover:text-white'
                  }`}
                >
                  UGX
                </button>
                <button
                  type="button"
                  onClick={() => setDisplayCurrency('USD')}
                  className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer ${
                    displayCurrency === 'USD'
                      ? 'bg-[#D4AF37] text-[#0B0B0C]'
                      : 'text-stone-300 hover:text-white'
                  }`}
                >
                  USD
                </button>
              </div>

              <button
                type="button"
                onClick={() => navigateTo('/properties')}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#D4AF37] hover:bg-[#e2c56e] text-[#0B0B0C] font-bold text-xs transition-colors cursor-pointer"
              >
                <span>Open Full Filter Search</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Listings Grid */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10">
        <div className="flex items-center justify-between gap-4 mb-8 pb-4 border-b border-stone-200 dark:border-stone-800">
          <div className="text-sm text-stone-600 dark:text-stone-300">
            {isDataLoading ? (
              <span>Loading verified properties...</span>
            ) : (
              <span>
                Showing{' '}
                <strong className="text-[#0B0B0C] dark:text-white tabular-nums">
                  {matchingProperties.length}
                </strong>{' '}
                published listings
              </span>
            )}
          </div>
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-600 dark:text-stone-300">
            <ShieldCheck className="w-4 h-4 text-[#D4AF37]" />
            <span>Title &amp; Coordinate Checked</span>
          </div>
        </div>

        {isDataLoading ? (
          <PropertyGridSkeleton count={6} columns={3} />
        ) : matchingProperties.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {matchingProperties.map((property) => (
              <PropertyCard key={property.id} property={property} />
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-[#111215] p-12 text-center max-w-xl mx-auto">
            <Building2 className="w-10 h-10 text-[#D4AF37] mx-auto mb-3" />
            <h2 className="text-xl font-serif font-bold text-[#0B0B0C] dark:text-white mb-2">
              New Listings Being Verified
            </h2>
            <p className="text-sm text-stone-600 dark:text-stone-300 mb-6 leading-relaxed">
              No published listings are currently live in this category, or listings are undergoing physical verification at our Rubaga Road desk. Explore all Uganda properties or contact us for off-market options.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => navigateTo('/properties')}
                className="px-5 py-2.5 rounded-xl bg-[#D4AF37] hover:bg-[#e2c56e] text-[#0B0B0C] font-bold text-xs transition-colors cursor-pointer"
              >
                Browse All Properties
              </button>
              <button
                type="button"
                onClick={() => navigateTo('/contact')}
                className="px-5 py-2.5 rounded-xl bg-[#0B0B0C] text-white border border-stone-700 font-semibold text-xs transition-colors cursor-pointer"
              >
                Request Off-Market Options
              </button>
            </div>
          </div>
        )}

        {/* Explore Other Districts & Categories */}
        <div className="mt-16 pt-10 border-t border-stone-200 dark:border-stone-800">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
            <div>
              <h2 className="text-xl font-serif font-bold text-[#0B0B0C] dark:text-white">
                Explore More Districts &amp; Property Categories
              </h2>
              <p className="text-xs text-stone-500 dark:text-stone-400 mt-1">
                Direct indexable portals across Uganda&apos;s highest-demand property markets
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigateTo('/guides')}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#B89124] dark:text-[#D4AF37] hover:underline cursor-pointer"
            >
              <BookOpen className="w-4 h-4" />
              <span>Read Uganda Real Estate Guides</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {siblingPages.map((item) => (
              <button
                key={item.path}
                type="button"
                onClick={() => navigateTo(item.path)}
                className="p-4 rounded-xl border border-stone-200 dark:border-stone-800 bg-stone-50/70 dark:bg-[#111215] hover:border-[#D4AF37] text-left transition-all cursor-pointer group flex items-center justify-between gap-3"
              >
                <div>
                  <span className="text-[10px] uppercase tracking-wider font-bold text-[#B89124] dark:text-[#D4AF37]">
                    {item.eyebrow}
                  </span>
                  <div className="text-sm font-semibold text-[#0B0B0C] dark:text-white mt-0.5 group-hover:text-[#D4AF37] transition-colors">
                    {item.seoTitle.split('|')[0].trim()}
                  </div>
                </div>
                <Compass className="w-4 h-4 text-stone-400 group-hover:text-[#D4AF37] shrink-0" />
              </button>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};

export default CategoryDistrictView;
