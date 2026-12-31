import { ArrowRight, KeyRound, Lock, Mail, User, X } from 'lucide-react';
import React, { useState } from 'react';
import { useApp } from '../context/AppContext';

type AuthMode = 'login' | 'signup' | 'forgot';

function formatAuthError(err: unknown): string {
  const msg = err instanceof Error ? err.message : String(err);
  if (msg.includes('auth/invalid-credential') || msg.includes('auth/wrong-password')) {
    return 'Incorrect email or password. Please try again.';
  }
  if (msg.includes('auth/email-already-in-use')) {
    return 'An account already exists with this email. Try signing in instead.';
  }
  if (msg.includes('auth/weak-password')) {
    return 'Password should be at least 6 characters long.';
  }
  if (msg.includes('auth/user-not-found')) {
    return 'No account found with this email address.';
  }
  if (msg.includes('auth/operation-not-allowed')) {
    return 'This sign-in method is not enabled yet in Firebase Console (Authentication → Sign-in method). Enable Google (and Email/Password if you use it), then try again.';
  }
  if (msg.includes('auth/account-exists-with-different-credential')) {
    return 'An account already exists with this email using a different sign-in method. Sign in with that method first.';
  }
  if (msg.includes('auth/network-request-failed')) {
    return 'Network error during sign-in. Check your connection and try again.';
  }
  if (msg.includes('auth/too-many-requests')) {
    return 'Too many attempts. Please wait a few minutes and try again.';
  }
  if (msg.includes('auth/invalid-api-key') || msg.includes('auth/api-key-not-valid')) {
    return 'Firebase configuration error (invalid API key). Check the Firebase web config / VITE_FIREBASE_* environment variables.';
  }
  if (msg.includes('auth/popup-closed-by-user')) {
    return 'Sign-in window was closed before finishing.';
  }
  if (msg.includes('auth/popup-blocked')) {
    return 'Your browser blocked the sign-in popup. Allow popups for this site or use Email/Password sign-in.';
  }
  if (msg.includes('auth/unauthorized-domain')) {
    return `Google sign-in is blocked for this domain. Add "${typeof window !== 'undefined' ? window.location.hostname : 'this domain'}" in Firebase Console → Authentication → Settings → Authorized domains, then try again.`;
  }
  return 'Authentication failed. Please check your connection and try again.';
}

export const AuthModal: React.FC = () => {
  const {
    authModalOpen,
    authModalPrompt,
    closeAuthModal,
    signInWithGoogle,
    signInWithEmail,
    signUpWithEmail,
    resetPassword,
  } = useApp();

  const [mode, setMode] = useState<AuthMode>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resetSent, setResetSent] = useState(false);

  if (!authModalOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setResetSent(false);
    setBusy(true);
    try {
      if (mode === 'login') {
        await signInWithEmail(email, password);
        closeAuthModal();
      } else if (mode === 'signup') {
        await signUpWithEmail(name, email, password);
        closeAuthModal();
      } else {
        await resetPassword(email);
        setResetSent(true);
      }
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleGoogle = async () => {
    setError(null);
    setBusy(true);
    try {
      await signInWithGoogle();
      // Popup path: user is signed in. Redirect path: page is navigating
      // to Google, so closing here is harmless either way.
      closeAuthModal();
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="animate-backdrop-in fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div className="modal-3d relative w-full max-w-md rounded-3xl p-6 sm:p-7 animate-scale-pop">
        <button
          onClick={closeAuthModal}
          className="btn-3d-secondary absolute right-4 top-4 rounded-xl p-2"
          aria-label="Close sign-in dialog"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="mb-5 pr-10">
          <div className="icon-3d-green mb-4 inline-flex h-12 w-12 items-center justify-center rounded-2xl">
            <Lock className="h-5 w-5" />
          </div>
          <h2
            id="auth-modal-title"
            className="font-display text-xl font-bold tracking-tight text-[#11241B] dark:text-[#F2EFE7]"
          >
            {mode === 'forgot'
              ? 'Reset your password'
              : mode === 'signup'
                ? 'Create your account'
                : 'Unlock AI-powered learning'}
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-[#4A6156] dark:text-[#A9C2B5]">
            {authModalPrompt ||
              'Sign in to ask questions and explore your documents, sync progress, and earn XP.'}
          </p>
        </div>

        {mode !== 'forgot' && (
          <>
            <button
              type="button"
              disabled={busy}
              onClick={handleGoogle}
              className="btn-3d-secondary flex w-full items-center justify-center gap-2.5 rounded-xl px-4 py-2.5 text-sm font-semibold text-[#11241B] disabled:opacity-60 dark:text-[#F2EFE7]"
            >
              <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                />
              </svg>
              Sign in with Google
            </button>

            <div className="my-4 flex items-center gap-3 text-xs text-[#6B8277] dark:text-[#86A395]">
              <div className="h-px flex-1 bg-[#0F5132]/12 dark:bg-[#78C8A0]/15" />
              <span>or continue with email</span>
              <div className="h-px flex-1 bg-[#0F5132]/12 dark:bg-[#78C8A0]/15" />
            </div>
          </>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5">
          {mode === 'signup' && (
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#395246] dark:text-[#B9CFC3]">
                Display Name
              </label>
              <div className="relative">
                <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B8277]" />
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your name"
                  className="input-3d w-full rounded-xl py-2.5 pl-9 pr-3 text-sm text-[#11241B] outline-none dark:text-[#F2EFE7]"
                />
              </div>
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#395246] dark:text-[#B9CFC3]">
              Email Address
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B8277]" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@university.edu"
                className="input-3d w-full rounded-xl py-2.5 pl-9 pr-3 text-sm text-[#11241B] outline-none dark:text-[#F2EFE7]"
              />
            </div>
          </div>

          {mode !== 'forgot' && (
            <div>
              <div className="mb-1 flex items-center justify-between">
                <label className="text-xs font-semibold text-[#395246] dark:text-[#B9CFC3]">
                  Password
                </label>
                {mode === 'login' && (
                  <button
                    type="button"
                    onClick={() => {
                      setMode('forgot');
                      setError(null);
                    }}
                    className="text-xs font-semibold text-[#0F5132] hover:underline dark:text-[#6EE7B7]"
                  >
                    Forgot password?
                  </button>
                )}
              </div>
              <div className="relative">
                <KeyRound className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B8277]" />
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="input-3d w-full rounded-xl py-2.5 pl-9 pr-3 text-sm text-[#11241B] outline-none dark:text-[#F2EFE7]"
                />
              </div>
            </div>
          )}

          {error && (
            <div className="rounded-xl border border-[#E34234]/30 bg-[#FDECEA] px-3 py-2 text-xs leading-relaxed text-[#A6271C] dark:border-[#E34234]/40 dark:bg-[#E34234]/15 dark:text-[#FFA39B]">
              {error}
            </div>
          )}

          {resetSent && (
            <div className="rounded-xl border border-[#0F5132]/25 bg-[#E6F2EC] px-3 py-2 text-xs text-[#0F5132] dark:border-[#2FB073]/35 dark:bg-[#198754]/18 dark:text-[#86EFAC]">
              Password reset link sent to {email}. Check your inbox.
            </div>
          )}

          <button
            type="submit"
            disabled={busy}
            className="btn-3d-primary flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold disabled:opacity-60"
          >
            {busy
              ? 'Please wait…'
              : mode === 'login'
                ? 'Sign In'
                : mode === 'signup'
                  ? 'Create Account'
                  : 'Send Reset Link'}
            {!busy && <ArrowRight className="h-4 w-4" />}
          </button>
        </form>

        <div className="mt-5 flex items-center justify-center gap-1.5 text-xs text-[#566E63] dark:text-[#93ABA0]">
          {mode === 'login' ? (
            <>
              <span>New to AI StudyMate?</span>
              <button
                type="button"
                onClick={() => {
                  setMode('signup');
                  setError(null);
                }}
                className="font-semibold text-[#E34234] hover:underline dark:text-[#FF8579]"
              >
                Create account
              </button>
            </>
          ) : (
            <>
              <span>Already have an account?</span>
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError(null);
                  setResetSent(false);
                }}
                className="font-semibold text-[#0F5132] hover:underline dark:text-[#6EE7B7]"
              >
                Back to sign in
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
