import React from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { MobileNav } from './components/MobileNav';
import { AuthModal } from './components/AuthModal';
import { ContactAgentModal } from './components/ContactAgentModal';
import { ViewingRequestModal } from './components/ViewingRequestModal';
import { BookPropertyModal } from './components/BookPropertyModal';
import { HomeView } from './views/HomeView';
import { SearchView } from './views/SearchView';
import { PropertyDetailView } from './views/PropertyDetailView';
import { DashboardView } from './views/DashboardView';
import { ListPropertyView } from './views/ListPropertyView';
import { AdminView } from './views/AdminView';
import { ProtectedRoute } from './components/ProtectedRoute';
import { AuthCallbackView } from './views/AuthCallbackView';
import { AuthConfirmView } from './views/AuthConfirmView';
import { AuthVerifiedView } from './views/AuthVerifiedView';
import { ContactUsView } from './views/ContactUsView';
import { CategoryDistrictView } from './views/CategoryDistrictView';
import { GuidesView } from './views/GuidesView';
import { NotFoundView } from './views/NotFoundView';
import { SEO_LANDING_PAGES } from './data/seoLandingData';
import { getSupabaseDiagnostics } from './lib/supabase';
import { CheckCircle2, Info, AlertCircle, X, Building2 } from 'lucide-react';

const AppContent: React.FC = () => {
  const {
    currentPath,
    isStorageConfigured,
    configurationError,
    toasts,
    dismissToast,
    contactAgentProperty,
    contactAgentDefaultTab,
    closeContactAgentModal,
    viewingModalProperty,
    closeViewingModal,
    bookingModalProperty,
    closeBookingModal
  } = useApp();

  // Production Startup & Configuration Check (Requirement 10 & 26):
  // Never fall back to Demo Mode if Supabase environment variables are missing.
  if (!isStorageConfigured) {
    const diagnostics = getSupabaseDiagnostics();
    return (
      <div className="min-h-screen flex items-center justify-center bg-stone-50 dark:bg-stone-950 p-6 font-sans">
        <div className="max-w-lg w-full bg-white dark:bg-stone-900 rounded-3xl border border-stone-200 dark:border-stone-800 shadow-lg p-8 text-center">
          <div className="w-16 h-16 rounded-2xl bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 flex items-center justify-center mx-auto mb-6">
            <AlertCircle className="w-8 h-8" />
          </div>
          <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-stone-500 dark:text-stone-400 mb-2">
            <Building2 className="w-3.5 h-3.5" />
            <span>TYGA ESTATES</span>
          </div>
          <h1 className="text-2xl font-bold text-stone-900 dark:text-white mb-3">
            {diagnostics.isDev
              ? 'Supabase Backend Configuration Required'
              : 'Service Temporarily Unavailable'}
          </h1>
          <p className="text-sm text-stone-600 dark:text-stone-400 leading-relaxed mb-6">
            {configurationError ||
              'TYGA ESTATES could not connect to the server. Please check your configuration and try again.'}
          </p>
          <div className="text-left bg-stone-100 dark:bg-stone-950 rounded-xl p-4 border border-stone-200 dark:border-stone-800 text-xs font-mono text-stone-700 dark:text-stone-300 space-y-1.5">
            <div className="text-stone-500 dark:text-stone-400 font-sans font-semibold mb-1.5">
              Startup Diagnostics (mode: {diagnostics.mode}):
            </div>
            <div>
              VITE_SUPABASE_URL:{' '}
              {diagnostics.urlPresent
                ? diagnostics.urlValidFormat
                  ? 'present (valid URL)'
                  : 'present (invalid URL format)'
                : 'MISSING'}
            </div>
            <div>
              VITE_SUPABASE_PUBLISHABLE_KEY:{' '}
              {diagnostics.publishableKeyPresent ? 'present' : 'MISSING'}
            </div>
            <div>VITE_SUPABASE_STORAGE_BUCKET: {diagnostics.storageBucket}</div>
            <div>
              Supabase Client Created: {diagnostics.clientCreated ? 'true' : 'false'}
            </div>
            {diagnostics.initErrorMessage && (
              <div className="text-rose-600 dark:text-rose-400">
                Init Error: {diagnostics.initErrorMessage}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  const normalizedPath = (currentPath || '/').split('?')[0].split('#')[0] || '/';

  const renderCurrentView = () => {
    if (normalizedPath === '/' || normalizedPath === '') {
      return <HomeView />;
    }
    if (normalizedPath === '/search' || normalizedPath === '/properties') {
      return <SearchView />;
    }
    if (SEO_LANDING_PAGES[normalizedPath]) {
      return <CategoryDistrictView config={SEO_LANDING_PAGES[normalizedPath]} />;
    }
    if (normalizedPath.startsWith('/properties/')) {
      const slug = normalizedPath.replace('/properties/', '').replace(/^\/+|\/+$/g, '');
      if (!slug) {
        return <SearchView />;
      }
      return <PropertyDetailView slug={slug} />;
    }
    if (normalizedPath === '/guides') {
      return <GuidesView />;
    }
    if (normalizedPath.startsWith('/guides/')) {
      const guideSlug = normalizedPath.replace('/guides/', '').replace(/^\/+|\/+$/g, '');
      return <GuidesView slug={guideSlug} />;
    }
    if (normalizedPath === '/dashboard') {
      return (
        <ProtectedRoute
          title="Create an account or sign in to continue."
          description="Access your saved properties and manage viewing requests across Uganda."
        >
          <DashboardView />
        </ProtectedRoute>
      );
    }
    if (normalizedPath === '/list-property') {
      return (
        <ProtectedRoute
          requiredRole="admin"
          title="Admin Sign-In Required"
          description="Please sign in with an authorized TYGA ESTATES Admin account to publish property listings."
          unauthorizedTitle="Admin-Only Listing Portal"
          unauthorizedDescription="Publishing property listings is restricted strictly to authorized TYGA ESTATES Admin accounts. Please contact our Rubaga Road office if you would like us to list a property on your behalf."
        >
          <ListPropertyView />
        </ProtectedRoute>
      );
    }
    if (normalizedPath.startsWith('/edit-property/')) {
      const editId = normalizedPath.replace('/edit-property/', '');
      return (
        <ProtectedRoute
          requiredRole="admin"
          title="Admin Sign-In Required"
          description="Please sign in with an authorized TYGA ESTATES Admin account to edit property listings and photographs."
          unauthorizedTitle="Admin-Only Listing Portal"
          unauthorizedDescription="Editing property listings is restricted strictly to authorized TYGA ESTATES Admin accounts."
        >
          <ListPropertyView editPropertyId={editId} />
        </ProtectedRoute>
      );
    }
    if (normalizedPath === '/admin') {
      return (
        <ProtectedRoute
          requiredRole="admin"
          title="Admin Sign-In Required"
          description="Please sign in with an authorized TYGA ESTATES Admin account to access verification and transaction pipelines."
          unauthorizedTitle="Admin Operations Desk"
          unauthorizedDescription="Access to property verification, field inspection audits, and transaction pipelines requires an authorized TYGA ESTATES Admin account."
        >
          <AdminView />
        </ProtectedRoute>
      );
    }
    if (normalizedPath === '/contact') {
      return <ContactUsView />;
    }
    if (normalizedPath === '/auth/confirm') {
      return <AuthConfirmView />;
    }
    if (normalizedPath === '/auth/verified') {
      return <AuthVerifiedView />;
    }
    if (normalizedPath === '/auth/callback' || normalizedPath === '/auth/confirmed') {
      return <AuthCallbackView />;
    }

    return (
      <NotFoundView
        title="Page Not Found"
        message="The page you requested does not exist or may have moved. Browse verified listings across Kampala, Wakiso, Mukono, and Entebbe."
      />
    );
  };

  return (
    <div className="min-h-screen flex flex-col bg-white dark:bg-[#0B0B0C] text-[#0B0B0C] dark:text-white font-sans selection:bg-[#D4AF37] selection:text-[#0B0B0C] transition-colors">
      {/* Top Navigation */}
      <Navbar />

      {/* Main View Container */}
      <main className="flex-1">
        {renderCurrentView()}
      </main>

      {/* Global Footer */}
      <Footer />

      {/* Mobile Bottom Navigation */}
      <MobileNav />

      {/* Global Contextual Auth Modal */}
      <AuthModal />

      {/* Global Contact Agent Modal */}
      {contactAgentProperty && (
        <ContactAgentModal
          property={contactAgentProperty}
          isOpen={!!contactAgentProperty}
          onClose={closeContactAgentModal}
          defaultTab={contactAgentDefaultTab}
        />
      )}

      {/* Global Viewing Request Modal */}
      {viewingModalProperty && (
        <ViewingRequestModal
          property={viewingModalProperty}
          isOpen={!!viewingModalProperty}
          onClose={closeViewingModal}
        />
      )}

      {/* Global Book Property Modal */}
      {bookingModalProperty && (
        <BookPropertyModal
          property={bookingModalProperty}
          isOpen={!!bookingModalProperty}
          onClose={closeBookingModal}
        />
      )}

      {/* Interactive Toast Notifications Container */}
      <div
        aria-live="polite"
        className="fixed bottom-16 sm:bottom-6 right-4 sm:right-6 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none"
      >
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`pointer-events-auto flex items-center justify-between gap-3 p-3.5 rounded-xl shadow-lg border text-xs font-medium backdrop-blur-md animate-in slide-in-from-bottom-2 duration-200 transition-colors ${
              toast.type === 'success'
                ? 'bg-[#0B0B0C]/95 text-white border-[#D4AF37]/60'
                : toast.type === 'error'
                ? 'bg-rose-950/95 text-rose-100 border-rose-800'
                : 'bg-[#0B0B0C]/95 text-white border-zinc-700'
            }`}
          >
            <div className="flex items-center gap-2.5">
              {toast.type === 'success' && (
                <CheckCircle2 className="w-4 h-4 text-[#D4AF37] shrink-0" />
              )}
              {toast.type === 'error' && (
                <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
              )}
              {toast.type === 'info' && (
                <Info className="w-4 h-4 text-[#D4AF37] shrink-0" />
              )}
              <span>{toast.text}</span>
            </div>

            <button
              onClick={() => dismissToast(toast.id)}
              className="p-1 text-stone-400 hover:text-white rounded-md transition-colors shrink-0"
              aria-label="Dismiss notification"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};

export default function App() {
  return (
    <AppProvider>
      <AppContent />
    </AppProvider>
  );
}
