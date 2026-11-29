import React, { useEffect, useState } from 'react';
import { useApp } from '../context/AppContext';
import { getRequiredSupabaseClient, isSupabaseConfigured } from '../lib/supabase';
import { authService } from '../services/authService';
import { PasswordInput } from '../components/PasswordInput';
import {
  CheckCircle2,
  AlertCircle,
  Loader2,
  ArrowRight,
  Building2,
  KeyRound
} from 'lucide-react';

type CallbackStatus = 'loading' | 'recovery';

export const AuthCallbackView: React.FC = () => {
  const {
    navigateTo,
    refreshCurrentUser,
    updatePassword,
    showToast
  } = useApp();

  const [status, setStatus] = useState<CallbackStatus>('loading');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [isUpdatingPassword, setIsUpdatingPassword] = useState(false);
  const [passwordFormError, setPasswordFormError] = useState<string | null>(null);

  useEffect(() => {
    let isCancelled = false;

    const processAuthCallback = async () => {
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
        const errorDescription =
          searchParams.get('error_description') ||
          hashParams.get('error_description') ||
          searchParams.get('error_code') ||
          hashParams.get('error_code');

        if (error || errorDescription) {
          window.history.replaceState(null, '', '/auth/callback');
          if (!isCancelled) {
            navigateTo('/auth/verified?status=expired');
          }
          return;
        }

        const type = (searchParams.get('type') || hashParams.get('type') || '').toLowerCase();
        const code = searchParams.get('code');
        const tokenHash = searchParams.get('token_hash') || hashParams.get('token_hash');
        const accessToken = hashParams.get('access_token');
        const refreshToken = hashParams.get('refresh_token');

        if (code || tokenHash || accessToken) {
          window.history.replaceState(null, '', '/auth/callback');
        }

        if (code) {
          try {
            await authService.exchangeAuthCode(code);
            await refreshCurrentUser();
          } catch (exchangeErr) {
            const { data: sessionData } = await client.auth.getSession();
            if (!sessionData.session?.user) {
              throw exchangeErr;
            }
            await refreshCurrentUser();
          }
        } else if (tokenHash) {
          const otpType =
            type === 'recovery'
              ? 'recovery'
              : type === 'magiclink'
              ? 'magiclink'
              : type === 'email_change'
              ? 'email_change'
              : type === 'invite'
              ? 'invite'
              : 'signup';
          await authService.verifyEmailOtp(tokenHash, otpType);
          await refreshCurrentUser();
        } else if (accessToken && refreshToken) {
          const { error: sessionErr } = await client.auth.setSession({
            access_token: accessToken,
            refresh_token: refreshToken
          });
          if (sessionErr) throw sessionErr;
          await refreshCurrentUser();
        } else {
          const { data: currentSessionData } = await client.auth.getSession();
          if (currentSessionData.session?.user) {
            await refreshCurrentUser();
          } else if (type !== 'recovery') {
            if (!isCancelled) {
              navigateTo('/auth/verified?status=expired');
            }
            return;
          }
        }

        if (type === 'recovery' || hashString.includes('type=recovery')) {
          if (!isCancelled) {
            setStatus('recovery');
          }
          return;
        }

        if (!isCancelled) {
          navigateTo('/auth/verified');
        }
      } catch (err) {
        console.error('[TYGA ESTATES AuthCallback] Callback processing failed:', err);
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
          // Ignore fallback error
        }

        if (!isCancelled) {
          navigateTo('/auth/verified?status=expired');
        }
      }
    };

    void processAuthCallback();

    return () => {
      isCancelled = true;
    };
  }, [navigateTo, refreshCurrentUser]);

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isUpdatingPassword) return;
    setPasswordFormError(null);

    if (newPassword.length < 6) {
      setPasswordFormError('Password must be at least 6 characters.');
      return;
    }

    if (newPassword !== confirmNewPassword) {
      setPasswordFormError('Passwords do not match. Please ensure both passwords match.');
      return;
    }

    setIsUpdatingPassword(true);
    try {
      await updatePassword(newPassword);
      showToast('Password updated successfully. You are now signed in.', 'success');
      navigateTo('/auth/verified');
    } catch (err) {
      setPasswordFormError(
        err instanceof Error ? err.message : 'Unable to update password. Please try again.'
      );
    } finally {
      setIsUpdatingPassword(false);
    }
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4 py-16 bg-white dark:bg-[#0B0B0C] transition-colors">
      <div className="max-w-lg w-full bg-white dark:bg-[#111215] rounded-3xl p-8 sm:p-10 border border-stone-200 dark:border-[#D4AF37]/30 shadow-2xl text-center">
        <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-[#D4AF37] mb-6 bg-[#0B0B0C] px-4 py-1.5 rounded-full border border-[#D4AF37]/40">
          <Building2 className="w-4 h-4" />
          <span>TYGA ESTATES • Account Security</span>
        </div>

        {status === 'loading' && (
          <div className="space-y-4 py-6 animate-in fade-in duration-300">
            <div className="w-16 h-16 rounded-2xl bg-[#0B0B0C] border border-[#D4AF37]/40 text-[#D4AF37] flex items-center justify-center mx-auto shadow-lg">
              <Loader2 className="w-8 h-8 animate-spin" />
            </div>
            <h1 className="text-2xl font-serif font-bold text-[#0B0B0C] dark:text-white">
              Verifying Your Account
            </h1>
            <p className="text-sm text-stone-600 dark:text-stone-300 max-w-sm mx-auto leading-relaxed">
              Please wait while TYGA ESTATES securely confirms your credentials and establishes your session.
            </p>
          </div>
        )}

        {status === 'recovery' && (
          <form onSubmit={handleUpdatePassword} className="space-y-4 py-4 text-left animate-in fade-in duration-300">
            <div className="text-center mb-6">
              <div className="w-16 h-16 rounded-2xl bg-[#0B0B0C] border border-[#D4AF37] text-[#D4AF37] flex items-center justify-center mx-auto shadow-lg mb-3">
                <KeyRound className="w-8 h-8" />
              </div>
              <h1 className="text-2xl font-serif font-bold text-[#0B0B0C] dark:text-white">
                Set a New Password
              </h1>
              <p className="text-xs text-stone-500 dark:text-stone-400 mt-1">
                Your reset link was verified. Choose a secure new password for your TYGA ESTATES account.
              </p>
            </div>

            {passwordFormError && (
              <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{passwordFormError}</span>
              </div>
            )}

            <PasswordInput
              id="new-password"
              name="newPassword"
              label="New Password"
              required
              minLength={6}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="••••••••"
              hint="Must be at least 6 characters."
            />

            <PasswordInput
              id="confirm-new-password"
              name="confirmNewPassword"
              label="Confirm New Password"
              required
              minLength={6}
              value={confirmNewPassword}
              onChange={(e) => setConfirmNewPassword(e.target.value)}
              placeholder="••••••••"
              error={
                confirmNewPassword && newPassword !== confirmNewPassword
                  ? 'Passwords do not match'
                  : undefined
              }
            />

            <button
              type="submit"
              disabled={isUpdatingPassword}
              className="w-full mt-4 py-3.5 px-4 bg-[#D4AF37] hover:bg-[#e2c56e] disabled:opacity-60 text-[#0B0B0C] font-bold text-sm rounded-xl transition-colors shadow-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              {isUpdatingPassword ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Saving New Password...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Save Password &amp; Continue</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
