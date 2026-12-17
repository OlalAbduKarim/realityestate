import React, { useState, useEffect } from 'react';
import { Property } from '../types/property';
import { useApp } from '../context/AppContext';
import { formatConvertedPriceDisplay, isValidIsoDateString } from '../utils/formatters';
import {
  TYGA_ESTATES_CONFIG,
  getTygaEstatesWhatsAppUrl
} from '../config/company';
import { buildBookingMessage, buildBookingSubject } from '../utils/bookings';
import {
  X,
  BookmarkCheck,
  Calendar,
  Phone,
  Mail,
  User as UserIcon,
  MessageSquare,
  CheckCircle2,
  AlertCircle,
  ShieldCheck,
  MapPin,
  Loader2,
  Building2
} from 'lucide-react';

interface BookPropertyModalProps {
  property: Property;
  isOpen: boolean;
  onClose: () => void;
}

export const BookPropertyModal: React.FC<BookPropertyModalProps> = ({
  property,
  isOpen,
  onClose
}) => {
  const { currentUser, addEnquiry, navigateTo, displayCurrency } = useApp();

  const bookingOptions =
    property.transaction === 'rent'
      ? [
          'Reserve Rental Unit',
          'Book Immediate Move-In',
          'Corporate / Long-Term Lease Booking'
        ]
      : [
          'Reserve Property (Deposit Hold)',
          'Submit Purchase Booking Offer',
          'Cash / Mortgage Pre-Booking'
        ];

  const [name, setName] = useState(currentUser?.name || '');
  const [phone, setPhone] = useState(currentUser?.phone || '+256 7');
  const [email, setEmail] = useState(currentUser?.email || '');
  const [bookingType, setBookingType] = useState(bookingOptions[0]);
  const [preferredDate, setPreferredDate] = useState(() => {
    const nextWeek = new Date();
    nextWeek.setDate(nextWeek.getDate() + 5);
    return nextWeek.toISOString().split('T')[0];
  });
  const [preferredLine, setPreferredLine] = useState<'airtel' | 'airtelAlt' | 'mtn' | 'mtnAlt'>('airtel');
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);

  const { airtel, airtelAlt, mtn, mtnAlt } = TYGA_ESTATES_CONFIG.contacts;
  const currentContact = TYGA_ESTATES_CONFIG.contacts[preferredLine];

  useEffect(() => {
    if (isOpen) {
      setName(currentUser?.name || '');
      setPhone(currentUser?.phone || '+256 7');
      setEmail(currentUser?.email || '');
      setBookingType(
        property.transaction === 'rent'
          ? 'Reserve Rental Unit'
          : 'Reserve Property (Deposit Hold)'
      );
      setNotes('');
      setValidationError(null);
      setIsSubmitting(false);
      setIsSubmitted(false);
    }
  }, [isOpen, currentUser, property.id, property.transaction]);

  if (!isOpen) return null;

  const primaryPhoto = Array.isArray(property.images)
    ? property.images.filter(Boolean)[0] || ''
    : '';
  const formattedPrice = formatConvertedPriceDisplay(
    property.price,
    property.currency || 'UGX',
    displayCurrency,
    property.transaction,
    property.pricePeriod,
    true
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setValidationError(null);

    const trimmedName = name.trim();
    const trimmedPhone = phone.trim();
    const trimmedEmail = email.trim();

    if (!trimmedName) {
      setValidationError('Please enter your full name.');
      return;
    }
    if (!trimmedPhone || trimmedPhone.replace(/\D/g, '').length < 7) {
      setValidationError('Please enter a valid phone or WhatsApp number.');
      return;
    }
    if (!isValidIsoDateString(preferredDate)) {
      setValidationError('Please choose a valid preferred date.');
      return;
    }

    setIsSubmitting(true);
    try {
      await addEnquiry({
        propertyId: property.id,
        propertyTitle: property.title,
        propertyImage: primaryPhoto,
        propertyPrice: property.price,
        propertyLocation: `${property.location}, ${property.district}`,
        customerName: trimmedName,
        customerPhone: trimmedPhone,
        customerEmail: trimmedEmail || currentUser?.email || undefined,
        subject: buildBookingSubject(property.title, bookingType),
        message: buildBookingMessage({
          bookingType,
          preferredDate,
          preferredNetwork: currentContact.network,
          contactNumber: currentContact.displayNumber,
          notes
        })
      });
      setIsSubmitted(true);
    } catch (err) {
      setValidationError(
        err instanceof Error
          ? err.message
          : 'Unable to submit your booking request. Please try again.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClose = () => {
    setIsSubmitted(false);
    setValidationError(null);
    onClose();
  };

  const whatsappBookingConfirmMsg = `Hello TYGA ESTATES, I have just booked "${property.title}" in ${property.location}, ${property.district} (${formattedPrice}) under "${bookingType}" for ${preferredDate}. My name is ${name || 'Client'} and my phone number is ${phone}. Please contact me to finalize the next steps.`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs animate-in fade-in"
      onClick={handleClose}
    >
      <div
        className="bg-white dark:bg-[#111215] rounded-2xl max-w-lg w-full p-6 sm:p-8 shadow-2xl border border-stone-200 dark:border-[#D4AF37]/30 relative animate-in zoom-in-95 max-h-[92vh] overflow-y-auto transition-colors"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={handleClose}
          className="absolute top-5 right-5 p-1.5 text-stone-400 hover:text-stone-700 dark:hover:text-white hover:bg-stone-100 dark:hover:bg-stone-800 rounded-full transition-colors cursor-pointer"
          aria-label="Close booking modal"
        >
          <X className="w-5 h-5" />
        </button>

        {isSubmitted ? (
          <div className="text-center py-4 space-y-4">
            <div className="w-14 h-14 bg-[#0B0B0C] border border-[#D4AF37]/50 text-[#D4AF37] rounded-full flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <h3 className="text-xl font-serif font-bold text-[#0B0B0C] dark:text-white">
              Property Booking Received
            </h3>
            <p className="text-sm text-stone-600 dark:text-stone-300 max-w-sm mx-auto leading-relaxed">
              Your booking request for{' '}
              <strong className="text-[#0B0B0C] dark:text-white">{property.title}</strong>{' '}
              ({bookingType}) has been sent directly to the{' '}
              <strong className="text-[#B89124] dark:text-[#D4AF37]">
                TYGA ESTATES Admin Desk
              </strong>
              .
            </p>

            <div className="p-3.5 bg-stone-50 dark:bg-[#0B0B0C] rounded-xl border border-stone-200 dark:border-stone-800 text-xs text-stone-600 dark:text-stone-300 text-left space-y-1.5">
              <div className="flex items-center gap-2 font-semibold text-[#0B0B0C] dark:text-white">
                <ShieldCheck className="w-4 h-4 text-[#D4AF37]" />
                <span>Priority Admin Follow-Up</span>
              </div>
              <p className="text-[11px] leading-relaxed">
                Our Rubaga Road desk now sees your booking and will contact you on{' '}
                <strong>{phone}</strong> to verify terms, title documentation, and reservation steps.
              </p>
            </div>

            <div className="pt-2 flex flex-col sm:flex-row gap-2.5 justify-center">
              <a
                href={getTygaEstatesWhatsAppUrl(
                  currentContact.whatsappNumber,
                  whatsappBookingConfirmMsg
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="py-2.5 px-4 bg-[#D4AF37] hover:bg-[#e2c56e] text-[#0B0B0C] text-xs font-bold rounded-xl transition-colors flex items-center justify-center gap-2 shadow-xs"
              >
                <MessageSquare className="w-4 h-4" />
                <span>Fast-Track on {currentContact.network} WhatsApp</span>
              </a>
              <a
                href={`tel:${currentContact.rawNumber}`}
                className="py-2.5 px-4 border border-stone-300 dark:border-stone-700 text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 text-xs font-semibold rounded-xl transition-colors flex items-center justify-center gap-2"
              >
                <Phone className="w-4 h-4 text-[#D4AF37]" />
                <span>Call {currentContact.displayNumber}</span>
              </a>
            </div>

            <div className="pt-3 flex flex-col sm:flex-row gap-2.5 justify-center">
              <button
                type="button"
                onClick={() => {
                  handleClose();
                  navigateTo('/dashboard');
                }}
                className="py-2 px-5 bg-[#0B0B0C] dark:bg-white text-white dark:text-[#0B0B0C] text-xs font-semibold rounded-lg hover:bg-stone-800 dark:hover:bg-stone-200 transition-colors cursor-pointer"
              >
                View in My Dashboard
              </button>
              <button
                type="button"
                onClick={handleClose}
                className="py-2 px-4 bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-300 text-xs font-semibold rounded-lg hover:bg-stone-200 dark:hover:bg-stone-700 transition-colors cursor-pointer"
              >
                Continue Browsing
              </button>
            </div>
          </div>
        ) : (
          <div>
            <div className="text-left mb-4">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#B89124] dark:text-[#D4AF37]">
                <Building2 className="w-3.5 h-3.5" />
                TYGA ESTATES Direct Booking
              </span>
              <h3 className="text-xl font-serif font-bold text-[#0B0B0C] dark:text-white tracking-tight mt-1">
                Book This Property
              </h3>
              <p className="text-xs text-stone-500 dark:text-stone-400 mt-0.5">
                Submit your reservation request directly to our Admin Desk so we can contact you and hold the property.
              </p>
            </div>

            {/* Selected Property Card Summary */}
            <div className="mb-5 p-3 rounded-xl bg-stone-50 dark:bg-[#0B0B0C] border border-stone-200 dark:border-stone-800 flex items-center gap-3.5">
              {primaryPhoto ? (
                <img
                  src={primaryPhoto}
                  alt={property.title}
                  className="w-16 h-16 rounded-lg object-cover shrink-0 bg-stone-200 dark:bg-stone-800"
                />
              ) : (
                <div className="w-16 h-16 rounded-lg bg-stone-200 dark:bg-stone-800 shrink-0 flex items-center justify-center text-[10px] text-stone-500">
                  No img
                </div>
              )}
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold text-[#0B0B0C] dark:text-white truncate">
                  {property.title}
                </p>
                <p className="text-xs text-stone-500 dark:text-stone-400 flex items-center gap-1 mt-0.5 truncate">
                  <MapPin className="w-3 h-3 text-[#D4AF37] shrink-0" />
                  <span>
                    {property.location}, {property.district}
                  </span>
                </p>
                <p className="text-xs font-bold text-[#B89124] dark:text-[#D4AF37] mt-1 tabular-nums">
                  {formattedPrice} · {property.transaction === 'buy' ? 'For Sale' : 'For Rent'}
                </p>
              </div>
            </div>

            {validationError && (
              <div className="mb-4 p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{validationError}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-3.5">
              <div>
                <label className="block text-xs font-medium text-stone-700 dark:text-stone-300 mb-1">
                  Booking Option
                </label>
                <select
                  value={bookingType}
                  onChange={(e) => setBookingType(e.target.value)}
                  className="w-full px-3 py-2.5 text-sm border border-stone-200 dark:border-stone-700 rounded-xl bg-white dark:bg-[#0B0B0C] text-[#0B0B0C] dark:text-white focus:outline-hidden focus:border-[#D4AF37]"
                >
                  {bookingOptions.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-stone-700 dark:text-stone-300 mb-1">
                    Your Full Name
                  </label>
                  <div className="relative">
                    <UserIcon className="w-4 h-4 text-stone-400 absolute left-3 top-3" />
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g. Sarah Namukasa"
                      className="w-full pl-9 pr-3 py-2.5 text-sm border border-stone-200 dark:border-stone-700 rounded-xl bg-white dark:bg-[#0B0B0C] text-[#0B0B0C] dark:text-white focus:outline-hidden focus:border-[#D4AF37]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-stone-700 dark:text-stone-300 mb-1">
                    Phone / WhatsApp Number
                  </label>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-stone-400 absolute left-3 top-3" />
                    <input
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+256 700 000 000"
                      className="w-full pl-9 pr-3 py-2.5 text-sm border border-stone-200 dark:border-stone-700 rounded-xl bg-white dark:bg-[#0B0B0C] text-[#0B0B0C] dark:text-white focus:outline-hidden focus:border-[#D4AF37]"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-stone-700 dark:text-stone-300 mb-1">
                    Email Address (Optional)
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-stone-400 absolute left-3 top-3" />
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full pl-9 pr-3 py-2.5 text-sm border border-stone-200 dark:border-stone-700 rounded-xl bg-white dark:bg-[#0B0B0C] text-[#0B0B0C] dark:text-white focus:outline-hidden focus:border-[#D4AF37]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-stone-700 dark:text-stone-300 mb-1">
                    {property.transaction === 'rent'
                      ? 'Intended Move-In Date'
                      : 'Target Closing / Deposit Date'}
                  </label>
                  <div className="relative">
                    <Calendar className="w-4 h-4 text-stone-400 absolute left-3 top-3" />
                    <input
                      type="date"
                      required
                      min={new Date().toISOString().split('T')[0]}
                      value={preferredDate}
                      onChange={(e) => setPreferredDate(e.target.value)}
                      className="w-full pl-9 pr-3 py-2.5 text-sm border border-stone-200 dark:border-stone-700 rounded-xl bg-white dark:bg-[#0B0B0C] text-[#0B0B0C] dark:text-white focus:outline-hidden focus:border-[#D4AF37]"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-stone-700 dark:text-stone-300 mb-1">
                  Preferred TYGA ESTATES Line for Callback
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setPreferredLine('airtel')}
                    className={`p-2.5 rounded-xl border text-xs font-semibold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                      preferredLine === 'airtel'
                        ? 'border-red-600 bg-red-50 text-red-700 dark:bg-red-950/60 dark:text-red-300 ring-1 ring-red-500'
                        : 'border-stone-200 dark:border-stone-700 text-stone-600 dark:text-stone-400'
                    }`}
                  >
                    <span className="w-2 h-2 rounded-full bg-red-600" />
                    <span>Airtel: {airtel.displayNumber}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreferredLine('airtelAlt')}
                    className={`p-2.5 rounded-xl border text-xs font-semibold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                      preferredLine === 'airtelAlt'
                        ? 'border-red-600 bg-red-50 text-red-700 dark:bg-red-950/60 dark:text-red-300 ring-1 ring-red-500'
                        : 'border-stone-200 dark:border-stone-700 text-stone-600 dark:text-stone-400'
                    }`}
                  >
                    <span className="w-2 h-2 rounded-full bg-red-600" />
                    <span>Airtel Alt: {airtelAlt.displayNumber}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreferredLine('mtn')}
                    className={`p-2.5 rounded-xl border text-xs font-semibold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                      preferredLine === 'mtn'
                        ? 'border-[#D4AF37] bg-amber-50 text-amber-800 dark:bg-amber-950/50 dark:text-[#D4AF37] ring-1 ring-[#D4AF37]'
                        : 'border-stone-200 dark:border-stone-700 text-stone-600 dark:text-stone-400'
                    }`}
                  >
                    <span className="w-2 h-2 rounded-full bg-amber-500" />
                    <span>MTN: {mtn.displayNumber}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreferredLine('mtnAlt')}
                    className={`p-2.5 rounded-xl border text-xs font-semibold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                      preferredLine === 'mtnAlt'
                        ? 'border-[#D4AF37] bg-amber-50 text-amber-800 dark:bg-amber-950/50 dark:text-[#D4AF37] ring-1 ring-[#D4AF37]'
                        : 'border-stone-200 dark:border-stone-700 text-stone-600 dark:text-stone-400'
                    }`}
                  >
                    <span className="w-2 h-2 rounded-full bg-amber-500" />
                    <span>MTN Alt: {mtnAlt.displayNumber}</span>
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-stone-700 dark:text-stone-300 mb-1">
                  Booking Notes or Offer Details (Optional)
                </label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Share any payment preference, duration, or questions for our Admin Desk..."
                  className="w-full px-3 py-2 text-sm border border-stone-200 dark:border-stone-700 rounded-xl bg-white dark:bg-[#0B0B0C] text-[#0B0B0C] dark:text-white focus:outline-hidden focus:border-[#D4AF37]"
                />
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-3.5 px-4 bg-[#D4AF37] hover:bg-[#e2c56e] text-[#0B0B0C] text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-2 shadow-sm cursor-pointer disabled:opacity-50"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Sending Booking to Admin Desk...</span>
                  </>
                ) : (
                  <>
                    <BookmarkCheck className="w-4 h-4" />
                    <span>Confirm Property Booking</span>
                  </>
                )}
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
};

export default BookPropertyModal;
