import React, { useState, useMemo, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { FilterState } from '../types/property';
import { SearchBar } from '../components/SearchBar';
import { PropertyCard } from '../components/PropertyCard';
import { PropertyGridSkeleton } from '../components/PropertyCardSkeleton';
import { FilterDrawer } from '../components/FilterDrawer';
import { InteractiveAreaMap } from '../components/InteractiveAreaMap';
import { applySeoMetadata, SITE_URL } from '../utils/seo';
import {
  SlidersHorizontal,
  MapPin,
  RotateCcw,
  ArrowUpDown,
  LayoutGrid,
  Map as MapIcon,
  ShieldCheck,
  AlertCircle,
  RefreshCw
} from 'lucide-react';

export const SearchView: React.FC = () => {
  const {
    currentUser,
    properties,
    isDataLoading,
    serviceError,
    refreshProperties,
    filters,
    setFilters,
    resetFilters,
    navigateTo,
    displayCurrency,
    setDisplayCurrency
  } = useApp();
  const [isFilterDrawerOpen, setIsFilterDrawerOpen] = useState(false);
  const [viewMode, setViewMode] = useState<'grid' | 'map'>('grid');

  useEffect(() => {
    const isSearchAlias =
      typeof window !== 'undefined' &&
      window.location.pathname.replace(/\/+$/, '') === '/search';
    applySeoMetadata({
      title: 'Browse Verified Properties for Sale & Rent in Uganda | TYGA ESTATES',
      description:
        'Search houses, luxury apartments, titled land, and commercial properties across Kampala, Wakiso, Entebbe, Mukono, and all 133 Ugandan districts.',
      canonicalPath: '/properties',
      noIndex: isSearchAlias,
      jsonLd: {
        '@context': 'https://schema.org',
        '@type': 'CollectionPage',
        name: 'All Properties in Uganda – TYGA ESTATES',
        url: `${SITE_URL}/properties`
      }
    });
  }, []);

  const publishedProperties = useMemo(
    () => properties.filter((p) => p.listingStatus === 'published'),
    [properties]
  );

  const filteredProperties = useMemo(() => {
    return publishedProperties
      .filter((p) => {
        if (filters.transaction !== 'all' && p.transaction !== filters.transaction) {
          return false;
        }
        if (filters.propertyType !== 'all' && p.propertyType !== filters.propertyType) {
          return false;
        }
        if (
          filters.district &&
          filters.district !== 'All Districts' &&
          p.district.toLowerCase() !== filters.district.toLowerCase()
        ) {
          return false;
        }
        if (filters.location.trim() !== '') {
          const q = filters.location.toLowerCase().trim();
          const matchNeighborhood = p.location.toLowerCase().includes(q);
          const matchDistrict = p.district.toLowerCase().includes(q);
          const matchAddress = p.address.toLowerCase().includes(q);
          const matchTitle = p.title.toLowerCase().includes(q);
          if (!matchNeighborhood && !matchDistrict && !matchAddress && !matchTitle) {
            return false;
          }
        }
        if (filters.minPrice > 0 && p.price < filters.minPrice) {
          return false;
        }
        if (filters.maxPrice < 3000000000 && p.price > filters.maxPrice) {
          return false;
        }
        if (filters.bedrooms !== 'any') {
          const minBeds = filters.bedrooms === '5+' ? 5 : Number(filters.bedrooms);
          if (p.bedrooms < minBeds) return false;
        }
        if (filters.bathrooms !== 'any') {
          const minBaths = parseInt(filters.bathrooms, 10);
          if (p.bathrooms < minBaths) return false;
        }
        if (filters.features.length > 0) {
          const hasAll = filters.features.every((f) => p.features.includes(f));
          if (!hasAll) return false;
        }
        if (filters.verification === 'verified_only' && p.verificationStatus !== 'verified') {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (filters.sortBy === 'price_asc') return a.price - b.price;
        if (filters.sortBy === 'price_desc') return b.price - a.price;
        if (filters.sortBy === 'newest') {
          return new Date(b.dateAdded).getTime() - new Date(a.dateAdded).getTime();
        }
        const scoreA = (a.verificationStatus === 'verified' ? 2 : 0) + (a.featured ? 1 : 0);
        const scoreB = (b.verificationStatus === 'verified' ? 2 : 0) + (b.featured ? 1 : 0);
        return scoreB - scoreA;
      });
  }, [publishedProperties, filters]);

  const activeFilterCount = [
    filters.transaction !== 'all',
    filters.propertyType !== 'all',
    filters.district && filters.district !== 'All Districts',
    filters.location !== '',
    filters.minPrice > 0,
    filters.maxPrice < 3000000000,
    filters.bedrooms !== 'any',
    filters.bathrooms !== 'any',
    filters.features.length > 0,
    filters.verification === 'verified_only'
  ].filter(Boolean).length;

  return (
    <div className="min-h-screen bg-white dark:bg-[#0B0B0C] pb-24 transition-colors duration-200">
      <SearchBar
        variant="compact"
        onOpenAdvancedFilters={() => setIsFilterDrawerOpen(true)}
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">
        {/* Top Controls & Results Summary */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8 pb-6 border-b border-stone-200 dark:border-stone-800">
          <div>
            <h1 className="text-2xl sm:text-3xl font-serif font-bold text-[#0B0B0C] dark:text-white">
              {filters.transaction === 'buy'
                ? 'Properties for Sale'
                : filters.transaction === 'rent'
                ? 'Properties for Rent'
                : 'All Properties'}{' '}
              {filters.location
                ? `in "${filters.location}"`
                : filters.district && filters.district !== 'All Districts'
                ? `in ${filters.district}`
                : 'in Uganda'}
            </h1>
            <p className="text-sm text-stone-500 dark:text-stone-400 mt-1">
              {isDataLoading ? (
                'Loading verified properties...'
              ) : (
                <>
                  Showing{' '}
                  <span className="font-semibold text-[#0B0B0C] dark:text-white tabular-nums">
                    {filteredProperties.length}
                  </span>{' '}
                  available listings
                </>
              )}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Currency Switcher */}
            <div className="inline-flex bg-stone-100 dark:bg-stone-900 border border-stone-200 dark:border-stone-700 p-1 rounded-xl text-xs font-bold">
              <button
                type="button"
                onClick={() => setDisplayCurrency('UGX')}
                className={`px-2.5 py-1.5 rounded-lg transition-colors cursor-pointer ${
                  displayCurrency === 'UGX'
                    ? 'bg-[#D4AF37] text-[#0B0B0C]'
                    : 'text-stone-600 dark:text-stone-300'
                }`}
              >
                UGX
              </button>
              <button
                type="button"
                onClick={() => setDisplayCurrency('USD')}
                className={`px-2.5 py-1.5 rounded-lg transition-colors cursor-pointer ${
                  displayCurrency === 'USD'
                    ? 'bg-[#D4AF37] text-[#0B0B0C]'
                    : 'text-stone-600 dark:text-stone-300'
                }`}
              >
                USD
              </button>
            </div>

            {/* View Mode Toggle */}
            <div className="flex bg-stone-100 dark:bg-stone-900 p-1 rounded-xl border border-stone-200 dark:border-stone-800">
              <button
                onClick={() => setViewMode('grid')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  viewMode === 'grid'
                    ? 'bg-white dark:bg-[#0B0B0C] text-[#0B0B0C] dark:text-white shadow-sm'
                    : 'text-stone-600 dark:text-stone-400 hover:text-[#0B0B0C] dark:hover:text-white'
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                Grid
              </button>
              <button
                onClick={() => setViewMode('map')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  viewMode === 'map'
                    ? 'bg-white dark:bg-[#0B0B0C] text-[#0B0B0C] dark:text-white shadow-sm'
                    : 'text-stone-600 dark:text-stone-400 hover:text-[#0B0B0C] dark:hover:text-white'
                }`}
              >
                <MapIcon className="w-3.5 h-3.5" />
                Map
              </button>
            </div>

            {/* Verified Only Quick Toggle */}
            <button
              onClick={() =>
                setFilters({
                  verification:
                    filters.verification === 'verified_only' ? 'all' : 'verified_only'
                })
              }
              className={`flex items-center gap-1.5 px-3.5 py-2 border rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                filters.verification === 'verified_only'
                  ? 'border-[#D4AF37] bg-[#0B0B0C] text-[#D4AF37] font-bold shadow-xs'
                  : 'border-stone-200 dark:border-stone-700 bg-white dark:bg-[#111215] text-stone-600 dark:text-stone-300 hover:bg-stone-50 dark:hover:bg-stone-800'
              }`}
            >
              <ShieldCheck className="w-4 h-4 text-[#D4AF37]" />
              Verified Only
            </button>

            {/* Filter Drawer Button */}
            <button
              onClick={() => setIsFilterDrawerOpen(true)}
              className="flex items-center gap-2 px-4 py-2 bg-white dark:bg-[#111215] border border-stone-200 dark:border-stone-700 rounded-xl text-sm font-medium text-stone-700 dark:text-stone-200 hover:bg-stone-50 dark:hover:bg-stone-800 shadow-sm cursor-pointer"
            >
              <SlidersHorizontal className="w-4 h-4 text-[#D4AF37]" />
              <span>Filters</span>
              {activeFilterCount > 0 && (
                <span className="w-5 h-5 rounded-full bg-[#D4AF37] text-[#0B0B0C] font-bold text-xs flex items-center justify-center tabular-nums">
                  {activeFilterCount}
                </span>
              )}
            </button>

            {/* Sort Dropdown */}
            <div className="relative flex items-center bg-white dark:bg-[#111215] border border-stone-200 dark:border-stone-700 rounded-xl px-3.5 py-2 shadow-sm">
              <ArrowUpDown className="w-4 h-4 text-stone-400 dark:text-stone-500 mr-2 pointer-events-none" />
              <select
                value={filters.sortBy}
                onChange={(e) =>
                  setFilters({
                    sortBy: e.target.value as FilterState['sortBy']
                  })
                }
                className="appearance-none bg-transparent text-sm font-medium text-stone-700 dark:text-stone-200 pr-4 focus:outline-none cursor-pointer [&>option]:bg-white dark:[&>option]:bg-stone-900"
              >
                <option value="recommended">Recommended</option>
                <option value="newest">Newest Listed</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
              </select>
            </div>
          </div>
        </div>

        {/* Active Filter Pills */}
        {activeFilterCount > 0 && (
          <div className="flex flex-wrap items-center gap-2 mb-8">
            <span className="text-xs font-medium text-stone-500 dark:text-stone-400 mr-1">
              Active filters:
            </span>

            {filters.transaction !== 'all' && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-stone-100 dark:bg-stone-900 text-[#0B0B0C] dark:text-stone-100 border border-[#D4AF37]/50">
                {filters.transaction === 'buy' ? 'For Sale' : 'For Rent'}
                <button
                  onClick={() => setFilters({ transaction: 'all' })}
                  className="hover:text-[#D4AF37] font-bold cursor-pointer"
                >
                  ×
                </button>
              </span>
            )}

            {filters.propertyType !== 'all' && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-stone-100 dark:bg-stone-900 text-[#0B0B0C] dark:text-stone-100 border border-[#D4AF37]/50">
                Type: {filters.propertyType}
                <button
                  onClick={() => setFilters({ propertyType: 'all' })}
                  className="hover:text-[#D4AF37] font-bold cursor-pointer"
                >
                  ×
                </button>
              </span>
            )}

            {filters.district && filters.district !== 'All Districts' && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-stone-100 dark:bg-stone-900 text-[#0B0B0C] dark:text-stone-100 border border-[#D4AF37]/50">
                District: {filters.district}
                <button
                  onClick={() => setFilters({ district: 'All Districts' })}
                  className="hover:text-[#D4AF37] font-bold cursor-pointer"
                >
                  ×
                </button>
              </span>
            )}

            {filters.location !== '' && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-stone-100 dark:bg-stone-900 text-[#0B0B0C] dark:text-stone-100 border border-[#D4AF37]/50">
                Area: {filters.location}
                <button
                  onClick={() => setFilters({ location: '' })}
                  className="hover:text-[#D4AF37] font-bold cursor-pointer"
                >
                  ×
                </button>
              </span>
            )}

            {filters.bedrooms !== 'any' && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-stone-100 dark:bg-stone-900 text-[#0B0B0C] dark:text-stone-100 border border-[#D4AF37]/50">
                {filters.bedrooms}+ Beds
                <button
                  onClick={() => setFilters({ bedrooms: 'any' })}
                  className="hover:text-[#D4AF37] font-bold cursor-pointer"
                >
                  ×
                </button>
              </span>
            )}

            {filters.verification === 'verified_only' && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-stone-100 dark:bg-stone-900 text-[#0B0B0C] dark:text-stone-100 border border-[#D4AF37]/50">
                Verified Only
                <button
                  onClick={() => setFilters({ verification: 'all' })}
                  className="hover:text-[#D4AF37] font-bold cursor-pointer"
                >
                  ×
                </button>
              </span>
            )}

            <button
              onClick={resetFilters}
              className="text-xs font-medium text-stone-500 dark:text-stone-400 hover:text-[#0B0B0C] dark:hover:text-white underline ml-2 cursor-pointer"
            >
              Clear all
            </button>
          </div>
        )}

        {/* Results Grid, Pulsing Skeletons, Error State, or Empty State */}
        {isDataLoading ? (
          <PropertyGridSkeleton count={6} columns={3} />
        ) : serviceError ? (
          <div className="bg-white dark:bg-[#111215] rounded-2xl border border-rose-200 dark:border-rose-900/60 p-12 text-center max-w-lg mx-auto my-12 shadow-sm">
            <AlertCircle className="w-10 h-10 text-rose-600 dark:text-rose-400 mx-auto mb-3" />
            <h3 className="text-xl font-bold text-[#0B0B0C] dark:text-white mb-2">
              Unable to load properties
            </h3>
            <p className="text-stone-500 dark:text-stone-400 mb-6 text-sm leading-relaxed">
              {serviceError}
            </p>
            <button
              onClick={() => void refreshProperties()}
              className="inline-flex items-center gap-2 px-6 py-3 bg-[#D4AF37] hover:bg-[#e2c56e] text-[#0B0B0C] font-bold rounded-xl transition-colors shadow-xs cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              Retry Loading
            </button>
          </div>
        ) : filteredProperties.length > 0 ? (
          viewMode === 'map' ? (
            <div className="mb-12 h-[540px]">
              <InteractiveAreaMap
                properties={filteredProperties}
                onSelectProperty={(p) => navigateTo(`/properties/${p.slug}`)}
              />
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredProperties.map((property) => (
                <PropertyCard key={property.id} property={property} />
              ))}
            </div>
          )
        ) : (
          <div className="bg-white dark:bg-[#111215] rounded-2xl border border-stone-200 dark:border-stone-800 p-12 text-center max-w-lg mx-auto my-12 shadow-sm">
            <div className="w-16 h-16 bg-stone-100 dark:bg-stone-800 text-[#D4AF37] rounded-full flex items-center justify-center mx-auto mb-4">
              <MapPin className="w-8 h-8" />
            </div>
            <h3 className="text-xl font-serif font-bold text-[#0B0B0C] dark:text-white mb-2">
              {publishedProperties.length === 0
                ? 'No properties are currently available.'
                : 'No matching properties found'}
            </h3>
            <p className="text-stone-500 dark:text-stone-400 mb-8 leading-relaxed text-sm">
              {publishedProperties.length === 0
                ? 'Check back soon or contact our Rubaga Road office to inquire about upcoming verified real estate on TYGA ESTATES.'
                : "We couldn't find any properties matching your exact criteria. Try broadening your location search or adjusting your price filters."}
            </p>
            {activeFilterCount > 0 ? (
              <button
                onClick={resetFilters}
                className="inline-flex items-center gap-2 px-6 py-3 bg-[#D4AF37] hover:bg-[#e2c56e] text-[#0B0B0C] font-bold rounded-xl transition-colors shadow-xs cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                Reset All Filters
              </button>
            ) : currentUser?.role === 'admin' ? (
              <button
                onClick={() => navigateTo('/list-property')}
                className="inline-flex items-center gap-2 px-6 py-3 bg-[#D4AF37] hover:bg-[#e2c56e] text-[#0B0B0C] font-bold rounded-xl transition-colors shadow-xs cursor-pointer"
              >
                List a Property
              </button>
            ) : (
              <button
                onClick={() => navigateTo('/contact')}
                className="inline-flex items-center gap-2 px-6 py-3 bg-[#D4AF37] hover:bg-[#e2c56e] text-[#0B0B0C] font-bold rounded-xl transition-colors shadow-xs cursor-pointer"
              >
                Contact Concierge
              </button>
            )}
          </div>
        )}
      </div>

      <FilterDrawer
        isOpen={isFilterDrawerOpen}
        onClose={() => setIsFilterDrawerOpen(false)}
      />
    </div>
  );
};
