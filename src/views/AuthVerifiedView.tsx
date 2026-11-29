import React, { useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { applySeoMetadata } from '../utils/seo';
import {
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  Building2,
  Lock,
  Home,
  ShieldCheck,
  Loader2
} from 'lucide-react';

export const AuthVerifiedView: React.FC = () => {
  const {
    currentUser,
    isAuthenticated,
    isAuthLoading,
    navigateTo,
    openAuthModal
  } = useApp();

  const searchParams =
    typeof window !== 'undefined'
      ? new URLSearchParams(window.location.search)
      : new URLSearchParams();
  const statusParam = (searchParams.get('status') || '').toLowerCase();
  const isExpired = statusParam === 'expired';

  useEffect(() => {
    applySeoMetadata({
      title: isExpired
        ? 'Verification Link Expired | TYGA ESTATES'
        : 'Account Verified | TYGA ESTATES',
      description: 'Email verification status for your TYGA ESTATES account.',
      canonicalPath: '/auth/verified',
      noIndex: true
    });
  }, [isExpired]);

  const showLoading = !isExpired && isAuthLoading;
  const showSuccess = !isExpired && !showLoading && (isAuthenticated || Boolean(currentUser));

  return (
    <div className="min-h-[82vh] flex items-center justify-center px-4 py-16 bg-white dark:bg-[#0B0B0C] transition-colors">
      <div className="max-w-lg w-full rounded-3xl bg-white dark:bg-[#111215] border border-stone-200 dark:border-[#D4AF37]/35 p-8 sm:p-10 shadow-2xl text-center">
        {/* Luxury Brand Pill */}
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#0B0B0C] text-[#D4AF37] border border-[#D4AF37]/40 text-xs font-semibold uppercase tracking-widest mb-7">
          <Building2 className="w-3.5 h-3.5" />
          <span>TYGA ESTATES • Account Security</span>
        </div>

        {showLoading ? (
          <div className="py-6 space-y-4">
            <div className="w-16 h-16 rounded-2xl bg-[#0B0B0C] border border-[#D4AF37]/40 text-[#D4AF37] flex items-center justify-center mx-auto shadow-lg">
              <Loader2 className="w-8 h-8 animate-spin" />
            </div>
            <h1 className="text-2xl font-serif font-bold text-[#0B0B0C] dark:text-white">
              Finalizing Your Session
            </h1>
            <p className="text-sm text-stone-600 dark:text-stone-300 max-w-sm mx-auto">
              Checking your verified TYGA ESTATES session...
            </p>
          </div>
        ) : showSuccess ? (
          <div className="space-y-6 animate-in fade-in zoom-in-95 duration-300">
            {/* Gold Checkmark Icon */}
            <div className="w-20 h-20 rounded-2xl bg-[#0B0B0C] border-2 border-[#D4AF37] text-[#D4AF37] flex items-center justify-center mx-auto shadow-xl">
              <CheckCircle2 className="w-10 h-10 stroke-[2.2]" />
            </div>

            <div className="space-y-2.5">
              <h1 className="text-2xl sm:text-3xl font-serif font-bold text-[#0B0B0C] dark:text-white leading-tight">
                Account Created &amp; Verified Successfully!
              </h1>
              <p className="text-sm text-stone-600 dark:text-stone-300 max-w-md mx-auto leading-relaxed">
                Welcome to TYGA ESTATES. Your account is active and you are already signed in.
              </p>
            </div>

            {currentUser?.email && (
              <div className="p-4 rounded-2xl bg-stone-50 dark:bg-[#0B0B0C] border border-[#D4AF37]/40 text-xs text-stone-800 dark:text-stone-200 flex items-center gap-3 text-left">
                <ShieldCheck className="w-5 h-5 shrink-0 text-[#D4AF37]" />
                <div>
                  <span className="block text-[11px] uppercase tracking-wider text-stone-500 dark:text-stone-400 font-semibold">
                    Verified &amp; Signed In As
                  </span>
                  <strong className="text-sm font-semibold text-[#0B0B0C] dark:text-white break-all">
                    {currentUser.email}
                  </strong>
                </div>
              </div>
            )}

            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => navigateTo('/')}
                className="w-full sm:w-auto px-6 py-3.5 rounded-xl bg-[#D4AF37] hover:bg-[#e2c56e] text-[#0B0B0C] font-bold text-sm transition-colors shadow-md flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>Continue to Tyga Estates →</span>
              </button>
              <button
                type="button"
                onClick={() => navigateTo('/properties')}
                className="w-full sm:w-auto px-6 py-3.5 rounded-xl bg-[#0B0B0C] dark:bg-stone-800 hover:bg-stone-900 dark:hover:bg-stone-700 text-white border border-stone-800 dark:border-stone-700 font-semibold text-sm transition-colors flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>Browse Properties</span>
                <ArrowRight className="w-4 h-4 text-[#D4AF37]" />
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-6 animate-in fade-in duration-300">
            <div className="w-20 h-20 rounded-2xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800/70 text-rose-600 dark:text-rose-400 flex items-center justify-center mx-auto shadow-inner">
              <AlertCircle className="w-10 h-10" />
            </div>

            <div className="space-y-2.5">
              <h1 className="text-2xl sm:text-3xl font-serif font-bold text-[#0B0B0C] dark:text-white leading-tight">
                {isExpired
                  ? 'Verification Link Expired or Invalid'
                  : 'Sign In to Access Your Account'}
              </h1>
              <p className="text-sm text-stone-600 dark:text-stone-300 max-w-md mx-auto leading-relaxed">
                {isExpired
                  ? 'This email verification link has expired, is invalid, or has already been used. If you already verified your account, sign in below to continue.'
                  : 'Your session is not currently active. Sign in with your verified email and password to continue.'}
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-stone-50 dark:bg-[#0B0B0C] border border-[#D4AF37]/35 text-xs text-stone-700 dark:text-stone-300 text-left space-y-1">
              <p className="font-semibold text-[#0B0B0C] dark:text-[#D4AF37]">
                Need assistance?
              </p>
              <p className="leading-relaxed">
                Sign in below or reach our Rubaga Road support desk on{' '}
                <span className="font-mono">+256 759 705 328</span>.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() =>
                  openAuthModal(
                    'Sign in to your TYGA ESTATES account or create a new account.'
                  )
                }
                className="w-full sm:w-auto px-7 py-3.5 rounded-xl bg-[#D4AF37] hover:bg-[#e2c56e] text-[#0B0B0C] font-bold text-sm transition-colors shadow-md flex items-center justify-center gap-2 cursor-pointer"
              >
                <Lock className="w-4 h-4" />
                <span>Sign In</span>
              </button>
              <button
                type="button"
                onClick={() => navigateTo('/')}
                className="w-full sm:w-auto px-6 py-3.5 rounded-xl bg-[#0B0B0C] dark:bg-stone-800 hover:bg-stone-900 dark:hover:bg-stone-700 text-white border border-stone-800 dark:border-stone-700 font-semibold text-sm transition-colors flex items-center justify-center gap-2 cursor-pointer"
              >
                <Home className="w-4 h-4 text-[#D4AF37]" />
                <span>Return Home</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AuthVerifiedView;
