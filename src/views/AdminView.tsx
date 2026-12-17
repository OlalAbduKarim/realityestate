import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import {
  EnquiryStatus,
  Property,
  PropertyVerificationDetails,
  TransactionStage,
  VerificationStatus,
  ViewingStatus
} from '../types/property';
import { formatPriceDisplay, formatUGX } from '../utils/formatters';
import {
  buildClientWhatsAppUrl,
  isBookingEnquiry,
  parseBookingEnquiry
} from '../utils/bookings';
import {
  ShieldCheck,
  Clock,
  AlertCircle,
  XCircle,
  Search,
  MapPin,
  Calendar,
  MessageSquare,
  Eye,
  Check,
  DollarSign,
  Briefcase,
  Lock,
  Trash2,
  Loader2,
  AlertTriangle,
  Plus,
  Pencil,
  BookmarkCheck,
  Phone,
  Mail
} from 'lucide-react';

export const AdminView: React.FC = () => {
  const {
    currentUser,
    isAuthenticated,
    properties,
    enquiries,
    viewingRequests,
    transactions,
    updatePropertyVerification,
    deleteProperty,
    updateEnquiryStatus,
    updateViewingStatus,
    updateTransactionStage,
    navigateTo,
    openAuthModal
  } = useApp();

  const [activeTab, setActiveTab] = useState<
    'verifications' | 'bookings' | 'enquiries' | 'viewings' | 'transactions'
  >('verifications');
  const [searchQuery, setSearchQuery] = useState('');
  const [bookingSearchQuery, setBookingSearchQuery] = useState('');
  const [bookingStatusFilter, setBookingStatusFilter] = useState<'all' | EnquiryStatus>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [selectedPropertyForAudit, setSelectedPropertyForAudit] = useState<Property | null>(null);
  const [auditState, setAuditState] = useState<{
    verificationStatus: VerificationStatus;
    publishListing: boolean;
    details: PropertyVerificationDetails;
  } | null>(null);
  const [auditError, setAuditError] = useState<string | null>(null);
  const [isSavingAudit, setIsSavingAudit] = useState(false);

  // Admin Property Deletion State
  const [propertyToDelete, setPropertyToDelete] = useState<Property | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const handleConfirmDelete = async () => {
    if (!propertyToDelete || isDeleting) return;
    setIsDeleting(true);
    setDeleteError(null);
    try {
      await deleteProperty(propertyToDelete.id);
      setPropertyToDelete(null);
      if (selectedPropertyForAudit?.id === propertyToDelete.id) {
        setSelectedPropertyForAudit(null);
      }
    } catch (err) {
      setDeleteError(
        err instanceof Error
          ? err.message
          : 'Failed to delete listing. Please check permissions.'
      );
    } finally {
      setIsDeleting(false);
    }
  };

  // Client-side UI guard (NOTE: Future backend must enforce admin RBAC independently on all API routes)
  if (!isAuthenticated || !currentUser || currentUser.role !== 'admin') {
    return (
      <div className="min-h-[75vh] bg-stone-50 dark:bg-stone-950 flex items-center justify-center px-4 py-16">
        <div className="max-w-md w-full bg-white dark:bg-stone-900 rounded-3xl p-8 border border-stone-200/80 dark:border-stone-800 shadow-sm text-center">
          <div className="w-16 h-16 rounded-2xl bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 flex items-center justify-center mx-auto mb-5">
            <Lock className="w-8 h-8" />
          </div>
          <h1 className="text-2xl font-bold text-stone-900 dark:text-white mb-2">
            Admin Operations Desk
          </h1>
          <p className="text-sm text-stone-600 dark:text-stone-400 mb-6 leading-relaxed">
            Access to property verification, field inspection audits, and transaction pipelines requires an authorized TYGA ESTATES Admin account.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            {!isAuthenticated ? (
              <button
                onClick={() => openAuthModal('Sign in with an Admin account to access operations.')}
                className="px-6 py-3 bg-amber-500 hover:bg-amber-400 text-stone-950 rounded-xl font-bold text-sm transition-colors shadow-xs cursor-pointer"
              >
                Sign In as Admin
              </button>
            ) : null}
            <button
              onClick={() => navigateTo('/')}
              className="px-6 py-3 bg-stone-100 dark:bg-stone-800 hover:bg-stone-200 dark:hover:bg-stone-700 text-stone-700 dark:text-stone-300 rounded-xl font-semibold text-sm transition-colors"
            >
              Return Home
            </button>
          </div>
        </div>
      </div>
    );
  }

  const pendingVerificationsCount = properties.filter(
    (p) => p.verificationStatus === 'pending'
  ).length;
  const bookingEnquiries = enquiries.filter((e) => isBookingEnquiry(e));
  const generalEnquiries = enquiries.filter((e) => !isBookingEnquiry(e));
  const newBookingsCount = bookingEnquiries.filter((b) => b.status === 'New').length;
  const newEnquiriesCount = generalEnquiries.filter((e) => e.status === 'New').length;
  const pendingViewingsCount = viewingRequests.filter((v) => v.status === 'Pending').length;
  const totalRevenue = transactions
    .filter((t) => t.stage === 'Closed')
    .reduce((sum, t) => sum + (Number.isFinite(t.platformRevenue) ? t.platformRevenue : 0), 0);

  const filteredBookings = bookingEnquiries.filter((b) => {
    const q = bookingSearchQuery.trim().toLowerCase();
    const matchesSearch =
      !q ||
      b.customerName.toLowerCase().includes(q) ||
      b.customerPhone.toLowerCase().includes(q) ||
      (b.customerEmail || '').toLowerCase().includes(q) ||
      b.propertyTitle.toLowerCase().includes(q) ||
      b.propertyLocation.toLowerCase().includes(q);
    const matchesStatus = bookingStatusFilter === 'all' || b.status === bookingStatusFilter;
    return matchesSearch && matchesStatus;
  });

  const openAuditModal = (property: Property) => {
    setSelectedPropertyForAudit(property);
    setAuditError(null);
    setAuditState({
      verificationStatus: property.verificationStatus,
      publishListing: property.listingStatus === 'published',
      details: {
        ...property.verificationDetails,
        verifiedAt:
          property.verificationDetails?.verifiedAt || new Date().toISOString().split('T')[0]
      }
    });
  };

  const handleSaveAudit = async () => {
    if (!selectedPropertyForAudit || !auditState || isSavingAudit) return;
    setIsSavingAudit(true);
    setAuditError(null);

    try {
      await updatePropertyVerification(
        selectedPropertyForAudit.id,
        auditState.verificationStatus,
        auditState.details.notes,
        {
          advertiserVerified: auditState.details.advertiserVerified,
          locationConfirmed: auditState.details.locationConfirmed,
          priceConfirmed: auditState.details.priceConfirmed,
          availabilityConfirmed: auditState.details.availabilityConfirmed,
          publishListing: auditState.publishListing
        }
      );
      setSelectedPropertyForAudit(null);
      setAuditState(null);
    } catch (err) {
      setAuditError(
        err instanceof Error ? err.message : 'Failed to save verification audit.'
      );
    } finally {
      setIsSavingAudit(false);
    }
  };

  const filteredProperties = properties.filter((p) => {
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      p.title.toLowerCase().includes(q) ||
      p.location.toLowerCase().includes(q) ||
      p.district.toLowerCase().includes(q) ||
      p.id.toLowerCase().includes(q);
    const matchesStatus = statusFilter === 'all' || p.verificationStatus === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const ENQUIRY_STATUSES: EnquiryStatus[] = ['New', 'Replied', 'Archived'];
  const VIEWING_STATUSES: ViewingStatus[] = ['Pending', 'Confirmed', 'Completed', 'Cancelled'];
  const TRANSACTION_STAGES: TransactionStage[] = [
    'Enquiry',
    'Contacted',
    'Viewing',
    'Negotiation',
    'Offer',
    'Closed'
  ];

  return (
    <div className="min-h-screen bg-stone-50 dark:bg-stone-950 pb-20">
      {/* Top Admin Header */}
      <div className="bg-stone-900 text-white pt-8 pb-16 border-b border-stone-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-400 text-xs font-semibold uppercase tracking-wider mb-3">
                <ShieldCheck className="w-3.5 h-3.5" />
                TYGA ESTATES Operations Desk
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
                Verification, Leads & Deal Pipeline
              </h1>
              <p className="text-stone-400 text-sm mt-1">
                Manage field inspections, verify land titles, coordinate viewings, and track closed commissions.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <button
                onClick={() => navigateTo('/list-property')}
                className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#D4AF37] hover:bg-[#e2c56e] text-[#0B0B0C] rounded-xl text-sm font-bold transition-colors shadow-sm cursor-pointer"
              >
                <Plus className="w-4 h-4 stroke-[2.5]" />
                <span>List Property</span>
              </button>
              <div className="bg-stone-800/90 border border-stone-700 rounded-xl px-4 py-2.5 text-right">
                <p className="text-xs text-stone-400">Logged in as</p>
                <p className="text-sm font-semibold text-white">
                  {currentUser?.name || 'Admin Desk'}
                </p>
              </div>
            </div>
          </div>

          {/* KPI Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-4 mt-8">
            <div className="bg-stone-800/70 border border-stone-700/80 rounded-2xl p-4">
              <div className="flex items-center justify-between text-stone-400 text-xs font-medium mb-2">
                <span>Pending Verification</span>
                <Clock className="w-4 h-4 text-amber-400" />
              </div>
              <p className="text-2xl font-bold text-white">{pendingVerificationsCount}</p>
              <p className="text-xs text-amber-400 mt-1">Awaiting field or desk check</p>
            </div>

            <button
              type="button"
              onClick={() => setActiveTab('bookings')}
              className="text-left bg-stone-800/70 hover:bg-stone-800 border border-[#D4AF37]/40 rounded-2xl p-4 transition-colors cursor-pointer"
            >
              <div className="flex items-center justify-between text-stone-300 text-xs font-medium mb-2">
                <span>Property Bookings</span>
                <BookmarkCheck className="w-4 h-4 text-[#D4AF37]" />
              </div>
              <p className="text-2xl font-bold text-white">{newBookingsCount}</p>
              <p className="text-xs text-[#D4AF37] mt-1">
                {bookingEnquiries.length} total bookings · Contact client
              </p>
            </button>

            <div className="bg-stone-800/70 border border-stone-700/80 rounded-2xl p-4">
              <div className="flex items-center justify-between text-stone-400 text-xs font-medium mb-2">
                <span>New Buyer Enquiries</span>
                <MessageSquare className="w-4 h-4 text-amber-400" />
              </div>
              <p className="text-2xl font-bold text-white">{newEnquiriesCount}</p>
              <p className="text-xs text-amber-400 mt-1">{generalEnquiries.length} total enquiries</p>
            </div>

            <div className="bg-stone-800/70 border border-stone-700/80 rounded-2xl p-4">
              <div className="flex items-center justify-between text-stone-400 text-xs font-medium mb-2">
                <span>Viewing Requests</span>
                <Calendar className="w-4 h-4 text-sky-400" />
              </div>
              <p className="text-2xl font-bold text-white">{pendingViewingsCount}</p>
              <p className="text-xs text-sky-400 mt-1">{viewingRequests.length} total requests</p>
            </div>

            <div className="bg-stone-800/70 border border-stone-700/80 rounded-2xl p-4 col-span-2 lg:col-span-1">
              <div className="flex items-center justify-between text-stone-400 text-xs font-medium mb-2">
                <span>Closed Commission</span>
                <DollarSign className="w-4 h-4 text-amber-400" />
              </div>
              <p className="text-2xl font-bold text-white">{formatUGX(totalRevenue, true)}</p>
              <p className="text-xs text-stone-400 mt-1">Display estimate from closed deals</p>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content Container */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-8">
        {/* Navigation Tabs */}
        <div className="bg-white dark:bg-stone-900 rounded-2xl p-2 shadow-sm border border-stone-200/80 dark:border-stone-800 flex flex-wrap gap-2 mb-6">
          <button
            onClick={() => setActiveTab('verifications')}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all cursor-pointer ${
              activeTab === 'verifications'
                ? 'bg-stone-950 text-amber-400 shadow-sm font-bold border border-stone-800'
                : 'text-stone-600 dark:text-stone-400 hover:bg-stone-100 dark:hover:bg-stone-800'
            }`}
          >
            <ShieldCheck className="w-4 h-4 text-amber-400" />
            Property Verifications
            {pendingVerificationsCount > 0 && (
              <span className="px-2 py-0.5 text-xs rounded-full bg-amber-500 text-stone-950 font-bold">
                {pendingVerificationsCount}
              </span>
            )}
          </button>

          <button
            onClick={() => setActiveTab('bookings')}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all cursor-pointer ${
              activeTab === 'bookings'
                ? 'bg-stone-950 text-[#D4AF37] shadow-sm font-bold border border-stone-800'
                : 'text-stone-600 dark:text-stone-400 hover:bg-stone-100 dark:hover:bg-stone-800'
            }`}
          >
            <BookmarkCheck className="w-4 h-4 text-[#D4AF37]" />
            Property Bookings
            {newBookingsCount > 0 ? (
              <span className="px-2 py-0.5 text-xs rounded-full bg-[#D4AF37] text-[#0B0B0C] font-bold">
                {newBookingsCount}
              </span>
            ) : (
              <span className="px-2 py-0.5 text-xs rounded-full bg-stone-200 dark:bg-stone-700 text-stone-700 dark:text-stone-300">
                {bookingEnquiries.length}
              </span>
            )}
          </button>

          <button
            onClick={() => setActiveTab('enquiries')}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all cursor-pointer ${
              activeTab === 'enquiries'
                ? 'bg-stone-950 text-amber-400 shadow-sm font-bold border border-stone-800'
                : 'text-stone-600 dark:text-stone-400 hover:bg-stone-100 dark:hover:bg-stone-800'
            }`}
          >
            <MessageSquare className="w-4 h-4 text-amber-400" />
            Customer Enquiries
            <span className="px-2 py-0.5 text-xs rounded-full bg-stone-200 dark:bg-stone-700 text-stone-700 dark:text-stone-300">
              {generalEnquiries.length}
            </span>
          </button>

          <button
            onClick={() => setActiveTab('viewings')}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all cursor-pointer ${
              activeTab === 'viewings'
                ? 'bg-stone-950 text-amber-400 shadow-sm font-bold border border-stone-800'
                : 'text-stone-600 dark:text-stone-400 hover:bg-stone-100 dark:hover:bg-stone-800'
            }`}
          >
            <Calendar className="w-4 h-4 text-amber-400" />
            Viewing Schedule
            <span className="px-2 py-0.5 text-xs rounded-full bg-stone-200 dark:bg-stone-700 text-stone-700 dark:text-stone-300">
              {viewingRequests.length}
            </span>
          </button>

          <button
            onClick={() => setActiveTab('transactions')}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all cursor-pointer ${
              activeTab === 'transactions'
                ? 'bg-stone-950 text-amber-400 shadow-sm font-bold border border-stone-800'
                : 'text-stone-600 dark:text-stone-400 hover:bg-stone-100 dark:hover:bg-stone-800'
            }`}
          >
            <Briefcase className="w-4 h-4 text-amber-400" />
            Deal & Commission Pipeline
            <span className="px-2 py-0.5 text-xs rounded-full bg-stone-200 dark:bg-stone-700 text-stone-700 dark:text-stone-300">
              {transactions.length}
            </span>
          </button>
        </div>

        {/* TAB 1: PROPERTY VERIFICATIONS */}
        {activeTab === 'verifications' && (
          <div className="bg-white dark:bg-stone-900 rounded-2xl border border-stone-200/80 dark:border-stone-800 shadow-sm overflow-hidden">
            <div className="p-5 border-b border-stone-200 dark:border-stone-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search by ID, title, neighborhood, or district..."
                  className="w-full pl-10 pr-4 py-2 bg-stone-50 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 rounded-xl text-sm text-stone-900 dark:text-white focus:outline-none focus:border-emerald-600"
                />
              </div>
              <div className="flex items-center gap-2">
                {(['all', 'pending', 'verified', 'unverified'] as const).map((status) => (
                  <button
                    key={status}
                    onClick={() => setStatusFilter(status)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize transition-colors ${
                      statusFilter === status
                        ? 'bg-stone-900 dark:bg-white text-white dark:text-stone-900'
                        : 'bg-stone-100 dark:bg-stone-800 text-stone-600 dark:text-stone-400 hover:bg-stone-200'
                    }`}
                  >
                    {status}
                  </button>
                ))}
              </div>
            </div>

            <div className="divide-y divide-stone-200 dark:divide-stone-800">
              {filteredProperties.map((property) => {
                const v = property.verificationDetails;
                const checkCount = v
                  ? [
                      v.advertiserVerified,
                      v.locationConfirmed,
                      v.priceConfirmed,
                      v.availabilityConfirmed
                    ].filter(Boolean).length
                  : 0;
                const primaryImage = property.images?.[0] || '';

                return (
                  <div
                    key={property.id}
                    className="p-5 hover:bg-stone-50/60 dark:hover:bg-stone-800/30 transition-colors flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                  >
                    <div className="flex items-start gap-4">
                      {primaryImage ? (
                        <img
                          src={primaryImage}
                          alt={property.title}
                          className="w-24 h-20 rounded-xl object-cover shrink-0 bg-stone-200"
                        />
                      ) : (
                        <div className="w-24 h-20 rounded-xl shrink-0 bg-stone-200 dark:bg-stone-800 flex items-center justify-center text-xs text-stone-500">
                          No image
                        </div>
                      )}
                      <div>
                        <div className="flex flex-wrap items-center gap-2 mb-1">
                          <span className="text-xs font-mono text-stone-400">#{property.id}</span>
                          {property.verificationStatus === 'verified' && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-900 dark:bg-emerald-900/40 dark:text-emerald-300">
                              <ShieldCheck className="w-3.5 h-3.5" /> Verified ({checkCount}/4)
                            </span>
                          )}
                          {property.verificationStatus === 'pending' && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-100 text-amber-900 dark:bg-amber-900/40 dark:text-amber-300">
                              <Clock className="w-3.5 h-3.5" /> Verification Pending ({checkCount}/4)
                            </span>
                          )}
                          {property.verificationStatus === 'unverified' && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-stone-200 text-stone-700 dark:bg-stone-800 dark:text-stone-400">
                              <AlertCircle className="w-3.5 h-3.5" /> Unverified ({checkCount}/4)
                            </span>
                          )}
                          <span className="px-2 py-0.5 rounded text-xs font-medium bg-stone-100 dark:bg-stone-800 text-stone-600 dark:text-stone-400 capitalize">
                            Listing: {property.listingStatus}
                          </span>
                        </div>

                        <h3 className="font-bold text-stone-900 dark:text-white text-base">
                          {property.title}
                        </h3>
                        <p className="text-xs text-stone-500 dark:text-stone-400 flex items-center gap-1 mt-0.5">
                          <MapPin className="w-3.5 h-3.5" />
                          {property.location}, {property.district} •{' '}
                          <span className="font-semibold text-stone-700 dark:text-stone-300">
                            {formatPriceDisplay(
                              property.price,
                              property.transaction,
                              property.pricePeriod,
                              property.currency
                            )}
                          </span>
                        </p>
                        <div className="mt-1.5 p-2 rounded-lg bg-stone-100/80 dark:bg-stone-800/80 border border-stone-200 dark:border-stone-700/60 text-xs space-y-1">
                          <p className="font-semibold text-stone-800 dark:text-stone-200 flex items-center gap-1.5">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                            <span>Confidential Lister / Advertiser (Admin Eyes Only):</span>
                          </p>
                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-stone-600 dark:text-stone-300">
                            <span>
                              Name: <strong>{property.advertiser?.name || 'Unknown'}</strong> (
                              {property.advertiser?.type || 'Lister'})
                            </span>
                            {property.advertiser?.phone && (
                              <span>
                                Phone:{' '}
                                <a
                                  href={`tel:${property.advertiser.phone}`}
                                  className="font-mono text-emerald-700 dark:text-emerald-400 underline"
                                >
                                  {property.advertiser.phone}
                                </a>
                              </span>
                            )}
                            {property.advertiser?.whatsapp && (
                              <span>
                                WhatsApp:{' '}
                                <a
                                  href={`https://wa.me/${property.advertiser.whatsapp.replace(
                                    /[^0-9]/g,
                                    ''
                                  )}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="font-mono text-emerald-700 dark:text-emerald-400 underline"
                                >
                                  {property.advertiser.whatsapp}
                                </a>
                              </span>
                            )}
                            {property.advertiser?.agencyName && (
                              <span>Agency: {property.advertiser.agencyName}</span>
                            )}
                            <span>Tenure: {property.tenure || 'N/A'}</span>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 self-end lg:self-center">
                      <button
                        onClick={() => navigateTo(`/edit-property/${property.id}`)}
                        className="px-3.5 py-2 rounded-xl border border-stone-200 dark:border-stone-700 text-xs font-semibold text-stone-700 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800 flex items-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" /> Edit
                      </button>
                      <button
                        onClick={() => navigateTo(`/properties/${property.slug}`)}
                        className="px-3.5 py-2 rounded-xl border border-stone-200 dark:border-stone-700 text-xs font-semibold text-stone-700 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800 flex items-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" /> Preview
                      </button>
                      <button
                        onClick={() => openAuditModal(property)}
                        className="px-4 py-2 rounded-xl bg-emerald-900 hover:bg-emerald-800 text-white text-xs font-semibold flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer"
                      >
                        <ShieldCheck className="w-3.5 h-3.5" /> Inspect & Verify
                      </button>
                      {currentUser?.role === 'admin' && (
                        <button
                          onClick={() => {
                            setPropertyToDelete(property);
                            setDeleteError(null);
                          }}
                          className="px-3 py-2 rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50/60 dark:bg-rose-950/40 text-xs font-semibold text-rose-700 dark:text-rose-400 hover:bg-rose-100 dark:hover:bg-rose-900/70 flex items-center gap-1.5 transition-colors cursor-pointer"
                          title="Delete listing (Admin only)"
                        >
                          <Trash2 className="w-3.5 h-3.5" /> Delete
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}

              {filteredProperties.length === 0 && (
                <div className="p-12 text-center text-stone-500 dark:text-stone-400">
                  No properties match the current filter.
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 1B: PROPERTY BOOKINGS */}
        {activeTab === 'bookings' && (
          <div className="bg-white dark:bg-stone-900 rounded-2xl border border-stone-200/80 dark:border-stone-800 shadow-sm overflow-hidden">
            <div className="p-5 border-b border-stone-200 dark:border-stone-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h2 className="font-bold text-stone-900 dark:text-white flex items-center gap-2">
                  <BookmarkCheck className="w-5 h-5 text-[#D4AF37]" />
                  <span>Client Property Bookings</span>
                </h2>
                <p className="text-xs text-stone-500 mt-0.5">
                  See every client who booked a property and contact them directly by call, WhatsApp, or email.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={bookingSearchQuery}
                    onChange={(e) => setBookingSearchQuery(e.target.value)}
                    placeholder="Search client or property..."
                    className="pl-8 pr-3 py-1.5 bg-stone-50 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 rounded-lg text-xs text-stone-900 dark:text-white focus:outline-none focus:border-[#D4AF37]"
                  />
                </div>
                {(
                  [
                    { key: 'all', label: 'All' },
                    { key: 'New', label: 'New Bookings' },
                    { key: 'Replied', label: 'Contacted' },
                    { key: 'Archived', label: 'Closed' }
                  ] as const
                ).map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => setBookingStatusFilter(item.key)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                      bookingStatusFilter === item.key
                        ? 'bg-stone-900 dark:bg-[#D4AF37] text-white dark:text-[#0B0B0C]'
                        : 'bg-stone-100 dark:bg-stone-800 text-stone-600 dark:text-stone-400 hover:bg-stone-200'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="divide-y divide-stone-200 dark:divide-stone-800">
              {filteredBookings.map((booking) => {
                const parsed = parseBookingEnquiry(booking);
                const clientWhatsAppHref = buildClientWhatsAppUrl(
                  booking.customerPhone,
                  `Hello ${booking.customerName}, this is TYGA ESTATES following up on your booking for "${booking.propertyTitle}" (${booking.propertyLocation}).`
                );

                return (
                  <div
                    key={booking.id}
                    className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-5 hover:bg-stone-50/70 dark:hover:bg-stone-800/30 transition-colors"
                  >
                    <div className="flex items-start gap-4 flex-1 min-w-0">
                      {booking.propertyImage ? (
                        <img
                          src={booking.propertyImage}
                          alt={booking.propertyTitle}
                          className="w-20 h-20 rounded-xl object-cover shrink-0 bg-stone-200 dark:bg-stone-800"
                        />
                      ) : (
                        <div className="w-20 h-20 rounded-xl bg-stone-200 dark:bg-stone-800 shrink-0 flex items-center justify-center text-xs text-stone-500">
                          No img
                        </div>
                      )}

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2 mb-1.5">
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                              booking.status === 'New'
                                ? 'bg-[#D4AF37]/20 text-amber-900 dark:text-[#D4AF37] border border-[#D4AF37]/40'
                                : booking.status === 'Replied'
                                ? 'bg-emerald-100 text-emerald-900 dark:bg-emerald-900/40 dark:text-emerald-300'
                                : 'bg-stone-100 text-stone-600 dark:bg-stone-800 dark:text-stone-400'
                            }`}
                          >
                            {booking.status === 'New'
                              ? 'New Booking — Needs Contact'
                              : booking.status === 'Replied'
                              ? 'Client Contacted'
                              : 'Closed / Archived'}
                          </span>
                          <span className="text-xs font-semibold text-stone-700 dark:text-stone-300">
                            {parsed.bookingType}
                          </span>
                          <span className="text-xs text-stone-400">· {booking.date}</span>
                        </div>

                        <h4 className="font-bold text-stone-900 dark:text-white text-base leading-snug">
                          <span className="text-[#B89124] dark:text-[#D4AF37]">
                            {booking.customerName}
                          </span>{' '}
                          booked{' '}
                          <span className="underline decoration-stone-300 dark:decoration-stone-700">
                            {booking.propertyTitle}
                          </span>
                        </h4>

                        <p className="text-xs text-stone-500 dark:text-stone-400 mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="w-3.5 h-3.5 text-[#D4AF37]" />
                            {booking.propertyLocation || 'Uganda'}
                          </span>
                          {booking.propertyPrice > 0 && (
                            <span className="font-semibold text-stone-700 dark:text-stone-300">
                              {formatUGX(booking.propertyPrice, true)}
                            </span>
                          )}
                          {parsed.preferredDate && (
                            <span className="inline-flex items-center gap-1">
                              <Calendar className="w-3.5 h-3.5 text-[#D4AF37]" />
                              Target Date: <strong>{parsed.preferredDate}</strong>
                            </span>
                          )}
                        </p>

                        <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-stone-700 dark:text-stone-300">
                          <span>
                            Phone: <strong className="font-mono">{booking.customerPhone}</strong>
                          </span>
                          {booking.customerEmail && (
                            <span>
                              Email: <strong>{booking.customerEmail}</strong>
                            </span>
                          )}
                          {parsed.preferredNetwork && (
                            <span className="text-stone-500 dark:text-stone-400">
                              Line: {parsed.preferredNetwork}
                            </span>
                          )}
                        </div>

                        {parsed.notes && (
                          <p className="text-xs text-stone-700 dark:text-stone-300 mt-2 bg-stone-50 dark:bg-stone-800/70 p-2.5 rounded-xl border border-stone-200/70 dark:border-stone-700/60">
                            "{parsed.notes}"
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Direct Client Contact + Status Actions */}
                    <div className="flex flex-col gap-2.5 shrink-0 lg:items-end">
                      <div className="flex flex-wrap items-center gap-2">
                        <a
                          href={`tel:${booking.customerPhone.replace(/\s+/g, '')}`}
                          className="px-3.5 py-2 rounded-xl bg-[#D4AF37] hover:bg-[#e2c56e] text-[#0B0B0C] text-xs font-bold inline-flex items-center gap-1.5 shadow-xs transition-colors"
                        >
                          <Phone className="w-3.5 h-3.5" />
                          <span>Call Client</span>
                        </a>
                        {clientWhatsAppHref && (
                          <a
                            href={clientWhatsAppHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-3.5 py-2 rounded-xl bg-stone-900 dark:bg-stone-800 hover:bg-stone-800 dark:hover:bg-stone-700 text-[#D4AF37] border border-stone-700 text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
                          >
                            <MessageSquare className="w-3.5 h-3.5" />
                            <span>WhatsApp Client</span>
                          </a>
                        )}
                        {booking.customerEmail && (
                          <a
                            href={`mailto:${booking.customerEmail}?subject=${encodeURIComponent(
                              `TYGA ESTATES Booking Follow-Up: ${booking.propertyTitle}`
                            )}`}
                            className="px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 hover:bg-stone-100 dark:hover:bg-stone-800 text-stone-700 dark:text-stone-300 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
                          >
                            <Mail className="w-3.5 h-3.5" />
                            <span>Email</span>
                          </a>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        {(
                          [
                            { status: 'New' as EnquiryStatus, label: 'New Booking' },
                            { status: 'Replied' as EnquiryStatus, label: 'Mark Contacted' },
                            { status: 'Archived' as EnquiryStatus, label: 'Close' }
                          ]
                        ).map(({ status, label }) => (
                          <button
                            key={status}
                            type="button"
                            onClick={() => {
                              void updateEnquiryStatus(booking.id, status);
                            }}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer ${
                              booking.status === status
                                ? 'bg-stone-900 text-white border-stone-900 dark:bg-white dark:text-stone-900'
                                : 'border-stone-200 dark:border-stone-700 text-stone-600 dark:text-stone-400 hover:bg-stone-100 dark:hover:bg-stone-800'
                            }`}
                          >
                            {label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                );
              })}

              {filteredBookings.length === 0 && (
                <div className="p-12 text-center text-stone-500 dark:text-stone-400">
                  No property bookings match the current filter.
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 2: ENQUIRIES */}
        {activeTab === 'enquiries' && (
          <div className="bg-white dark:bg-stone-900 rounded-2xl border border-stone-200/80 dark:border-stone-800 shadow-sm overflow-hidden">
            <div className="p-5 border-b border-stone-200 dark:border-stone-800">
              <h2 className="font-bold text-stone-900 dark:text-white">
                Customer Enquiries & Lead Routing
              </h2>
              <p className="text-xs text-stone-500 mt-0.5">
                Track buyer and tenant messages sent to property representatives.
              </p>
            </div>
            <div className="divide-y divide-stone-200 dark:divide-stone-800">
              {generalEnquiries.map((enquiry) => (
                <div
                  key={enquiry.id}
                  className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
                >
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                          enquiry.status === 'New'
                            ? 'bg-emerald-100 text-emerald-900 dark:bg-emerald-900/40 dark:text-emerald-300'
                            : enquiry.status === 'Replied'
                            ? 'bg-sky-100 text-sky-900 dark:bg-sky-900/40 dark:text-sky-300'
                            : 'bg-stone-100 text-stone-600 dark:bg-stone-800 dark:text-stone-400'
                        }`}
                      >
                        {enquiry.status}
                      </span>
                      <span className="text-xs text-stone-400">{enquiry.date}</span>
                    </div>
                    <h4 className="font-bold text-stone-900 dark:text-white text-sm">
                      {enquiry.customerName} •{' '}
                      <span className="text-emerald-800 dark:text-emerald-400">
                        {enquiry.customerPhone}
                      </span>
                      {enquiry.customerEmail ? (
                        <span className="text-stone-400 font-normal">
                          {' '}
                          ({enquiry.customerEmail})
                        </span>
                      ) : null}
                    </h4>
                    <p className="text-xs text-stone-500 mt-0.5">
                      Property:{' '}
                      <strong className="text-stone-700 dark:text-stone-300">
                        {enquiry.propertyTitle}
                      </strong>{' '}
                      ({enquiry.propertyLocation})
                    </p>
                    <p className="text-sm text-stone-700 dark:text-stone-300 mt-2 bg-stone-50 dark:bg-stone-800/70 p-3 rounded-xl border border-stone-200/60 dark:border-stone-700/60">
                      "{enquiry.message}"
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {ENQUIRY_STATUSES.map((st) => (
                      <button
                        key={st}
                        onClick={() => {
                          void updateEnquiryStatus(enquiry.id, st);
                        }}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                          enquiry.status === st
                            ? 'bg-stone-900 text-white border-stone-900 dark:bg-white dark:text-stone-900'
                            : 'border-stone-200 dark:border-stone-700 text-stone-600 dark:text-stone-400 hover:bg-stone-100'
                        }`}
                      >
                        Mark {st}
                      </button>
                    ))}
                  </div>
                </div>
              ))}

              {generalEnquiries.length === 0 && (
                <div className="p-12 text-center text-stone-500 dark:text-stone-400">
                  No customer enquiries recorded yet.
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 3: VIEWING REQUESTS */}
        {activeTab === 'viewings' && (
          <div className="bg-white dark:bg-stone-900 rounded-2xl border border-stone-200/80 dark:border-stone-800 shadow-sm overflow-hidden">
            <div className="p-5 border-b border-stone-200 dark:border-stone-800">
              <h2 className="font-bold text-stone-900 dark:text-white">
                Scheduled Property Viewings
              </h2>
              <p className="text-xs text-stone-500 mt-0.5">
                Confirm and coordinate site inspections between clients and listing agents.
              </p>
            </div>
            <div className="divide-y divide-stone-200 dark:divide-stone-800">
              {viewingRequests.map((req) => (
                <div
                  key={req.id}
                  className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
                >
                  <div className="flex items-start gap-4">
                    {req.propertyImage ? (
                      <img
                        src={req.propertyImage}
                        alt={req.propertyTitle}
                        className="w-16 h-16 rounded-xl object-cover shrink-0"
                      />
                    ) : (
                      <div className="w-16 h-16 rounded-xl bg-stone-200 dark:bg-stone-800 shrink-0 flex items-center justify-center text-xs text-stone-500">
                        No img
                      </div>
                    )}
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                            req.status === 'Confirmed'
                              ? 'bg-emerald-100 text-emerald-900 dark:bg-emerald-900/40 dark:text-emerald-300'
                              : req.status === 'Pending'
                              ? 'bg-amber-100 text-amber-900 dark:bg-amber-900/40 dark:text-amber-300'
                              : req.status === 'Completed'
                              ? 'bg-sky-100 text-sky-900 dark:bg-sky-900/40 dark:text-sky-300'
                              : 'bg-stone-200 text-stone-600'
                          }`}
                        >
                          {req.status}
                        </span>
                        <span className="text-xs font-semibold text-stone-700 dark:text-stone-300">
                          {req.preferredDate} at {req.preferredTime}
                        </span>
                      </div>
                      <h4 className="font-bold text-stone-900 dark:text-white text-sm">
                        {req.propertyTitle}
                      </h4>
                      <p className="text-xs text-stone-500">
                        Client: <strong>{req.customerName}</strong> ({req.customerPhone})
                      </p>
                      {req.message && (
                        <p className="text-xs text-stone-600 dark:text-stone-400 mt-1 italic">
                          Note: "{req.message}"
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {VIEWING_STATUSES.map((st) => (
                      <button
                        key={st}
                        onClick={() => {
                          void updateViewingStatus(req.id, st);
                        }}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                          req.status === st
                            ? 'bg-emerald-900 text-white border-emerald-900'
                            : 'border-stone-200 dark:border-stone-700 text-stone-600 dark:text-stone-400 hover:bg-stone-100'
                        }`}
                      >
                        {st}
                      </button>
                    ))}
                  </div>
                </div>
              ))}

              {viewingRequests.length === 0 && (
                <div className="p-12 text-center text-stone-500 dark:text-stone-400">
                  No viewing requests scheduled yet.
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 4: TRANSACTIONS & COMMISSIONS */}
        {activeTab === 'transactions' && (
          <div className="bg-white dark:bg-stone-900 rounded-2xl border border-stone-200/80 dark:border-stone-800 shadow-sm overflow-hidden">
            <div className="p-5 border-b border-stone-200 dark:border-stone-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="font-bold text-stone-900 dark:text-white">
                  Deal Attribution & Commission Tracker
                </h2>
                <p className="text-xs text-stone-500 mt-0.5">
                  Track leads from initial enquiry through site inspection, offer negotiation, and commission settlement.
                </p>
              </div>
              <span className="text-[11px] px-2.5 py-1 rounded-lg bg-stone-100 dark:bg-stone-800 text-stone-500 dark:text-stone-400 font-medium">
                Client-side figures are display estimates • Backend calculates authoritative settlement
              </span>
            </div>

            <div className="divide-y divide-stone-200 dark:divide-stone-800">
              {transactions.map((tx) => {
                const calculatedEstimate = Math.round(
                  (Number.isFinite(tx.transactionValue) ? tx.transactionValue : 0) *
                    ((Number.isFinite(tx.agreedCommissionPercent)
                      ? tx.agreedCommissionPercent
                      : 0) /
                      100)
                );
                const displayRevenue = Number.isFinite(tx.platformRevenue)
                  ? tx.platformRevenue
                  : calculatedEstimate;

                return (
                  <div key={tx.id} className="p-5">
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                      <div>
                        <div className="flex flex-wrap items-center gap-2 mb-1">
                          <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-900 dark:bg-emerald-900/40 dark:text-emerald-300">
                            Stage: {tx.stage}
                          </span>
                          <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-300 uppercase">
                            {tx.transactionType}
                          </span>
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                              tx.paymentStatus === 'Received'
                                ? 'bg-emerald-100 text-emerald-800'
                                : tx.paymentStatus === 'Invoiced'
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-stone-100 text-stone-600'
                            }`}
                          >
                            Commission: {tx.paymentStatus}
                          </span>
                        </div>

                        <h4 className="font-bold text-stone-900 dark:text-white text-base">
                          {tx.propertyTitle}
                        </h4>
                        <p className="text-xs text-stone-500 mt-0.5">
                          Client: <strong>{tx.customerName}</strong> • Rep:{' '}
                          <strong>{tx.agentName}</strong> • Initiated: {tx.dateInitiated}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-6 bg-stone-50 dark:bg-stone-800/60 px-4 py-3 rounded-xl border border-stone-200/60 dark:border-stone-700/60">
                        <div>
                          <p className="text-[11px] uppercase tracking-wider text-stone-400">
                            Deal Value
                          </p>
                          <p className="text-sm font-bold text-stone-900 dark:text-white">
                            {formatUGX(tx.transactionValue, true)}
                          </p>
                        </div>
                        <div>
                          <p className="text-[11px] uppercase tracking-wider text-stone-400">
                            Rate
                          </p>
                          <p className="text-sm font-bold text-stone-900 dark:text-white">
                            {tx.agreedCommissionPercent}%
                          </p>
                        </div>
                        <div>
                          <p className="text-[11px] uppercase tracking-wider text-stone-400">
                            Platform Revenue
                          </p>
                          <p className="text-sm font-bold text-emerald-700 dark:text-emerald-400">
                            {formatUGX(displayRevenue, true)}
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="mt-4 pt-3 border-t border-stone-100 dark:border-stone-800 flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs text-stone-400">Advance Deal Stage:</span>
                      <div className="flex flex-wrap gap-1.5">
                        {TRANSACTION_STAGES.map((stage) => (
                          <button
                            key={stage}
                            onClick={() => {
                              void updateTransactionStage(tx.id, stage);
                            }}
                            className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors ${
                              tx.stage === stage
                                ? 'bg-emerald-900 text-white'
                                : 'bg-stone-100 dark:bg-stone-800 text-stone-600 dark:text-stone-400 hover:bg-stone-200'
                            }`}
                          >
                            {stage}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                );
              })}

              {transactions.length === 0 && (
                <div className="p-12 text-center text-stone-500 dark:text-stone-400">
                  No transactions in pipeline yet.
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* AUDIT & VERIFICATION MODAL */}
      {selectedPropertyForAudit && auditState && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-950/75 backdrop-blur-sm">
          <div className="bg-white dark:bg-stone-900 w-full max-w-xl rounded-3xl shadow-2xl border border-stone-200 dark:border-stone-800 overflow-hidden">
            <div className="p-6 bg-stone-900 text-white flex items-center justify-between">
              <div>
                <span className="text-xs uppercase tracking-wider text-emerald-400 font-semibold">
                  Verification Audit
                </span>
                <h3 className="text-lg font-bold mt-0.5 line-clamp-1">
                  {selectedPropertyForAudit.title}
                </h3>
              </div>
              <button
                onClick={() => setSelectedPropertyForAudit(null)}
                className="p-2 text-stone-400 hover:text-white rounded-full"
              >
                <XCircle className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-5 max-h-[80vh] overflow-y-auto">
              {auditError && (
                <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800/60 text-xs text-red-700 dark:text-red-300 font-medium">
                  {auditError}
                </div>
              )}

              {/* Confidential Lister / Property Owner Dossier (Admin Eyes Only) */}
              <div className="p-4 rounded-xl bg-amber-50/80 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 text-xs">
                <div className="flex items-center justify-between mb-2">
                  <span className="font-bold text-amber-950 dark:text-amber-200 uppercase tracking-wider text-[11px] flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                    <span>Confidential Lister Record (Admin Eyes Only)</span>
                  </span>
                  <span className="text-[10px] px-2 py-0.5 rounded bg-amber-200/80 dark:bg-amber-900/60 text-amber-900 dark:text-amber-200 font-semibold">
                    Hidden from Public
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-stone-700 dark:text-stone-300">
                  <div>
                    <span className="text-stone-400 block text-[10px]">Registered Name:</span>
                    <strong className="text-stone-900 dark:text-white">
                      {selectedPropertyForAudit.advertiser?.name || 'Unspecified'}
                    </strong>{' '}
                    ({selectedPropertyForAudit.advertiser?.type || 'Lister'})
                  </div>
                  <div>
                    <span className="text-stone-400 block text-[10px]">Direct Phone:</span>
                    {selectedPropertyForAudit.advertiser?.phone ? (
                      <a
                        href={`tel:${selectedPropertyForAudit.advertiser.phone}`}
                        className="font-mono text-emerald-700 dark:text-emerald-400 font-semibold underline"
                      >
                        {selectedPropertyForAudit.advertiser.phone}
                      </a>
                    ) : (
                      <span className="text-stone-400">None provided</span>
                    )}
                  </div>
                  <div>
                    <span className="text-stone-400 block text-[10px]">Direct WhatsApp:</span>
                    {selectedPropertyForAudit.advertiser?.whatsapp ? (
                      <a
                        href={`https://wa.me/${selectedPropertyForAudit.advertiser.whatsapp.replace(
                          /[^0-9]/g,
                          ''
                        )}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-mono text-emerald-700 dark:text-emerald-400 font-semibold underline"
                      >
                        {selectedPropertyForAudit.advertiser.whatsapp}
                      </a>
                    ) : (
                      <span className="text-stone-400">None provided</span>
                    )}
                  </div>
                </div>
              </div>

              {/* 4-Point Verification Checklist */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-stone-500 mb-3">
                  4-Point Field & Registry Checklist
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {[
                    { key: 'advertiserVerified', label: '1. Advertiser Identity Verified' },
                    { key: 'locationConfirmed', label: '2. Boundary & Location Confirmed' },
                    { key: 'priceConfirmed', label: '3. Asking Price & Terms Confirmed' },
                    { key: 'availabilityConfirmed', label: '4. Active Availability Confirmed' }
                  ].map((item) => {
                    const checked = Boolean(
                      auditState.details[item.key as keyof PropertyVerificationDetails]
                    );
                    return (
                      <button
                        key={item.key}
                        type="button"
                        onClick={() =>
                          setAuditState((prev) =>
                            prev
                              ? {
                                  ...prev,
                                  details: {
                                    ...prev.details,
                                    [item.key]: !checked
                                  }
                                }
                              : null
                          )
                        }
                        className={`p-3.5 rounded-xl border text-left flex items-center justify-between transition-all ${
                          checked
                            ? 'bg-emerald-50/80 dark:bg-emerald-950/40 border-emerald-600 text-emerald-950 dark:text-emerald-200'
                            : 'bg-stone-50 dark:bg-stone-800/50 border-stone-200 dark:border-stone-700 text-stone-600 dark:text-stone-400'
                        }`}
                      >
                        <span className="text-xs font-semibold">{item.label}</span>
                        <div
                          className={`w-5 h-5 rounded-md flex items-center justify-center ${
                            checked
                              ? 'bg-emerald-700 text-white'
                              : 'border border-stone-300 dark:border-stone-600'
                          }`}
                        >
                          {checked && <Check className="w-3.5 h-3.5" />}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Verification Status & Publication Status */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-stone-500 mb-2">
                    Verification Badge Status
                  </label>
                  <select
                    value={auditState.verificationStatus}
                    onChange={(e) =>
                      setAuditState((prev) =>
                        prev
                          ? {
                              ...prev,
                              verificationStatus: e.target.value as VerificationStatus
                            }
                          : null
                      )
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl bg-stone-50 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 text-sm font-semibold text-stone-900 dark:text-white"
                  >
                    <option value="verified">Verified (Green Badge)</option>
                    <option value="pending">Verification Pending</option>
                    <option value="unverified">Unverified</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-stone-500 mb-2">
                    Marketplace Visibility
                  </label>
                  <select
                    value={auditState.publishListing ? 'published' : 'pending'}
                    onChange={(e) =>
                      setAuditState((prev) =>
                        prev
                          ? {
                              ...prev,
                              publishListing: e.target.value === 'published'
                            }
                          : null
                      )
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl bg-stone-50 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 text-sm font-semibold text-stone-900 dark:text-white"
                  >
                    <option value="published">Published (Live in Search)</option>
                    <option value="pending">Pending Review (Hidden)</option>
                  </select>
                </div>
              </div>

              {/* Inspector Notes */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-stone-500 mb-2">
                  Field Inspector & Title Registry Notes
                </label>
                <textarea
                  rows={3}
                  value={auditState.details.notes || ''}
                  onChange={(e) =>
                    setAuditState((prev) =>
                      prev
                        ? {
                            ...prev,
                            details: {
                              ...prev.details,
                              notes: e.target.value
                            }
                          }
                        : null
                    )
                  }
                  placeholder="Enter registry check findings, surveyor remarks, or physical inspection notes..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-stone-50 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 text-sm text-stone-900 dark:text-white"
                />
              </div>

              <div className="flex items-center justify-between gap-3 pt-4 border-t border-stone-200 dark:border-stone-800">
                <button
                  type="button"
                  onClick={() => {
                    setPropertyToDelete(selectedPropertyForAudit);
                    setDeleteError(null);
                  }}
                  className="px-3.5 py-2.5 rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50/60 dark:bg-rose-950/40 text-xs font-semibold text-rose-700 dark:text-rose-400 hover:bg-rose-100 dark:hover:bg-rose-900/70 flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" /> Delete Listing
                </button>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setSelectedPropertyForAudit(null)}
                    className="px-4 py-2.5 rounded-xl text-sm font-semibold text-stone-600 dark:text-stone-400 hover:bg-stone-100 dark:hover:bg-stone-800 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={isSavingAudit}
                    onClick={handleSaveAudit}
                    className="px-6 py-2.5 rounded-xl bg-emerald-900 hover:bg-emerald-800 disabled:opacity-50 text-white text-sm font-semibold shadow-sm cursor-pointer"
                  >
                    {isSavingAudit ? 'Saving Audit...' : 'Save Verification Decision'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* DELETE LISTING CONFIRMATION MODAL (ADMIN ONLY) */}
      {propertyToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-950/75 backdrop-blur-xs animate-fade-in">
          <div className="bg-white dark:bg-stone-900 rounded-3xl max-w-lg w-full p-6 sm:p-7 shadow-2xl border border-stone-200 dark:border-stone-800 relative">
            <div className="flex items-start gap-4 mb-4">
              <div className="w-12 h-12 rounded-2xl bg-rose-100 dark:bg-rose-950/80 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-mono text-stone-400">#{propertyToDelete.id}</span>
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300">
                    Admin Deletion
                  </span>
                </div>
                <h3 className="text-xl font-bold text-stone-900 dark:text-white mt-1">
                  Permanently Delete Listing?
                </h3>
                <p className="text-xs text-stone-500 dark:text-stone-400 mt-0.5">
                  This action is irreversible. Supabase Storage photos and records will be deleted.
                </p>
              </div>
            </div>

            {/* Property Details Card */}
            <div className="p-3.5 rounded-2xl bg-stone-50 dark:bg-stone-800/60 border border-stone-200/80 dark:border-stone-700/60 mb-5 flex items-center gap-3.5">
              {propertyToDelete.images?.[0] ? (
                <img
                  src={propertyToDelete.images[0]}
                  alt={propertyToDelete.title}
                  className="w-18 h-16 rounded-xl object-cover shrink-0 bg-stone-200 dark:bg-stone-700"
                />
              ) : (
                <div className="w-18 h-16 rounded-xl bg-stone-200 dark:bg-stone-700 flex items-center justify-center text-xs text-stone-400 shrink-0">
                  No image
                </div>
              )}
              <div className="min-w-0 flex-1">
                <h4 className="font-bold text-stone-900 dark:text-white text-sm truncate">
                  {propertyToDelete.title}
                </h4>
                <p className="text-xs text-stone-500 dark:text-stone-400 flex items-center gap-1 mt-0.5">
                  <MapPin className="w-3.5 h-3.5" />
                  {propertyToDelete.location}, {propertyToDelete.district}
                </p>
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 mt-1 text-[11px] text-stone-600 dark:text-stone-400">
                  <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                    {formatPriceDisplay(
                      propertyToDelete.price,
                      propertyToDelete.transaction,
                      propertyToDelete.pricePeriod,
                      propertyToDelete.currency
                    )}
                  </span>
                  <span>•</span>
                  <span>Status: <strong className="capitalize">{propertyToDelete.listingStatus}</strong></span>
                  <span>•</span>
                  <span>Check: <strong className="capitalize">{propertyToDelete.verificationStatus}</strong></span>
                </div>
              </div>
            </div>

            {/* Safety & Permanent Impact Notice */}
            <div className="p-3.5 rounded-xl bg-rose-50/70 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 text-xs text-rose-800 dark:text-rose-300 space-y-1.5 mb-5">
              <p className="font-semibold flex items-center gap-1.5">
                <AlertCircle className="w-4 h-4 shrink-0" />
                Permanent removal impact:
              </p>
              <ul className="list-disc list-inside text-[11px] space-y-1 text-rose-700 dark:text-rose-300/90 pl-1">
                <li>All 4 property images will be removed from Supabase Storage (`property-images`).</li>
                <li>The property and all related verification records will be removed from the database.</li>
                <li>This listing will immediately disappear from search results and user dashboards.</li>
              </ul>
            </div>

            {/* Error Message Banner */}
            {deleteError && (
              <div className="p-3 mb-4 rounded-xl bg-rose-100 dark:bg-rose-900/40 border border-rose-300 dark:border-rose-800 text-xs text-rose-800 dark:text-rose-200 flex items-start gap-2">
                <XCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold">Deletion Failed</p>
                  <p className="mt-0.5">{deleteError}</p>
                </div>
              </div>
            )}

            {/* Actions */}
            <div className="flex items-center justify-end gap-3 pt-4 border-t border-stone-200 dark:border-stone-800">
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => {
                  setPropertyToDelete(null);
                  setDeleteError(null);
                }}
                className="px-4 py-2.5 rounded-xl text-xs font-semibold text-stone-600 dark:text-stone-400 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isDeleting}
                onClick={handleConfirmDelete}
                className="px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white text-xs font-semibold flex items-center gap-2 shadow-sm transition-colors cursor-pointer"
              >
                {isDeleting ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Deleting Listing & Photos...</span>
                  </>
                ) : (
                  <>
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Yes, Permanently Delete Listing</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
