import React from 'react';
import { useApp } from '../context/AppContext';
import {
  Heart,
  User as UserIcon,
  Plus,
  Sun,
  Moon,
  ShieldCheck,
  LogOut,
  Loader2,
  MapPin
} from 'lucide-react';

export const Navbar: React.FC = () => {
  const {
    currentPath,
    navigateTo,
    authStatus,
    currentUser,
    logout,
    openAuthModal,
    savedPropertyIds,
    viewingRequests,
    enquiries,
    properties,
    resetFilters,
    theme,
    toggleTheme,
    displayCurrency,
    setDisplayCurrency
  } = useApp();

  const handleNavClick = (path: string) => {
    if (path === '/search' || path === '/properties') {
      resetFilters();
    }
    navigateTo(path);
  };

  const pendingCount =
    properties.filter((p) => p.verificationStatus === 'pending').length +
    enquiries.filter((e) => e.status === 'New').length +
    viewingRequests.filter((v) => v.status === 'Pending').length;

  const isPropertiesActive =
    currentPath === '/search' ||
    currentPath === '/properties' ||
    currentPath.startsWith('/properties/');

  return (
    <header className="sticky top-0 z-40 w-full bg-white/95 dark:bg-[#0B0B0C]/95 backdrop-blur-md border-b border-stone-200/80 dark:border-stone-800 transition-colors duration-200">
      {/* Top Portal Utility Strip (Black #0B0B0C + Champagne Gold #D4AF37) */}
      <div className="bg-[#0B0B0C] text-stone-300 text-xs py-1.5 px-4 border-b border-stone-800/90">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className="font-serif font-bold text-white tracking-wider">TYGA ESTATES</span>
            <span className="text-[#D4AF37] font-medium inline-flex items-center gap-1">
              <MapPin className="w-3 h-3 shrink-0" />
              <span>Rubaga Road, Kampala</span>
            </span>
            <span className="hidden lg:inline xl:hidden text-stone-400">
              • Airtel <span className="text-white font-mono">+256 759 705 328</span> | MTN{' '}
              <span className="text-[#D4AF37] font-mono">+256 764 384 080</span>
            </span>
            <span className="hidden xl:inline text-stone-400">
              • Airtel{' '}
              <a href="tel:+256759705328" className="text-white font-mono hover:underline">
                +256 759 705 328
              </a>
              {' / '}
              <a href="tel:+256750529936" className="text-white font-mono hover:underline">
                +256 750 529 936
              </a>{' '}
              | MTN{' '}
              <a href="tel:+256764384080" className="text-[#D4AF37] font-mono hover:underline">
                +256 764 384 080
              </a>
              {' / '}
              <a href="tel:+256775424746" className="text-[#D4AF37] font-mono hover:underline">
                +256 775 424 746
              </a>
            </span>
          </div>

          <div className="flex items-center gap-3 ml-auto">
            {/* Global UGX / USD Currency Switcher */}
            <div
              className="inline-flex items-center rounded-md bg-stone-900 border border-stone-700 p-0.5 text-[11px] font-bold"
              role="group"
              aria-label="Currency selector"
            >
              <button
                type="button"
                onClick={() => setDisplayCurrency('UGX')}
                className={`px-2 py-0.5 rounded transition-colors cursor-pointer ${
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
                className={`px-2 py-0.5 rounded transition-colors cursor-pointer ${
                  displayCurrency === 'USD'
                    ? 'bg-[#D4AF37] text-[#0B0B0C]'
                    : 'text-stone-300 hover:text-white'
                }`}
              >
                USD
              </button>
            </div>

            {authStatus === 'loading' ? (
              <span className="hidden sm:flex items-center gap-1.5 text-stone-400">
                <Loader2 className="w-3 h-3 animate-spin text-[#D4AF37]" />
                <span>Session...</span>
              </span>
            ) : currentUser ? (
              <div className="flex items-center gap-2.5">
                <span className="hidden sm:inline text-stone-300">
                  <strong className="text-white">{currentUser.name.split(' ')[0]}</strong>{' '}
                  <span className="uppercase text-[10px] px-1.5 py-0.5 rounded bg-stone-800 text-[#D4AF37] border border-stone-700 ml-1">
                    {currentUser.role}
                  </span>
                </span>
                {currentUser.role === 'admin' && (
                  <button
                    onClick={() => handleNavClick('/admin')}
                    className={`flex items-center gap-1 px-2 py-0.5 rounded font-semibold transition-colors cursor-pointer ${
                      currentPath === '/admin'
                        ? 'bg-[#D4AF37] text-[#0B0B0C]'
                        : 'bg-stone-800 hover:bg-stone-700 text-[#D4AF37] border border-stone-700'
                    }`}
                  >
                    <ShieldCheck className="w-3 h-3" />
                    <span>Admin</span>
                    {pendingCount > 0 && (
                      <span className="px-1 bg-[#D4AF37] text-[#0B0B0C] rounded text-[10px] font-bold">
                        {pendingCount}
                      </span>
                    )}
                  </button>
                )}
                <button
                  onClick={() => void logout()}
                  className="flex items-center gap-1 px-2 py-0.5 rounded bg-stone-800 hover:bg-stone-700 text-stone-300 hover:text-white border border-stone-700 transition-colors cursor-pointer"
                >
                  <LogOut className="w-3 h-3" />
                  <span className="hidden sm:inline">Sign Out</span>
                </button>
              </div>
            ) : (
              <button
                onClick={() => openAuthModal('Create an account or sign in to continue.')}
                className="text-[#D4AF37] hover:text-[#e2c56e] font-semibold transition-colors cursor-pointer"
              >
                Sign In / Register
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Main Three-Zone Header */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-20">
          {/* Brand Wordmark */}
          <div
            className="flex items-center gap-3 cursor-pointer group shrink-0"
            onClick={() => handleNavClick('/')}
          >
            <img
              src="/assets/logo.svg"
              alt="TYGA ESTATES Logo"
              className="w-10 h-10 rounded-xl object-contain bg-[#0B0B0C] border border-[#D4AF37]/40 shadow-sm group-hover:scale-105 transition-transform"
            />
            <div className="flex flex-col">
              <span className="font-serif font-bold text-lg sm:text-xl tracking-wider text-[#0B0B0C] dark:text-white leading-none">
                TYGA <span className="text-[#D4AF37]">ESTATES</span>
              </span>
              <span className="text-[10px] uppercase tracking-widest text-stone-500 dark:text-stone-400 font-medium mt-1">
                Uganda Luxury Real Estate
              </span>
            </div>
          </div>

          {/* Center Navigation Links */}
          <nav className="hidden lg:flex items-center gap-6" aria-label="Primary Navigation">
            <button
              onClick={() => handleNavClick('/properties')}
              className={`text-sm font-medium transition-colors cursor-pointer py-1 ${
                isPropertiesActive
                  ? 'text-[#0B0B0C] dark:text-white font-bold border-b-2 border-[#D4AF37]'
                  : 'text-stone-600 dark:text-stone-300 hover:text-[#0B0B0C] dark:hover:text-white'
              }`}
            >
              Properties
            </button>
            <button
              onClick={() => handleNavClick('/land')}
              className={`text-sm font-medium transition-colors cursor-pointer py-1 ${
                currentPath === '/land'
                  ? 'text-[#0B0B0C] dark:text-white font-bold border-b-2 border-[#D4AF37]'
                  : 'text-stone-600 dark:text-stone-300 hover:text-[#0B0B0C] dark:hover:text-white'
              }`}
            >
              Land
            </button>
            <button
              onClick={() => handleNavClick('/rentals')}
              className={`text-sm font-medium transition-colors cursor-pointer py-1 ${
                currentPath === '/rentals'
                  ? 'text-[#0B0B0C] dark:text-white font-bold border-b-2 border-[#D4AF37]'
                  : 'text-stone-600 dark:text-stone-300 hover:text-[#0B0B0C] dark:hover:text-white'
              }`}
            >
              Rentals
            </button>
            <button
              onClick={() => handleNavClick('/guides')}
              className={`text-sm font-medium transition-colors cursor-pointer py-1 ${
                currentPath === '/guides' || currentPath.startsWith('/guides/')
                  ? 'text-[#0B0B0C] dark:text-white font-bold border-b-2 border-[#D4AF37]'
                  : 'text-stone-600 dark:text-stone-300 hover:text-[#0B0B0C] dark:hover:text-white'
              }`}
            >
              Guides
            </button>
            <button
              onClick={() => handleNavClick('/contact')}
              className={`text-sm font-medium transition-colors cursor-pointer py-1 ${
                currentPath === '/contact'
                  ? 'text-[#0B0B0C] dark:text-white font-bold border-b-2 border-[#D4AF37]'
                  : 'text-stone-600 dark:text-stone-300 hover:text-[#0B0B0C] dark:hover:text-white'
              }`}
            >
              Contact
            </button>
          </nav>

          {/* Right Actions */}
          <div className="hidden md:flex items-center gap-2.5 shrink-0">
            <button
              onClick={toggleTheme}
              className="p-2.5 text-stone-600 dark:text-stone-300 hover:text-[#0B0B0C] dark:hover:text-white hover:bg-stone-100 dark:hover:bg-stone-800 rounded-full transition-colors cursor-pointer"
              aria-label="Toggle Dark Mode"
            >
              {theme === 'dark' ? (
                <Sun className="w-5 h-5 text-[#D4AF37]" />
              ) : (
                <Moon className="w-5 h-5" />
              )}
            </button>

            <button
              onClick={() => handleNavClick('/dashboard')}
              className="relative p-2.5 text-stone-600 dark:text-stone-300 hover:text-[#0B0B0C] dark:hover:text-white hover:bg-stone-100 dark:hover:bg-stone-800 rounded-full transition-colors cursor-pointer"
              title="Saved Properties & Viewings"
              aria-label="Saved Properties & Viewings"
            >
              <Heart className="w-5 h-5" />
              {savedPropertyIds.length > 0 && (
                <span className="absolute top-1.5 right-1.5 w-4 h-4 bg-[#D4AF37] text-[#0B0B0C] text-[10px] font-bold flex items-center justify-center rounded-full tabular-nums">
                  {savedPropertyIds.length}
                </span>
              )}
            </button>

            {currentUser ? (
              <button
                onClick={() => handleNavClick('/dashboard')}
                className="flex items-center gap-2 pl-2 pr-3.5 py-1.5 rounded-full border border-stone-200 dark:border-stone-800 hover:border-[#D4AF37] bg-stone-50/80 dark:bg-stone-900/80 transition-all cursor-pointer"
              >
                <div className="w-7 h-7 rounded-full bg-[#0B0B0C] text-[#D4AF37] border border-[#D4AF37]/40 flex items-center justify-center font-bold text-xs">
                  {currentUser.name.charAt(0)}
                </div>
                <span className="text-sm font-medium text-stone-800 dark:text-stone-200 max-w-[90px] truncate">
                  {currentUser.name.split(' ')[0]}
                </span>
              </button>
            ) : (
              <button
                onClick={() => openAuthModal('Create an account or sign in to continue.')}
                className="flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium text-stone-800 dark:text-stone-200 hover:text-[#0B0B0C] dark:hover:text-white hover:bg-stone-100 dark:hover:bg-stone-800 rounded-full transition-colors cursor-pointer"
              >
                <UserIcon className="w-4 h-4" />
                <span>Sign In</span>
              </button>
            )}

            {currentUser?.role === 'admin' && (
              <button
                onClick={() => handleNavClick('/list-property')}
                className="flex items-center gap-2 px-5 py-2.5 bg-[#D4AF37] hover:bg-[#e2c56e] text-[#0B0B0C] font-bold text-sm rounded-full shadow-sm hover:shadow-md transition-all cursor-pointer"
              >
                <Plus className="w-4 h-4 stroke-[2.5]" />
                <span>List Property</span>
              </button>
            )}
          </div>

          {/* Mobile Quick Theme + Browse */}
          <div className="flex md:hidden items-center gap-2">
            {currentUser?.role === 'admin' && (
              <button
                onClick={() => handleNavClick('/list-property')}
                className="px-3 py-1.5 bg-[#D4AF37] text-[#0B0B0C] font-bold text-xs rounded-full cursor-pointer"
              >
                + List
              </button>
            )}
            <button
              onClick={toggleTheme}
              className="p-2 text-stone-600 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800 rounded-full transition-colors"
              aria-label="Toggle Dark Mode"
            >
              {theme === 'dark' ? (
                <Sun className="w-5 h-5 text-[#D4AF37]" />
              ) : (
                <Moon className="w-5 h-5" />
              )}
            </button>
          </div>
        </div>
      </div>
    </header>
  );
};
