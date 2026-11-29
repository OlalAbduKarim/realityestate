import React, { useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { getRequiredSupabaseClient, isSupabaseConfigured } from '../lib/supabase';
import { authService } from '../services/authService';
import { Loader2, ShieldCheck } from 'lucide-react';

type SupportedOtpType =
  | 'signup'
  | 'email'
  | 'recovery'
  | 'invite'
  | 'magiclink'
  | 'email_change';

function sanitizeNextPath(rawNext: string | null): string {
  if (!rawNext) return '/auth/verified';
  const trimmed = rawNext.trim();
  if (!trimmed.startsWith('/') || trimmed.startsWith('//')) {
    return '/auth/verified';
  }
  return trimmed;
}

function normalizeOtpType(rawType: string | null): SupportedOtpType {
  const lower = (rawType || '').toLowerCase();
  if (
    lower === 'signup' ||
    lower === 'email' ||
    lower === 'recovery' ||
    lower === 'invite' ||
    lower === 'magiclink' ||
    lower === 'email_change'
  ) {
    return lower;
  }
  return 'signup';
}

export const AuthConfirmView: React.FC = () => {
  const { navigateTo, refreshCurrentUser } = useApp();

  useEffect(() => {
    let isCancelled = false;

    const handleConfirm = async () => {
      if (!isSupabaseConfigured()) {
        if (!isCancelled) {
          navigateTo('/auth/verified?status=expired');
        }
        return;
      }

      const client = getRequiredSupabaseClient();

      try {
        const searchParams = new URLSearchParams(window.location.search);
        const hashString = window.location.hash.startsWith('#')
          ? window.location.hash.substring(1)
          : window.location.hash;
        const hashParams = new URLSearchParams(hashString);

        const error = searchParams.get('error') || hashParams.get('error');
        const errorDesc =
          searchParams.get('error_description') ||
          hashParams.get('error_description') ||
          searchParams.get('error_code') ||
          hashParams.get('error_code');

        const tokenHash =
          searchParams.get('token_hash') || hashParams.get('token_hash');
        const typeParam = searchParams.get('type') || hashParams.get('type');
        const code = searchParams.get('code');
        const accessToken = hashParams.get('access_token');
        const refreshToken = hashParams.get('refresh_token');
        const nextPath = sanitizeNextPath(searchParams.get('next'));

        // Immediately clear sensitive parameters from browser bar
        if (tokenHash || code || accessToken || error || errorDesc) {
          window.history.replaceState(null, '', '/auth/confirm');
        }

        if (error || errorDesc) {
          if (!isCancelled) {
            navigateTo('/auth/verified?status=expired');
          }
          return;
        }

        const otpType = normalizeOtpType(typeParam);

        // 1. Token Hash OTP Flow (?token_hash=...&type=signup|email|recovery...)
        if (tokenHash) {
          await authService.verifyEmailOtp(tokenHash, otpType);
          await refreshCurrentUser();

          if (!isCancelled) {
            if (otpType === 'recovery') {
              navigateTo('/auth/callback?type=recovery');
            } else {
              navigateTo(nextPath);
            }
          }
          return;
        }

        // 2. PKCE Authorization Code Flow (?code=...)
        if (code) {
          try {
            await authService.exchangeAuthCode(code);
          } catch (exchangeErr) {
            const { data: existingSession } = await client.auth.getSession();
            if (!existingSession.session?.user) {
              throw exchangeErr;
            }
          }
          await refreshCurrentUser();
          if (!isCancelled) {
            if (otpType === 'recovery') {
              navigateTo('/auth/callback?type=recovery');
            } else {
              navigateTo(nextPath);
            }
          }
          return;
        }

        // 3. Implicit Flow Hash Fragment (#access_token=...&refresh_token=...)
        if (accessToken && refreshToken) {
          const { error: sessionError } = await client.auth.setSession({
            access_token: accessToken,
            refresh_token: refreshToken
          });
          if (sessionError) throw sessionError;
          await refreshCurrentUser();

          if (!isCancelled) {
            if (otpType === 'recovery') {
              navigateTo('/auth/callback?type=recovery');
            } else {
              navigateTo(nextPath);
            }
          }
          return;
        }

        // 4. Fallback: check whether Supabase auto-detection already established an active session
        const { data: sessionData } = await client.auth.getSession();
        if (sessionData.session?.user) {
          await refreshCurrentUser();
          if (!isCancelled) {
            navigateTo(nextPath);
          }
          return;
        }

        // No valid verification parameters or active session -> redirect gracefully
        if (!isCancelled) {
          navigateTo('/auth/verified?status=expired');
        }
      } catch (err) {
        console.error('[TYGA ESTATES AuthConfirm] Verification failed:', err);
        try {
          const { data } = await client.auth.getSession();
          if (data.session?.user) {
            await refreshCurrentUser();
            if (!isCancelled) {
              navigateTo('/auth/verified');
            }
            return;
          }
        } catch {
          // Ignore session recovery failure
        }

        if (!isCancelled) {
          navigateTo('/auth/verified?status=expired');
        }
      }
    };

    void handleConfirm();

    return () => {
      isCancelled = true;
    };
  }, [navigateTo, refreshCurrentUser]);

  return (
    <div className="min-h-[82vh] flex items-center justify-center px-4 py-16 bg-white dark:bg-[#0B0B0C] transition-colors">
      <div className="max-w-lg w-full rounded-3xl bg-white dark:bg-[#111215] border border-stone-200 dark:border-[#D4AF37]/30 p-8 sm:p-10 shadow-2xl text-center">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#0B0B0C] text-[#D4AF37] border border-[#D4AF37]/40 text-xs font-semibold uppercase tracking-widest mb-6">
          <ShieldCheck className="w-4 h-4" />
          <span>TYGA ESTATES • Verification</span>
        </div>

        <div className="w-16 h-16 rounded-2xl bg-[#0B0B0C] border border-[#D4AF37]/40 text-[#D4AF37] flex items-center justify-center mx-auto mb-5 shadow-lg">
          <Loader2 className="w-8 h-8 animate-spin" />
        </div>

        <h1 className="text-2xl sm:text-3xl font-serif font-bold text-[#0B0B0C] dark:text-white tracking-wide">
          Confirming Your Account
        </h1>
        <p className="text-sm text-stone-600 dark:text-stone-300 mt-3 max-w-sm mx-auto leading-relaxed">
          Please wait a moment while TYGA ESTATES verifies your email and signs you in automatically.
        </p>
      </div>
    </div>
  );
};

export default AuthConfirmView;
