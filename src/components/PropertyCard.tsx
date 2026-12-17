import React from 'react';
import { Property } from '../types/property';
import { formatConvertedPriceDisplay } from '../utils/formatters';
import {
  TYGA_ESTATES_CONFIG,
  buildPropertyInquiryWhatsAppMessage,
  getTygaEstatesWhatsAppUrl
} from '../config/company';
import { getLivePropertyUrl } from '../utils/seo';
import {
  Heart,
  MapPin,
  Bed,
  Bath,
  Maximize,
  ShieldCheck,
  Building,
  Clock,
  ImageOff,
  Images,
  MessageSquare,
  Scale,
  BookmarkCheck,
  Calendar
} from 'lucide-react';
import { useApp } from '../context/AppContext';

interface PropertyCardProps {
  property: Property;
  onClick?: (property: Property) => void;
}

export const PropertyCard: React.FC<PropertyCardProps> = ({ property, onClick }) => {
  const {
    isPropertySaved,
    toggleSaveProperty,
    navigateTo,
    displayCurrency,
    openBookingModal,
    openViewingModal
  } = useApp();
  const isSaved = isPropertySaved(property.id);

  const handleCardClick = () => {
    if (onClick) {
      onClick(property);
    } else if (property.slug && property.id !== 'preview-temp') {
      navigateTo(`/properties/${property.slug}`);
    } else if (property.id && property.id !== 'preview-temp') {
      navigateTo(`/properties/${property.id}`);
    }
  };

  const handleSaveClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    void toggleSaveProperty(property.id);
  };

  const validImages = Array.isArray(property.images) ? property.images.filter(Boolean) : [];
  const primaryImage = validImages[0] || '';
  const additionalPhotoCount = Math.max(0, validImages.length - 1);

  const advertiserName = property.advertiser?.name || 'Property Representative';
  const advertiserType = property.advertiser?.type || 'Agent';

  const formattedDisplayPrice = formatConvertedPriceDisplay(
    property.price,
    property.currency || 'UGX',
    displayCurrency,
    property.transaction,
    property.pricePeriod,
    true
  );

  const liveUrl = getLivePropertyUrl(property.slug || property.id);
  const whatsappHref = getTygaEstatesWhatsAppUrl(
    TYGA_ESTATES_CONFIG.contacts.airtel.whatsappNumber,
    buildPropertyInquiryWhatsAppMessage(
      property.title,
      `${property.location}, ${property.district}`,
      formattedDisplayPrice,
      liveUrl
    )
  );

  return (
    <article
      onClick={handleCardClick}
      className="group bg-white dark:bg-[#111215] rounded-2xl border border-stone-200/90 dark:border-stone-800 overflow-hidden hover:shadow-xl hover:shadow-black/10 dark:hover:shadow-black/60 hover:border-[#D4AF37]/60 dark:hover:border-[#D4AF37]/50 transition-all duration-300 cursor-pointer flex flex-col h-full"
    >
      {/* Uniform 4:3 Image Container */}
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-stone-100 dark:bg-stone-900 shrink-0">
        {primaryImage ? (
          <img
            src={primaryImage}
            alt={property.title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ease-out"
            loading="lazy"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center text-stone-400 dark:text-stone-500 gap-1.5">
            <ImageOff className="w-7 h-7" />
            <span className="text-xs font-medium">No Image Available</span>
          </div>
        )}

        {/* Top Badges: Transaction (For Sale / For Rent), Tenure Type, & Verification */}
        <div className="absolute top-3 left-3 right-12 flex flex-wrap gap-1.5">
          <span
            className={`px-2.5 py-1 rounded-md text-[11px] font-bold tracking-wide uppercase backdrop-blur-md ${
              property.transaction === 'buy'
                ? 'bg-[#D4AF37] text-[#0B0B0C] shadow-xs'
                : 'bg-[#0B0B0C]/90 text-[#D4AF37] border border-[#D4AF37]/50'
            }`}
          >
            {property.transaction === 'buy' ? 'For Sale' : 'For Rent'}
          </span>

          {property.tenure && (
            <span className="px-2.5 py-1 rounded-md text-[11px] font-semibold bg-[#0B0B0C]/85 text-white border border-white/15 backdrop-blur-md inline-flex items-center gap-1">
              <Scale className="w-3 h-3 text-[#D4AF37]" />
              <span>{property.tenure}</span>
            </span>
          )}

          {property.verificationStatus === 'verified' && (
            <span className="px-2.5 py-1 rounded-md text-[11px] font-semibold bg-white/95 dark:bg-[#0B0B0C]/95 text-[#0B0B0C] dark:text-white backdrop-blur-md flex items-center gap-1 shadow-sm border border-[#D4AF37]/40">
              <ShieldCheck className="w-3.5 h-3.5 text-[#D4AF37]" />
              <span>Verified</span>
            </span>
          )}

          {property.verificationStatus === 'pending' && (
            <span className="px-2.5 py-1 rounded-md text-[11px] font-medium bg-amber-50/95 dark:bg-amber-950/95 text-amber-800 dark:text-amber-300 backdrop-blur-md flex items-center gap-1 shadow-sm border border-amber-300 dark:border-amber-800">
              <Clock className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
              <span>Pending</span>
            </span>
          )}
        </div>

        {/* Save Button */}
        <button
          type="button"
          onClick={handleSaveClick}
          className="absolute top-3 right-3 w-9 h-9 rounded-full bg-white/90 dark:bg-[#0B0B0C]/85 backdrop-blur-md flex items-center justify-center hover:bg-white dark:hover:bg-[#0B0B0C] border border-stone-200/70 dark:border-stone-700 transition-colors shadow-sm cursor-pointer"
          aria-label={isSaved ? 'Remove from saved' : 'Save property'}
        >
          <Heart
            className={`w-4 h-4 transition-colors ${
              isSaved
                ? 'fill-red-500 text-red-500'
                : 'text-stone-700 dark:text-stone-300'
            }`}
          />
        </button>

        {/* Bottom Price & Category Overlay */}
        <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-[#0B0B0C]/90 via-[#0B0B0C]/45 to-transparent p-4 pt-12 flex items-end justify-between gap-2">
          <div className="text-white">
            <p className="text-lg font-bold tracking-tight tabular-nums">
              {formattedDisplayPrice}
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            {additionalPhotoCount > 0 && (
              <span
                className="px-2 py-0.5 rounded bg-black/65 backdrop-blur-md text-white text-[11px] font-medium inline-flex items-center gap-1"
                title={`Main photo shown • +${additionalPhotoCount} more photo(s)`}
              >
                <Images className="w-3 h-3 text-[#D4AF37]" />
                <span>+{additionalPhotoCount}</span>
              </span>
            )}
            <span className="px-2 py-0.5 rounded bg-white/20 backdrop-blur-md text-white text-xs font-medium">
              {property.propertyType}
            </span>
          </div>
        </div>
      </div>

      {/* Content Container */}
      <div className="p-5 flex-1 flex flex-col justify-between">
        <div>
          <div className="flex items-center text-stone-500 dark:text-stone-400 text-xs font-medium mb-1.5">
            <MapPin className="w-3.5 h-3.5 mr-1 text-[#D4AF37] shrink-0" />
            <span className="truncate">
              {property.location}, {property.district}
            </span>
          </div>

          <h3 className="font-semibold text-[#0B0B0C] dark:text-white text-base leading-snug mb-3 line-clamp-2 group-hover:text-[#B89124] dark:group-hover:text-[#D4AF37] transition-colors">
            {property.title}
          </h3>
        </div>

        <div className="space-y-3">
          <div className="h-px bg-stone-100 dark:bg-stone-800" />

          {/* Specifications */}
          <div className="flex items-center justify-between text-stone-600 dark:text-stone-400 text-xs">
            <div className="flex items-center gap-3">
              {property.bedrooms > 0 && (
                <div className="flex items-center gap-1" title="Bedrooms">
                  <Bed className="w-4 h-4 text-stone-400 dark:text-stone-500" />
                  <span className="font-medium tabular-nums">{property.bedrooms}</span>
                </div>
              )}
              {property.bathrooms > 0 && (
                <div className="flex items-center gap-1" title="Bathrooms">
                  <Bath className="w-4 h-4 text-stone-400 dark:text-stone-500" />
                  <span className="font-medium tabular-nums">{property.bathrooms}</span>
                </div>
              )}
              {(property.buildingSizeSqm !== undefined ||
                property.landSizeDecimals !== undefined) && (
                <div className="flex items-center gap-1" title="Size">
                  <Maximize className="w-4 h-4 text-stone-400 dark:text-stone-500" />
                  <span className="font-medium tabular-nums">
                    {property.buildingSizeSqm
                      ? `${property.buildingSizeSqm} sqm`
                      : `${property.landSizeDecimals} dec`}
                  </span>
                </div>
              )}
            </div>

            <span
              className="text-[11px] flex items-center gap-1 text-stone-500 dark:text-stone-400"
              title={advertiserName}
            >
              <Building className="w-3 h-3 text-[#D4AF37]" />
              {advertiserType}
            </span>
          </div>

          {/* Book Property, Schedule Viewing, & Direct WhatsApp Actions */}
          {property.id !== 'preview-temp' && (
            <div className="space-y-2 pt-0.5">
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    openBookingModal(property);
                  }}
                  className="py-2.5 px-2.5 rounded-xl bg-[#D4AF37] hover:bg-[#e2c56e] text-[#0B0B0C] font-bold text-xs transition-colors flex items-center justify-center gap-1.5 shadow-2xs cursor-pointer"
                >
                  <BookmarkCheck className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">Book Property</span>
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    openViewingModal(property);
                  }}
                  className="py-2.5 px-2.5 rounded-xl bg-[#0B0B0C] dark:bg-[#1a1b1f] hover:bg-stone-800 text-white border border-stone-800 dark:border-[#D4AF37]/35 font-semibold text-xs transition-colors flex items-center justify-center gap-1.5 shadow-2xs cursor-pointer"
                >
                  <Calendar className="w-3.5 h-3.5 text-[#D4AF37] shrink-0" />
                  <span className="truncate">Schedule Viewing</span>
                </button>
              </div>
              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}
                className="w-full py-2 px-3 rounded-xl border border-stone-200 dark:border-stone-700/80 hover:border-[#D4AF37] text-stone-700 dark:text-stone-300 hover:text-[#0B0B0C] dark:hover:text-[#D4AF37] font-semibold text-xs transition-colors flex items-center justify-center gap-1.5"
              >
                <MessageSquare className="w-3.5 h-3.5 text-[#D4AF37]" />
                <span>Inquire on WhatsApp</span>
              </a>
            </div>
          )}
        </div>
      </div>
    </article>
  );
};
