import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { Property } from '../types/property';
import { propertyService } from '../services/propertyService';
import { PropertyGallery } from '../components/PropertyGallery';
import { PropertyCard } from '../components/PropertyCard';
import { PropertyDetailSkeleton } from '../components/PropertyCardSkeleton';
import { ContactAgentModal } from '../components/ContactAgentModal';
import { VerificationPanel } from '../components/VerificationPanel';
import { PropertyInsights } from '../components/PropertyInsights';
import { NotFoundView } from './NotFoundView';
import {
  formatConvertedPriceDisplay,
  formatPriceDisplay,
  isUuid
} from '../utils/formatters';
import {
  TYGA_ESTATES_CONFIG,
  buildPropertyInquiryWhatsAppMessage,
  getTygaEstatesWhatsAppUrl
} from '../config/company';
import {
  applySeoMetadata,
  buildPropertyListingJsonLd,
  buildPropertySeoSummary,
  getCanonicalUrl,
  getLivePropertyUrl
} from '../utils/seo';
import {
  ArrowLeft,
  Heart,
  Share2,
  MapPin,
  Bed,
  Bath,
  Car,
  Maximize,
  ShieldCheck,
  Calendar,
  Phone,
  MessageSquare,
  CheckCircle2,
  Building2,
  Sparkles,
  Scale,
  Check,
  Clock,
  AlertCircle,
  BookmarkCheck
} from 'lucide-react';

interface PropertyDetailViewProps {
  slug?: string;
}

export const PropertyDetailView: React.FC<PropertyDetailViewProps> = ({ slug }) => {
  const {
    properties,
    isDataLoading,
    getPropertyBySlug,
    getPropertyById,
    navigateTo,
    isPropertySaved,
    toggleSaveProperty,
    showToast,
    displayCurrency,
    setDisplayCurrency,
    openViewingModal,
    openBookingModal
  } = useApp();

  const [isContactAgentModalOpen, setIsContactAgentModalOpen] = useState(false);
  const [contactAgentDefaultTab, setContactAgentDefaultTab] = useState<
    'call' | 'whatsapp' | 'message'
  >('call');
  const [copied, setCopied] = useState(false);
  const [fetchedProperty, setFetchedProperty] = useState<Property | null>(null);
  const [isFetchingBySlug, setIsFetchingBySlug] = useState(false);

  const contextProperty = slug
    ? getPropertyBySlug(slug) || (isUuid(slug) ? getPropertyById(slug) : undefined)
    : properties[0];
  const property = contextProperty || fetchedProperty;

  useEffect(() => {
    if (!slug || contextProperty) {
      setFetchedProperty(null);
      return;
    }

    let isMounted = true;
    setIsFetchingBySlug(true);

    const lookup = async () => {
      let found = await propertyService.getPropertyBySlug(slug);
      if (!found && isUuid(slug)) {
        found = await propertyService.getPropertyById(slug);
      }
      return found;
    };

    lookup()
      .then((loaded) => {
        if (isMounted) {
          setFetchedProperty(loaded);
        }
      })
      .catch(() => {
        if (isMounted) {
          setFetchedProperty(null);
        }
      })
      .finally(() => {
        if (isMounted) {
          setIsFetchingBySlug(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [slug, contextProperty]);

  // Canonicalize raw UUID visits to human-readable /properties/[slug] and update dynamic SEO/OG/JSON-LD
  useEffect(() => {
    if (!property) return;

    if (
      typeof window !== 'undefined' &&
      slug &&
      property.slug &&
      slug !== property.slug &&
      isUuid(slug)
    ) {
      window.history.replaceState(null, '', `/properties/${property.slug}`);
    }

    const seoSummary = buildPropertySeoSummary(property);
    const canonicalPath = `/properties/${property.slug || property.id}`;
    const canonicalUrl = getCanonicalUrl(canonicalPath);
    const primaryImg = Array.isArray(property.images) ? property.images[0] : undefined;

    applySeoMetadata({
      title: seoSummary.title,
      description: seoSummary.description,
      canonicalPath,
      image: primaryImg,
      jsonLd: buildPropertyListingJsonLd(property, canonicalUrl)
    });
  }, [property, slug]);

  if (isDataLoading || isFetchingBySlug) {
    return <PropertyDetailSkeleton />;
  }

  if (!property) {
    return (
      <NotFoundView
        title="Property Not Found"
        message="The property listing you are looking for might have been sold, removed, or its link may have changed."
      />
    );
  }

  const isSaved = isPropertySaved(property.id);

  const similarProperties = properties
    .filter(
      (p) =>
        p.id !== property.id &&
        p.listingStatus === 'published' &&
        (p.propertyType === property.propertyType || p.location === property.location)
    )
    .slice(0, 3);

  const livePropertyUrl = getLivePropertyUrl(property.slug || property.id);

  const handleShare = async () => {
    const shareTitle = `${property.title} | TYGA ESTATES`;
    const shareText = `${property.title} in ${property.location}, ${property.district}`;
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: shareTitle,
          text: shareText,
          url: livePropertyUrl
        });
        return;
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') return;
      }
    }
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      navigator.clipboard.writeText(livePropertyUrl).catch(() => {});
    }
    setCopied(true);
    showToast('Property link copied to clipboard', 'success');
    setTimeout(() => setCopied(false), 2000);
  };

  const handleScheduleViewingClick = () => {
    openViewingModal(property);
  };

  const handleBookPropertyClick = () => {
    openBookingModal(property);
  };

  const openContactAgent = (tab: 'call' | 'whatsapp' | 'message') => {
    setContactAgentDefaultTab(tab);
    setIsContactAgentModalOpen(true);
  };

  const sourceCurrency = property.currency || 'UGX';
  const displayedPrice = formatConvertedPriceDisplay(
    property.price,
    sourceCurrency,
    displayCurrency,
    property.transaction,
    property.pricePeriod,
    false
  );
  const secondaryCurrency = displayCurrency === 'UGX' ? 'USD' : 'UGX';
  const secondaryPrice = formatConvertedPriceDisplay(
    property.price,
    sourceCurrency,
    secondaryCurrency,
    property.transaction,
    property.pricePeriod,
    true
  );

  const whatsappDirectUrl = getTygaEstatesWhatsAppUrl(
    TYGA_ESTATES_CONFIG.contacts.airtel.whatsappNumber,
    buildPropertyInquiryWhatsAppMessage(
      property.title,
      `${property.location}, ${property.district}`,
      formatPriceDisplay(
        property.price,
        property.transaction,
        property.pricePeriod,
        sourceCurrency,
        true
      ),
      livePropertyUrl
    )
  );

  const features = Array.isArray(property.features) ? property.features : [];

  return (
    <div className="min-h-screen bg-white dark:bg-[#0B0B0C] pb-24 transition-colors duration-200">
      {/* Sticky Breadcrumb & Action Bar */}
      <div className="bg-white/95 dark:bg-[#111215]/95 backdrop-blur-md border-b border-stone-200 dark:border-stone-800 sticky top-20 z-30 transition-colors duration-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <button
            onClick={() => navigateTo('/properties')}
            className="flex items-center gap-2 text-stone-600 dark:text-stone-300 hover:text-[#0B0B0C] dark:hover:text-white font-medium text-sm transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4 text-[#D4AF37]" />
            <span>Back to properties</span>
          </button>

          <div className="flex items-center gap-2.5">
            {/* Inline Currency Toggle */}
            <div className="hidden sm:inline-flex items-center rounded-xl bg-stone-100 dark:bg-stone-900 border border-stone-200 dark:border-stone-700 p-0.5 text-xs font-bold">
              <button
                type="button"
                onClick={() => setDisplayCurrency('UGX')}
                className={`px-2.5 py-1 rounded-lg transition-colors cursor-pointer ${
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
                className={`px-2.5 py-1 rounded-lg transition-colors cursor-pointer ${
                  displayCurrency === 'USD'
                    ? 'bg-[#D4AF37] text-[#0B0B0C]'
                    : 'text-stone-600 dark:text-stone-300'
                }`}
              >
                USD
              </button>
            </div>

            <button
              onClick={handleShare}
              className="flex items-center gap-2 px-3.5 py-2 rounded-xl border border-stone-200 dark:border-stone-700 text-stone-700 dark:text-stone-300 hover:bg-stone-50 dark:hover:bg-stone-800 text-sm font-medium transition-colors cursor-pointer"
            >
              {copied ? (
                <Check className="w-4 h-4 text-[#D4AF37]" />
              ) : (
                <Share2 className="w-4 h-4" />
              )}
              <span className="hidden sm:inline">{copied ? 'Copied Link' : 'Share'}</span>
            </button>

            <button
              onClick={() => {
                void toggleSaveProperty(property.id);
              }}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-xl border text-sm font-medium transition-colors cursor-pointer ${
                isSaved
                  ? 'border-red-200 dark:border-red-900/50 bg-red-50 dark:bg-red-950/50 text-red-600 dark:text-red-400'
                  : 'border-stone-200 dark:border-stone-700 text-stone-700 dark:text-stone-300 hover:bg-stone-50 dark:hover:bg-stone-800'
              }`}
            >
              <Heart className={`w-4 h-4 ${isSaved ? 'fill-red-500 text-red-500' : ''}`} />
              <span className="hidden sm:inline">{isSaved ? 'Saved' : 'Save'}</span>
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
        {property.listingStatus !== 'published' && (
          <div className="mb-6 p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-[#D4AF37]/50 flex items-center gap-3 text-amber-950 dark:text-amber-200 text-sm">
            <Clock className="w-5 h-5 shrink-0 text-[#D4AF37]" />
            <div>
              <strong className="font-semibold capitalize">
                {property.listingStatus} Listing Preview:
              </strong>{' '}
              This property is currently {property.listingStatus} and is awaiting verification review before appearing in public search results.
            </div>
          </div>
        )}

        {/* Gallery */}
        <PropertyGallery images={property.images} title={property.title} />

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-10 mt-8">
          {/* Left Column: Details */}
          <div className="lg:col-span-2 space-y-10">
            <div className="bg-white dark:bg-[#111215] p-6 sm:p-8 rounded-2xl border border-stone-200/90 dark:border-stone-800 shadow-sm">
              <div className="flex flex-wrap items-center gap-2 mb-4">
                <span
                  className={`px-3 py-1 rounded-md text-xs font-bold tracking-wide uppercase ${
                    property.transaction === 'buy'
                      ? 'bg-[#D4AF37] text-[#0B0B0C]'
                      : 'bg-[#0B0B0C] text-[#D4AF37] border border-[#D4AF37]/50'
                  }`}
                >
                  {property.transaction === 'buy' ? 'For Sale' : 'For Rent'}
                </span>
                <span className="px-3 py-1 rounded-md text-xs font-semibold bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-300">
                  {property.propertyType}
                </span>
                {property.tenure && (
                  <span className="px-3 py-1 rounded-md text-xs font-semibold bg-stone-100 dark:bg-stone-800 text-[#0B0B0C] dark:text-[#D4AF37] border border-stone-200 dark:border-[#D4AF37]/30 flex items-center gap-1">
                    <Scale className="w-3.5 h-3.5 text-[#D4AF37]" />
                    <span>{property.tenure} Title</span>
                  </span>
                )}
                {property.verificationStatus === 'verified' && (
                  <span className="px-3 py-1 rounded-md text-xs font-semibold bg-[#0B0B0C] text-white flex items-center gap-1 border border-[#D4AF37]/50">
                    <ShieldCheck className="w-3.5 h-3.5 text-[#D4AF37]" />
                    <span>Verified Listing</span>
                  </span>
                )}
                {property.verificationStatus === 'pending' && (
                  <span className="px-3 py-1 rounded-md text-xs font-semibold bg-amber-50 dark:bg-amber-950 text-amber-800 dark:text-amber-300 flex items-center gap-1 border border-amber-200 dark:border-amber-800/50">
                    <Clock className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                    <span>Verification Pending</span>
                  </span>
                )}
                {property.verificationStatus === 'unverified' && (
                  <span className="px-3 py-1 rounded-md text-xs font-semibold bg-stone-100 dark:bg-stone-800 text-stone-600 dark:text-stone-400 flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5" /> Unverified
                  </span>
                )}
                <span className="px-3 py-1 rounded-md text-xs font-medium bg-stone-100 dark:bg-stone-800 text-stone-600 dark:text-stone-400 ml-auto">
                  Listed {property.dateAdded}
                </span>
              </div>

              <h1 className="text-2xl sm:text-3xl font-serif font-bold text-[#0B0B0C] dark:text-white mb-3 leading-tight">
                {property.title}
              </h1>

              <div className="flex items-center text-stone-600 dark:text-stone-400 text-base mb-6">
                <MapPin className="w-5 h-5 mr-2 text-[#D4AF37] shrink-0" />
                <span>
                  {property.address ? `${property.address}, ` : ''}
                  {property.location}, {property.district}
                </span>
              </div>

              <div className="pt-6 border-t border-stone-100 dark:border-stone-800 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div>
                  <p className="text-xs text-stone-400 dark:text-stone-500 uppercase tracking-wider font-semibold mb-1">
                    Asking Price ({displayCurrency})
                  </p>
                  <p className="text-3xl sm:text-4xl font-bold text-[#0B0B0C] dark:text-[#D4AF37] tracking-tight tabular-nums">
                    {displayedPrice}
                  </p>
                  <p className="text-xs text-stone-500 dark:text-stone-400 mt-1 tabular-nums">
                    Approx. {secondaryPrice}
                  </p>
                </div>

                {/* Key Specs */}
                <div className="flex flex-wrap items-center gap-6 bg-stone-50 dark:bg-[#0B0B0C] px-5 py-3 rounded-xl border border-stone-200/80 dark:border-stone-800">
                  {property.bedrooms > 0 && (
                    <div className="flex items-center gap-2">
                      <Bed className="w-5 h-5 text-[#D4AF37]" />
                      <div>
                        <p className="text-sm font-bold text-[#0B0B0C] dark:text-white leading-none tabular-nums">
                          {property.bedrooms}
                        </p>
                        <p className="text-[10px] text-stone-500 dark:text-stone-400 uppercase">
                          Beds
                        </p>
                      </div>
                    </div>
                  )}
                  {property.bathrooms > 0 && (
                    <div className="flex items-center gap-2">
                      <Bath className="w-5 h-5 text-[#D4AF37]" />
                      <div>
                        <p className="text-sm font-bold text-[#0B0B0C] dark:text-white leading-none tabular-nums">
                          {property.bathrooms}
                        </p>
                        <p className="text-[10px] text-stone-500 dark:text-stone-400 uppercase">
                          Baths
                        </p>
                      </div>
                    </div>
                  )}
                  {property.parking > 0 && (
                    <div className="flex items-center gap-2">
                      <Car className="w-5 h-5 text-[#D4AF37]" />
                      <div>
                        <p className="text-sm font-bold text-[#0B0B0C] dark:text-white leading-none tabular-nums">
                          {property.parking}
                        </p>
                        <p className="text-[10px] text-stone-500 dark:text-stone-400 uppercase">
                          Parking
                        </p>
                      </div>
                    </div>
                  )}
                  {(property.buildingSizeSqm !== undefined ||
                    property.landSizeDecimals !== undefined) && (
                    <div className="flex items-center gap-2">
                      <Maximize className="w-5 h-5 text-[#D4AF37]" />
                      <div>
                        <p className="text-sm font-bold text-[#0B0B0C] dark:text-white leading-none tabular-nums">
                          {property.buildingSizeSqm
                            ? `${property.buildingSizeSqm} m²`
                            : `${property.landSizeDecimals} Decimals`}
                        </p>
                        <p className="text-[10px] text-stone-500 dark:text-stone-400 uppercase">
                          Size
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Ugandan Specific Highlights */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {property.tenure && (
                <div className="bg-white dark:bg-[#111215] p-5 rounded-2xl border border-stone-200/80 dark:border-stone-800 flex items-start gap-3.5">
                  <div className="w-10 h-10 rounded-xl bg-[#0B0B0C] text-[#D4AF37] border border-[#D4AF37]/30 flex items-center justify-center shrink-0">
                    <Scale className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-xs text-stone-400 dark:text-stone-500 font-medium uppercase">
                      Land Tenure
                    </p>
                    <p className="font-bold text-[#0B0B0C] dark:text-white mt-0.5">
                      {property.tenure}
                    </p>
                  </div>
                </div>
              )}

              {property.landSizeDecimals !== undefined && (
                <div className="bg-white dark:bg-[#111215] p-5 rounded-2xl border border-stone-200/80 dark:border-stone-800 flex items-start gap-3.5">
                  <div className="w-10 h-10 rounded-xl bg-[#0B0B0C] text-[#D4AF37] border border-[#D4AF37]/30 flex items-center justify-center shrink-0">
                    <Maximize className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-xs text-stone-400 dark:text-stone-500 font-medium uppercase">
                      Plot Size
                    </p>
                    <p className="font-bold text-[#0B0B0C] dark:text-white mt-0.5 tabular-nums">
                      {property.landSizeDecimals} Decimals
                    </p>
                  </div>
                </div>
              )}

              {property.furnished !== undefined && (
                <div className="bg-white dark:bg-[#111215] p-5 rounded-2xl border border-stone-200/80 dark:border-stone-800 flex items-start gap-3.5">
                  <div className="w-10 h-10 rounded-xl bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-[#D4AF37] flex items-center justify-center shrink-0">
                    <Sparkles className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-xs text-stone-400 dark:text-stone-500 font-medium uppercase">
                      Furnishing
                    </p>
                    <p className="font-bold text-[#0B0B0C] dark:text-white mt-0.5">
                      {property.furnished ? 'Fully Furnished' : 'Unfurnished'}
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* Description */}
            <div className="bg-white dark:bg-[#111215] p-6 sm:p-8 rounded-2xl border border-stone-200/80 dark:border-stone-800 shadow-sm">
              <h2 className="text-xl font-serif font-bold text-[#0B0B0C] dark:text-white mb-4">
                About this property
              </h2>
              <div className="prose prose-stone dark:prose-invert max-w-none text-stone-600 dark:text-stone-300 leading-relaxed whitespace-pre-line">
                {property.description}
              </div>
            </div>

            {/* Verification & Trust Panel */}
            <VerificationPanel property={property} />

            {/* Features & Amenities */}
            {features.length > 0 && (
              <div className="bg-white dark:bg-[#111215] p-6 sm:p-8 rounded-2xl border border-stone-200/80 dark:border-stone-800 shadow-sm">
                <h2 className="text-xl font-serif font-bold text-[#0B0B0C] dark:text-white mb-6">
                  Features &amp; Amenities
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                  {features.map((feature, idx) => (
                    <div
                      key={idx}
                      className="flex items-center gap-3 p-3 rounded-xl bg-stone-50 dark:bg-[#0B0B0C] border border-stone-200/70 dark:border-stone-800"
                    >
                      <CheckCircle2 className="w-5 h-5 text-[#D4AF37] shrink-0" />
                      <span className="text-stone-700 dark:text-stone-300 font-medium text-sm">
                        {feature}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Market & Area Insights */}
            <PropertyInsights property={property} />
          </div>

          {/* Right Column: Sticky Concierge & WhatsApp Card */}
          <div className="lg:col-span-1">
            <div className="sticky top-36 space-y-6">
              <div className="bg-white dark:bg-[#111215] p-6 rounded-2xl border border-stone-200/90 dark:border-[#D4AF37]/30 shadow-xl shadow-black/5 dark:shadow-none">
                <div className="flex items-center gap-4 pb-6 border-b border-stone-100 dark:border-stone-800 mb-6">
                  <div className="relative">
                    <div className="w-14 h-14 rounded-2xl bg-[#0B0B0C] border border-[#D4AF37]/40 text-[#D4AF37] flex items-center justify-center font-bold text-xl shadow-inner">
                      <Building2 className="w-7 h-7" />
                    </div>
                    <div
                      className="absolute -bottom-1 -right-1 bg-white dark:bg-[#111215] rounded-full p-0.5"
                      title="Verified TYGA ESTATES Coordinator"
                    >
                      <ShieldCheck className="w-5 h-5 text-[#D4AF37]" />
                    </div>
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="font-serif font-bold text-[#0B0B0C] dark:text-white text-base truncate">
                      TYGA ESTATES Desk
                    </h3>
                    <p className="text-xs text-stone-500 dark:text-stone-400 font-medium mt-0.5">
                      Rubaga Road Concierge &amp; Viewings
                    </p>
                    <span className="inline-block mt-1 text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded bg-[#0B0B0C] text-[#D4AF37] border border-[#D4AF37]/40">
                      Verified Safe Contact
                    </span>
                  </div>
                </div>

                {/* Primary Gold Action: Book This Property */}
                <button
                  type="button"
                  onClick={handleBookPropertyClick}
                  className="w-full py-4 px-6 bg-[#D4AF37] hover:bg-[#e2c56e] text-[#0B0B0C] rounded-xl font-bold transition-all flex items-center justify-center gap-2 shadow-md mb-3 text-base cursor-pointer"
                >
                  <BookmarkCheck className="w-5 h-5 stroke-[2.3]" />
                  <span>Book This Property</span>
                </button>

                {/* Secondary Action: Schedule Viewing */}
                <button
                  type="button"
                  onClick={handleScheduleViewingClick}
                  className="w-full py-3.5 px-6 bg-[#0B0B0C] hover:bg-stone-900 text-white border border-stone-800 dark:border-[#D4AF37]/30 rounded-xl font-semibold transition-all flex items-center justify-center gap-2 mb-3 text-sm cursor-pointer"
                >
                  <Calendar className="w-4 h-4 text-[#D4AF37]" />
                  <span>Schedule a Viewing</span>
                </button>

                {/* Direct WhatsApp Inquiry CTA */}
                <a
                  href={whatsappDirectUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full py-3 px-6 border border-stone-200 dark:border-stone-700 hover:border-[#D4AF37] text-[#0B0B0C] dark:text-[#D4AF37] rounded-xl font-bold transition-all flex items-center justify-center gap-2 mb-3 text-sm"
                >
                  <MessageSquare className="w-4 h-4 text-[#D4AF37]" />
                  <span>Inquire on WhatsApp</span>
                </a>

                <p className="text-center text-xs text-stone-400 dark:text-stone-500 mb-5">
                  Bookings &amp; escorted inspections coordinated directly by TYGA ESTATES
                </p>

                <div className="grid grid-cols-2 gap-3 pt-5 border-t border-stone-100 dark:border-stone-800">
                  <button
                    onClick={() => openContactAgent('call')}
                    className="py-3 px-3 border border-stone-200 dark:border-stone-700 hover:border-[#D4AF37] hover:bg-stone-50 dark:hover:bg-stone-800 text-stone-700 dark:text-stone-200 rounded-xl font-medium text-xs transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Phone className="w-4 h-4 text-[#D4AF37]" />
                    <span>Direct Call</span>
                  </button>
                  <button
                    onClick={() => openContactAgent('whatsapp')}
                    className="py-3 px-3 bg-stone-100 dark:bg-stone-800 hover:bg-stone-200 dark:hover:bg-stone-700 text-[#0B0B0C] dark:text-[#D4AF37] rounded-xl font-bold text-xs transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <MessageSquare className="w-4 h-4 text-[#D4AF37]" />
                    <span>Airtel / MTN</span>
                  </button>
                </div>

                <button
                  onClick={() => openContactAgent('message')}
                  className="w-full mt-3 py-2.5 px-4 bg-stone-100 dark:bg-stone-800 hover:bg-stone-200 dark:hover:bg-stone-700 text-stone-700 dark:text-stone-300 rounded-xl font-medium text-xs transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  Send Direct Inquiry to TYGA ESTATES
                </button>

                <div className="mt-4 p-3 bg-stone-50 dark:bg-[#0B0B0C] rounded-xl border border-stone-200/70 dark:border-stone-800 text-[11px] text-stone-500 dark:text-stone-400 leading-relaxed">
                  Lister and owner contact records are confidential and managed under audited inspection agreements by TYGA ESTATES.
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Similar Properties */}
        {similarProperties.length > 0 && (
          <div className="mt-20 pt-12 border-t border-stone-200 dark:border-stone-800">
            <h2 className="text-2xl font-serif font-bold text-[#0B0B0C] dark:text-white mb-8">
              Similar Properties You Might Like
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {similarProperties.map((p) => (
                <PropertyCard key={p.id} property={p} />
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Contact Agent Modal */}
      <ContactAgentModal
        isOpen={isContactAgentModalOpen}
        onClose={() => setIsContactAgentModalOpen(false)}
        property={property}
        defaultTab={contactAgentDefaultTab}
      />
    </div>
  );
};
