import React, { useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { PropertyType } from '../types/property';
import { SearchBar } from '../components/SearchBar';
import { PropertyCard } from '../components/PropertyCard';
import { PropertyGridSkeleton } from '../components/PropertyCardSkeleton';
import { InteractiveAreaMap } from '../components/InteractiveAreaMap';
import { ServicesSection } from '../components/ServicesSection';
import { applySeoMetadata, buildRealEstateAgentJsonLd } from '../utils/seo';
import {
  Building2,
  Home,
  ShieldCheck,
  TrendingUp,
  ArrowRight,
  CheckCircle2,
  Layers,
  LandPlot,
  Building,
  Briefcase,
  Store,
  Sparkles,
  AlertCircle,
  RefreshCw,
  BookOpen
} from 'lucide-react';

export const HomeView: React.FC = () => {
  const {
    currentUser,
    properties,
    isDataLoading,
    serviceError,
    refreshProperties,
    setFilters,
    navigateTo
  } = useApp();

  useEffect(() => {
    applySeoMetadata({
      title: "TYGA ESTATES – Uganda's Premier Luxury Property Marketplace",
      description:
        'Discover verified homes, luxury apartments, surveyed Mailo & Freehold land parcels, and commercial estates across Kampala, Wakiso, Mukono & Entebbe.',
      canonicalPath: '/',
      jsonLd: buildRealEstateAgentJsonLd()
    });
  }, []);

  const publishedProperties = properties.filter((p) => p.listingStatus === 'published');
  const featuredProperties = (
    publishedProperties.some((p) => p.featured)
      ? publishedProperties.filter((p) => p.featured)
      : publishedProperties
  ).slice(0, 4);
  const verifiedProperties = publishedProperties
    .filter((p) => p.verificationStatus === 'verified')
    .slice(0, 3);

  const PROPERTY_TYPES: Array<{
    name: string;
    type: PropertyType;
    icon: React.ElementType;
    count: number;
    path?: string;
  }> = [
    {
      name: 'Houses',
      type: 'House',
      icon: Home,
      count: publishedProperties.filter((p) => p.propertyType === 'House').length
    },
    {
      name: 'Apartments',
      type: 'Apartment',
      icon: Building2,
      count: publishedProperties.filter((p) => p.propertyType === 'Apartment').length
    },
    {
      name: 'Land',
      type: 'Land',
      icon: LandPlot,
      count: publishedProperties.filter((p) => p.propertyType === 'Land').length,
      path: '/land'
    },
    {
      name: 'Commercial',
      type: 'Commercial',
      icon: Building,
      count: publishedProperties.filter((p) => p.propertyType === 'Commercial').length
    },
    {
      name: 'Offices',
      type: 'Office',
      icon: Briefcase,
      count: publishedProperties.filter((p) => p.propertyType === 'Office').length
    },
    {
      name: 'Shops & Retail',
      type: 'Shop',
      icon: Store,
      count: publishedProperties.filter((p) => p.propertyType === 'Shop').length
    }
  ];

  const POPULAR_LOCATIONS = [
    {
      name: 'Kampala Metro',
      district: 'Kampala',
      count: publishedProperties.filter((p) => p.district.toLowerCase() === 'kampala').length,
      desc: 'Kololo, Nakasero, Naguru, Bugolobi, Muyenga & Rubaga',
      route: '/properties/kampala'
    },
    {
      name: 'Wakiso Corridor',
      district: 'Wakiso',
      count: publishedProperties.filter((p) => p.district.toLowerCase() === 'wakiso').length,
      desc: 'Kira, Najjera, Lubowa, Kiwatule & family estates',
      route: '/properties/wakiso'
    },
    {
      name: 'Entebbe Lakeside',
      district: 'Entebbe',
      count: publishedProperties.filter((p) =>
        p.location.toLowerCase().includes('entebbe')
      ).length,
      desc: 'Lake Victoria residences, Bugonga & airport corridor',
      route: '/properties/entebbe'
    },
    {
      name: 'Mukono & Seeta',
      district: 'Mukono',
      count: publishedProperties.filter((p) => p.district.toLowerCase() === 'mukono').length,
      desc: 'Spacious residential estates, industrial & acreage plots',
      route: '/properties/mukono'
    },
    {
      name: 'Titled Land Hub',
      district: 'All Districts',
      count: publishedProperties.filter((p) => p.propertyType === 'Land').length,
      desc: 'Mailo, Freehold & Leasehold plots verified by surveyors',
      route: '/land'
    },
    {
      name: 'Luxury Rentals',
      district: 'All Districts',
      count: publishedProperties.filter((p) => p.transaction === 'rent').length,
      desc: 'Furnished apartments, executive villas & Grade-A offices',
      route: '/rentals'
    }
  ];

  const handleTypeClick = (type: PropertyType, directPath?: string) => {
    if (directPath) {
      navigateTo(directPath);
      return;
    }
    setFilters({ propertyType: type });
    navigateTo('/properties');
  };

  return (
    <div className="space-y-16 pb-16 bg-white dark:bg-[#0B0B0C] transition-colors">
      {/* Hero Section */}
      <section className="relative overflow-hidden pt-12 pb-20 md:pt-20 md:pb-28 border-b border-stone-200 dark:border-stone-800 bg-linear-to-b from-stone-100/80 via-white to-white dark:from-[#111215] dark:to-[#0B0B0C]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl mx-auto text-center space-y-4 mb-10">
            <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full text-xs font-semibold bg-[#0B0B0C] text-[#D4AF37] border border-[#D4AF37]/40">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Uganda&apos;s Premier Luxury Real Estate Marketplace</span>
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-serif font-bold text-[#0B0B0C] dark:text-white tracking-tight leading-tight">
              Find a place you&apos;ll love.
            </h1>

            <p className="text-base sm:text-lg text-stone-600 dark:text-stone-300 max-w-2xl mx-auto font-normal">
              Discover verified homes, executive apartments, surveyed Mailo &amp; Freehold land, and commercial spaces across Kampala and Uganda.
            </p>
          </div>

          {/* Prominent Search Bar */}
          <div className="max-w-4xl mx-auto">
            <SearchBar />
          </div>

          {/* Quick Stats Banner */}
          <div className="mt-12 grid grid-cols-2 md:grid-cols-4 gap-4 max-w-4xl mx-auto pt-6 border-t border-stone-200/70 dark:border-stone-800">
            <div className="text-center p-3 rounded-xl bg-white/80 dark:bg-[#111215] border border-stone-200/70 dark:border-stone-800">
              <div className="text-2xl font-serif font-bold text-[#0B0B0C] dark:text-white tabular-nums">
                {publishedProperties.length}
              </div>
              <div className="text-xs text-stone-500 dark:text-stone-400 mt-0.5">
                Published Properties
              </div>
            </div>
            <div className="text-center p-3 rounded-xl bg-white/80 dark:bg-[#111215] border border-stone-200/70 dark:border-stone-800">
              <div className="text-2xl font-serif font-bold text-[#D4AF37]">
                100%
              </div>
              <div className="text-xs text-stone-500 dark:text-stone-400 mt-0.5">
                Verified Coordinates
              </div>
            </div>
            <div className="text-center p-3 rounded-xl bg-white/80 dark:bg-[#111215] border border-stone-200/70 dark:border-stone-800">
              <div className="text-2xl font-serif font-bold text-[#0B0B0C] dark:text-white tabular-nums">
                133
              </div>
              <div className="text-xs text-stone-500 dark:text-stone-400 mt-0.5">
                Districts Supported
              </div>
            </div>
            <div className="text-center p-3 rounded-xl bg-white/80 dark:bg-[#111215] border border-stone-200/70 dark:border-stone-800">
              <div className="text-2xl font-serif font-bold text-[#0B0B0C] dark:text-white">
                Zero
              </div>
              <div className="text-xs text-stone-500 dark:text-stone-400 mt-0.5">
                Hidden Buyer Fees
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Properties Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-8 gap-4">
          <div>
            <div className="text-xs uppercase tracking-wider font-semibold text-[#B89124] dark:text-[#D4AF37] mb-1">
              Curated Selection
            </div>
            <h2 className="text-2xl sm:text-3xl font-serif font-bold text-[#0B0B0C] dark:text-white">
              Featured Properties
            </h2>
            <p className="text-sm text-stone-600 dark:text-stone-400 mt-1">
              Hand-picked verified residential, land, and commercial opportunities
            </p>
          </div>
          <button
            onClick={() => navigateTo('/properties')}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0B0B0C] dark:text-white hover:text-[#D4AF37] transition-colors self-start sm:self-auto cursor-pointer"
          >
            <span>View all listings</span>
            <ArrowRight className="w-4 h-4 text-[#D4AF37]" />
          </button>
        </div>

        {isDataLoading ? (
          <PropertyGridSkeleton count={4} columns={4} />
        ) : serviceError ? (
          <div className="bg-white dark:bg-[#111215] rounded-2xl border border-rose-200 dark:border-rose-900/60 p-10 text-center max-w-xl mx-auto">
            <AlertCircle className="w-8 h-8 text-rose-600 dark:text-rose-400 mx-auto mb-3" />
            <h3 className="text-lg font-bold text-[#0B0B0C] dark:text-white mb-1">
              Unable to load properties
            </h3>
            <p className="text-sm text-stone-600 dark:text-stone-400 mb-5">
              {serviceError}
            </p>
            <button
              onClick={() => void refreshProperties()}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#D4AF37] hover:bg-[#e2c56e] text-[#0B0B0C] rounded-xl text-xs font-bold transition-colors cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              Retry Loading
            </button>
          </div>
        ) : featuredProperties.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {featuredProperties.map((property) => (
              <PropertyCard key={property.id} property={property} />
            ))}
          </div>
        ) : (
          <div className="bg-white dark:bg-[#111215] rounded-2xl border border-stone-200 dark:border-stone-800 p-12 text-center">
            <Building2 className="w-10 h-10 text-[#D4AF37] mx-auto mb-3" />
            <h3 className="text-lg font-bold text-[#0B0B0C] dark:text-white mb-1">
              No properties are currently available.
            </h3>
            <p className="text-sm text-stone-500 dark:text-stone-400 mb-6 max-w-md mx-auto">
              Published listings will appear here once approved by the TYGA ESTATES verification team.
            </p>
            {currentUser?.role === 'admin' ? (
              <button
                onClick={() => navigateTo('/list-property')}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#D4AF37] hover:bg-[#e2c56e] text-[#0B0B0C] rounded-xl text-xs font-bold transition-colors cursor-pointer"
              >
                List a Property
              </button>
            ) : (
              <button
                onClick={() => navigateTo('/contact')}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#D4AF37] hover:bg-[#e2c56e] text-[#0B0B0C] rounded-xl text-xs font-bold transition-colors cursor-pointer"
              >
                Contact Our Rubaga Road Office
              </button>
            )}
          </div>
        )}
      </section>

      {/* Explore by Property Type */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
          <div className="text-xs uppercase tracking-wider font-semibold text-stone-500 dark:text-stone-400 mb-1">
            Categorized Discovery
          </div>
          <h2 className="text-2xl sm:text-3xl font-serif font-bold text-[#0B0B0C] dark:text-white">
            Explore by Property Type
          </h2>
          <p className="text-sm text-stone-600 dark:text-stone-400 mt-1">
            Browse verified listings tailored to your residential or business requirements
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
          {PROPERTY_TYPES.map(({ name, type, icon: Icon, count, path }) => (
            <button
              key={name}
              onClick={() => handleTypeClick(type, path)}
              className="p-5 rounded-xl text-left bg-white dark:bg-[#111215] border border-stone-200/80 dark:border-stone-800 hover:border-[#D4AF37] hover:shadow-md transition-all group cursor-pointer flex flex-col justify-between"
            >
              <div className="w-10 h-10 rounded-lg bg-[#0B0B0C] border border-[#D4AF37]/30 flex items-center justify-center text-[#D4AF37] group-hover:scale-105 transition-transform mb-4">
                <Icon className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-[#0B0B0C] dark:text-white group-hover:text-[#B89124] dark:group-hover:text-[#D4AF37] transition-colors">
                  {name}
                </h3>
                <p className="text-xs text-stone-500 dark:text-stone-400 mt-0.5 tabular-nums">
                  {count} available
                </p>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Explore by District & Category Portals */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-8 gap-4">
          <div>
            <div className="text-xs uppercase tracking-wider font-semibold text-stone-500 dark:text-stone-400 mb-1">
              Prime Districts &amp; Hubs
            </div>
            <h2 className="text-2xl sm:text-3xl font-serif font-bold text-[#0B0B0C] dark:text-white">
              Explore by Location
            </h2>
            <p className="text-sm text-stone-600 dark:text-stone-400 mt-1">
              Dedicated portals for Kampala, Wakiso, Mukono, Entebbe, Titled Land &amp; Rentals
            </p>
          </div>
          <button
            onClick={() => {
              setFilters({ location: '', district: 'All Districts' });
              navigateTo('/properties');
            }}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0B0B0C] dark:text-white hover:text-[#D4AF37] transition-colors self-start sm:self-auto cursor-pointer"
          >
            <span>All Ugandan locations</span>
            <ArrowRight className="w-4 h-4 text-[#D4AF37]" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {POPULAR_LOCATIONS.map((loc) => (
            <div
              key={loc.name}
              onClick={() => navigateTo(loc.route)}
              className="p-5 rounded-xl bg-white dark:bg-[#111215] border border-stone-200/80 dark:border-stone-800 hover:border-[#D4AF37] hover:shadow-md transition-all cursor-pointer group"
            >
              <div className="flex items-start justify-between">
                <div>
                  <span className="text-[11px] font-semibold text-[#B89124] dark:text-[#D4AF37] uppercase tracking-wider">
                    {loc.district}
                  </span>
                  <h3 className="text-lg font-serif font-bold text-[#0B0B0C] dark:text-white group-hover:text-[#D4AF37] transition-colors mt-0.5">
                    {loc.name}
                  </h3>
                </div>
                <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-300 tabular-nums">
                  {loc.count} listings
                </span>
              </div>
              <p className="text-xs text-stone-500 dark:text-stone-400 mt-3 leading-relaxed">
                {loc.desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Verified Properties Spotlight (#0B0B0C Black + #D4AF37 Gold) */}
      <section className="bg-[#0B0B0C] text-stone-100 py-16 border-y border-stone-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-8 mb-12">
            <div className="max-w-xl">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-stone-900 text-[#D4AF37] border border-[#D4AF37]/40 mb-3">
                <ShieldCheck className="w-4 h-4" />
                <span>TYGA ESTATES Verification Standard</span>
              </div>
              <h2 className="text-3xl font-serif font-bold text-white tracking-tight">
                Buy &amp; Rent with Certainty
              </h2>
              <p className="text-stone-400 text-sm mt-2 leading-relaxed">
                Every verified badge on TYGA ESTATES denotes an inspected property: cadastral coordinates checked, advertiser identity validated, and title registration history reviewed.
              </p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-xs">
              <div className="p-3 rounded-lg bg-stone-900/90 border border-stone-800 flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#D4AF37] shrink-0 mt-0.5" />
                <span>On-Site GPS Survey</span>
              </div>
              <div className="p-3 rounded-lg bg-stone-900/90 border border-stone-800 flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#D4AF37] shrink-0 mt-0.5" />
                <span>ID &amp; Mandate Check</span>
              </div>
              <div className="p-3 rounded-lg bg-stone-900/90 border border-stone-800 flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#D4AF37] shrink-0 mt-0.5" />
                <span>Direct Owner Access</span>
              </div>
            </div>
          </div>

          {isDataLoading ? (
            <PropertyGridSkeleton count={3} columns={3} />
          ) : verifiedProperties.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {verifiedProperties.map((property) => (
                <PropertyCard key={property.id} property={property} />
              ))}
            </div>
          ) : (
            <div className="rounded-2xl border border-stone-800 bg-stone-900/60 p-8 text-center text-sm text-stone-400">
              No verified properties are currently available.
            </div>
          )}
        </div>
      </section>

      {/* Interactive Map Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-8 gap-4">
          <div>
            <div className="text-xs uppercase tracking-wider font-semibold text-stone-500 dark:text-stone-400 mb-1">
              Geographic Exploration
            </div>
            <h2 className="text-2xl sm:text-3xl font-serif font-bold text-[#0B0B0C] dark:text-white">
              Map of Kampala &amp; Wakiso Corridor
            </h2>
            <p className="text-sm text-stone-600 dark:text-stone-400 mt-1">
              Tap pins to inspect property cards and coordinate locations
            </p>
          </div>
          <button
            onClick={() => navigateTo('/properties')}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0B0B0C] dark:text-white hover:text-[#D4AF37] transition-colors cursor-pointer"
          >
            <span>Open search with split map</span>
            <ArrowRight className="w-4 h-4 text-[#D4AF37]" />
          </button>
        </div>

        <div className="h-[460px] rounded-2xl overflow-hidden shadow-sm">
          <InteractiveAreaMap
            properties={publishedProperties}
            onSelectProperty={(p) => navigateTo(`/properties/${p.slug}`)}
          />
        </div>
      </section>

      {/* Full-Scope Estate Services Section (Ordered by importance) */}
      <ServicesSection />

      {/* Why Use TYGA ESTATES Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <div className="text-xs uppercase tracking-wider font-semibold text-stone-500 dark:text-stone-400 mb-1">
            Built for Ugandan Real Estate
          </div>
          <h2 className="text-2xl sm:text-3xl font-serif font-bold text-[#0B0B0C] dark:text-white">
            Why TYGA ESTATES?
          </h2>
          <p className="text-sm text-stone-600 dark:text-stone-400 mt-2">
            The safe, transparent, and modern way to navigate property transactions in East Africa with official concierge inspection assistance.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <div className="p-6 rounded-xl bg-white dark:bg-[#111215] border border-stone-200/80 dark:border-stone-800">
            <div className="w-12 h-12 rounded-xl bg-[#0B0B0C] text-[#D4AF37] border border-[#D4AF37]/30 flex items-center justify-center mb-4">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <h3 className="text-base font-serif font-bold text-[#0B0B0C] dark:text-white">
              Verified Listings
            </h3>
            <p className="text-xs text-stone-600 dark:text-stone-400 mt-2 leading-relaxed">
              We physically verify boundaries, GPS coordinates, registry ownership mandates, and realistic market valuations to prevent ghost properties.
            </p>
          </div>

          <div className="p-6 rounded-xl bg-white dark:bg-[#111215] border border-stone-200/80 dark:border-stone-800">
            <div className="w-12 h-12 rounded-xl bg-stone-100 dark:bg-stone-800 text-[#0B0B0C] dark:text-[#D4AF37] flex items-center justify-center mb-4">
              <TrendingUp className="w-6 h-6" />
            </div>
            <h3 className="text-base font-serif font-bold text-[#0B0B0C] dark:text-white">
              Investment Insights
            </h3>
            <p className="text-xs text-stone-600 dark:text-stone-400 mt-2 leading-relaxed">
              Access rental yields, UGX &amp; USD conversion comparisons, and price-per-decimal benchmark analytics.
            </p>
          </div>

          <div className="p-6 rounded-xl bg-white dark:bg-[#111215] border border-stone-200/80 dark:border-stone-800">
            <div className="w-12 h-12 rounded-xl bg-stone-100 dark:bg-stone-800 text-[#0B0B0C] dark:text-[#D4AF37] flex items-center justify-center mb-4">
              <Building2 className="w-6 h-6" />
            </div>
            <h3 className="text-base font-serif font-bold text-[#0B0B0C] dark:text-white">
              Coordinated Viewings
            </h3>
            <p className="text-xs text-stone-600 dark:text-stone-400 mt-2 leading-relaxed">
              All physical inspections are escorted by TYGA ESTATES officers. Reach our desk directly via Airtel or MTN for immediate appointment scheduling.
            </p>
          </div>

          <div className="p-6 rounded-xl bg-white dark:bg-[#111215] border border-stone-200/80 dark:border-stone-800">
            <div className="w-12 h-12 rounded-xl bg-stone-100 dark:bg-stone-800 text-[#0B0B0C] dark:text-[#D4AF37] flex items-center justify-center mb-4">
              <Layers className="w-6 h-6" />
            </div>
            <h3 className="text-base font-serif font-bold text-[#0B0B0C] dark:text-white">
              Protected Due Diligence
            </h3>
            <p className="text-xs text-stone-600 dark:text-stone-400 mt-2 leading-relaxed">
              Every listing undergoes rigorous verification of land tenure, cadastral map overlays, and audited advertiser credentials.
            </p>
          </div>
        </div>
      </section>

      {/* Concierge, Guides & Admin Listing Call to Action */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="rounded-2xl p-8 sm:p-12 bg-[#0B0B0C] text-white relative overflow-hidden shadow-xl border border-[#D4AF37]/30">
          <div className="max-w-2xl relative z-10 space-y-4">
            <span className="text-xs font-semibold text-[#D4AF37] uppercase tracking-wider">
              TYGA ESTATES Rubaga Road Concierge
            </span>
            <h2 className="text-2xl sm:text-4xl font-serif font-bold tracking-tight">
              {currentUser?.role === 'admin'
                ? 'Ready to publish a verified listing?'
                : 'Looking to buy, sell, or verify property in Uganda?'}
            </h2>
            <p className="text-stone-300 text-sm sm:text-base leading-relaxed">
              {currentUser?.role === 'admin'
                ? 'Publish verified residential, commercial, or land developments directly from the TYGA ESTATES Admin listing desk.'
                : 'Explore verified properties across Kampala, Wakiso, Mukono, and Entebbe—or speak with our Rubaga Road advisors for property valuation, surveying, and title due diligence.'}
            </p>
            <div className="pt-2 flex flex-wrap gap-3">
              {currentUser?.role === 'admin' ? (
                <button
                  onClick={() => navigateTo('/list-property')}
                  className="py-3 px-6 rounded-xl bg-[#D4AF37] hover:bg-[#e2c56e] text-[#0B0B0C] font-bold text-sm transition-colors shadow-md cursor-pointer"
                >
                  List Your Property
                </button>
              ) : (
                <button
                  onClick={() => navigateTo('/properties')}
                  className="py-3 px-6 rounded-xl bg-[#D4AF37] hover:bg-[#e2c56e] text-[#0B0B0C] font-bold text-sm transition-colors shadow-md cursor-pointer"
                >
                  Browse Verified Properties
                </button>
              )}
              <button
                onClick={() => navigateTo('/guides')}
                className="py-3 px-6 rounded-xl bg-stone-900 hover:bg-stone-800 text-[#D4AF37] font-semibold text-sm transition-colors border border-stone-700 flex items-center gap-2 cursor-pointer"
              >
                <BookOpen className="w-4 h-4" />
                <span>Land &amp; Title Guides</span>
              </button>
              <button
                onClick={() => navigateTo('/contact')}
                className="py-3 px-6 rounded-xl bg-stone-900 hover:bg-stone-800 text-white font-medium text-sm transition-colors border border-stone-700 cursor-pointer"
              >
                Contact Concierge
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
