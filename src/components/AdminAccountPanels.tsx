import { useState, type FormEvent } from 'react';
import type { User } from 'firebase/auth';
import {
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  LogOut,
  Mail,
  RefreshCw,
} from 'lucide-react';
import {
  BOOTSTRAPPED_ADMIN_EMAIL,
  changeAdminEmail,
  changeAdminPassword,
  registerEmailPasswordAccount,
  resendVerificationEmail,
  sendPasswordReset,
  signInWithEmailPassword,
  userHasPasswordProvider,
  type GoogleSignInResult,
} from '../lib/firebase';
import { ensureAdminUidRegistered } from '../lib/storeService';

interface AdminLoginCardProps {
  user: User | null;
  onGoogleSignIn: () => Promise<GoogleSignInResult>;
  onRefreshAuth: () => Promise<void>;
  onSignOut: () => Promise<void>;
}

type AuthMode = 'signin' | 'setup';

export function AdminLoginCard({
  user,
  onGoogleSignIn,
  onRefreshAuth,
  onSignOut,
}: AdminLoginCardProps) {
  const [mode, setMode] = useState<AuthMode>('signin');
  const [email, setEmail] = useState(BOOTSTRAPPED_ADMIN_EMAIL);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [googleBusy, setGoogleBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);

    if (mode === 'setup' && password !== confirmPassword) {
      setErrorMsg('Passwords do not match.');
      return;
    }

    setBusy(true);
    try {
      const result =
        mode === 'signin'
          ? await signInWithEmailPassword(email, password)
          : await registerEmailPasswordAccount(email, password);

      if (!result.ok) {
        setErrorMsg(result.message || 'Sign-in failed. Please try again.');
      } else {
        setPassword('');
        setConfirmPassword('');
        if (result.message) {
          setInfoMsg(result.message);
        }
      }
    } finally {
      setBusy(false);
    }
  };

  const handleForgotPassword = async () => {
    setErrorMsg(null);
    setInfoMsg(null);
    setBusy(true);
    try {
      const result = await sendPasswordReset(email);
      if (!result.ok) {
        setErrorMsg(result.message || 'Could not send reset link.');
      } else {
        setInfoMsg(result.message || 'Password reset email sent.');
      }
    } finally {
      setBusy(false);
    }
  };

  const handleGoogleClick = async () => {
    if (googleBusy) return;
    setGoogleBusy(true);
    setErrorMsg(null);
    setInfoMsg(null);
    try {
      const result = await onGoogleSignIn();
      if (!result.ok && !result.cancelled && result.message) {
        setErrorMsg(result.message);
      }
    } finally {
      setGoogleBusy(false);
    }
  };

  const handleResendVerification = async () => {
    setBusy(true);
    setErrorMsg(null);
    setInfoMsg(null);
    try {
      const result = await resendVerificationEmail();
      if (!result.ok) {
        setErrorMsg(result.message || 'Could not resend verification email.');
      } else {
        setInfoMsg(result.message || 'Verification email sent.');
      }
    } finally {
      setBusy(false);
    }
  };

  const handleCheckVerified = async () => {
    setBusy(true);
    setErrorMsg(null);
    setInfoMsg(null);
    try {
      await onRefreshAuth();
      setInfoMsg('Checked account verification status.');
    } finally {
      setBusy(false);
    }
  };

  if (user) {
    return (
      <div className="rounded-2xl border border-white/10 bg-[#121317] p-8 text-center">
        <img
          src="/assets/mebaset-logo.png"
          alt="Mebaset Computers logo"
          width={64}
          height={64}
          className="mx-auto h-16 w-16 rounded-full object-contain"
        />
        <h1 className="font-display mt-4 text-3xl font-bold tracking-tight uppercase">
          {user.emailVerified ? 'Admin Access Required' : 'Verify Your Email'}
        </h1>
        <p className="mt-2.5 text-sm leading-relaxed text-[#a8adb8]">
          {user.emailVerified
            ? `Signed in as ${user.email}, which does not have store admin access yet.`
            : `Signed in as ${user.email}. Click the verification link sent to your inbox to unlock the admin console.`}
        </p>

        {infoMsg && (
          <p
            role="status"
            className="mt-4 flex items-center justify-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-xs text-emerald-200"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
            <span>{infoMsg}</span>
          </p>
        )}
        {errorMsg && (
          <p
            role="alert"
            className="mt-4 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-xs text-rose-200"
          >
            {errorMsg}
          </p>
        )}

        <div className="mt-6 flex flex-col gap-2.5">
          {!user.emailVerified && (
            <>
              <button
                type="button"
                disabled={busy}
                onClick={handleCheckVerified}
                className="font-label inline-flex cursor-pointer items-center justify-center gap-2 rounded-full bg-[#3d7bff] px-6 py-2.5 text-xs font-semibold tracking-wider text-white uppercase transition-colors hover:bg-[#2d66e5] disabled:opacity-60"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${busy ? 'animate-spin' : ''}`} />
                <span>I&apos;ve Verified — Refresh</span>
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={handleResendVerification}
                className="font-label inline-flex cursor-pointer items-center justify-center gap-2 rounded-full border border-white/15 px-6 py-2.5 text-xs font-semibold tracking-wider text-[#eef0f3] uppercase transition-colors hover:border-[#7aa4ff] disabled:opacity-60"
              >
                <Mail className="h-3.5 w-3.5 text-[#7aa4ff]" />
                <span>Resend Verification Email</span>
              </button>
            </>
          )}
          <button
            type="button"
            onClick={() => onSignOut()}
            className="font-label cursor-pointer rounded-full border border-white/12 px-6 py-2 text-xs font-semibold tracking-wider text-[#a8adb8] uppercase transition-colors hover:text-white"
          >
            Sign Out &amp; Switch Account
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-white/10 bg-[#121317] p-7 sm:p-8">
      <div className="text-center">
        <img
          src="/assets/mebaset-logo.png"
          alt="Mebaset Computers logo"
          width={64}
          height={64}
          className="mx-auto h-16 w-16 rounded-full object-contain"
        />
        <h1 className="font-display mt-3 text-3xl font-bold tracking-tight uppercase">
          Admin Sign In
        </h1>
        <p className="mt-1.5 text-xs leading-relaxed text-[#8d929b]">
          Sign in with your email &amp; password to manage orders, ETB prices, reviews, and store
          settings.
        </p>
      </div>

      {/* Mode Switcher */}
      <div
        role="tablist"
        aria-label="Admin sign in mode"
        className="mt-6 grid grid-cols-2 rounded-full border border-white/12 bg-[#0b0c0e] p-1"
      >
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'signin'}
          onClick={() => {
            setMode('signin');
            setErrorMsg(null);
            setInfoMsg(null);
          }}
          className={`font-label cursor-pointer rounded-full py-1.5 text-xs font-semibold tracking-wider uppercase transition-colors ${
            mode === 'signin' ? 'bg-[#3d7bff] text-white' : 'text-[#a8adb8] hover:text-white'
          }`}
        >
          Sign In
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'setup'}
          onClick={() => {
            setMode('setup');
            setErrorMsg(null);
            setInfoMsg(null);
          }}
          className={`font-label cursor-pointer rounded-full py-1.5 text-xs font-semibold tracking-wider uppercase transition-colors ${
            mode === 'setup' ? 'bg-[#3d7bff] text-white' : 'text-[#a8adb8] hover:text-white'
          }`}
        >
          First-Time Setup
        </button>
      </div>

      <form onSubmit={handleSubmit} className="mt-5 space-y-4">
        <div>
          <label
            htmlFor="admin-login-email"
            className="font-label mb-1.5 block text-[11px] font-semibold tracking-wider text-[#a8adb8] uppercase"
          >
            Admin Email
          </label>
          <div className="relative">
            <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#8d929b]" />
            <input
              id="admin-login-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full rounded-xl border border-white/15 bg-[#0b0c0e] py-2.5 pr-3.5 pl-10 text-sm text-[#eef0f3] placeholder:text-[#8d929b]/60 focus:border-[#7aa4ff] focus:outline-none"
            />
          </div>
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <label
              htmlFor="admin-login-password"
              className="font-label text-[11px] font-semibold tracking-wider text-[#a8adb8] uppercase"
            >
              {mode === 'setup' ? 'Create Password' : 'Password'}
            </label>
            {mode === 'signin' && (
              <button
                type="button"
                disabled={busy}
                onClick={handleForgotPassword}
                className="cursor-pointer text-[11px] font-medium text-[#7aa4ff] transition-colors hover:text-white"
              >
                Forgot password?
              </button>
            )}
          </div>
          <div className="relative">
            <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#8d929b]" />
            <input
              id="admin-login-password"
              type={showPassword ? 'text' : 'password'}
              required
              minLength={mode === 'setup' ? 8 : 1}
              autoComplete={mode === 'setup' ? 'new-password' : 'current-password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={mode === 'setup' ? 'Minimum 8 characters' : 'Enter password'}
              className="w-full rounded-xl border border-white/15 bg-[#0b0c0e] py-2.5 pr-10 pl-10 text-sm text-[#eef0f3] placeholder:text-[#8d929b]/60 focus:border-[#7aa4ff] focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="absolute top-1/2 right-3 -translate-y-1/2 cursor-pointer text-[#8d929b] hover:text-white"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {mode === 'setup' && (
          <div>
            <label
              htmlFor="admin-confirm-password"
              className="font-label mb-1.5 block text-[11px] font-semibold tracking-wider text-[#a8adb8] uppercase"
            >
              Confirm Password
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#8d929b]" />
              <input
                id="admin-confirm-password"
                type={showPassword ? 'text' : 'password'}
                required
                minLength={8}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Repeat password"
                className="w-full rounded-xl border border-white/15 bg-[#0b0c0e] py-2.5 pr-3.5 pl-10 text-sm text-[#eef0f3] placeholder:text-[#8d929b]/60 focus:border-[#7aa4ff] focus:outline-none"
              />
            </div>
          </div>
        )}

        {infoMsg && (
          <div
            role="status"
            className="flex items-start gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-3.5 py-2.5 text-xs leading-relaxed text-emerald-200"
          >
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
            <span>{infoMsg}</span>
          </div>
        )}

        {errorMsg && (
          <p
            role="alert"
            className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-2.5 text-xs leading-relaxed text-rose-200"
          >
            {errorMsg}
          </p>
        )}

        <button
          type="submit"
          disabled={busy}
          className="font-label inline-flex w-full cursor-pointer items-center justify-center rounded-full bg-[#3d7bff] px-6 py-2.5 text-xs font-semibold tracking-wider text-white uppercase transition-colors hover:bg-[#2d66e5] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {busy
            ? 'Please wait...'
            : mode === 'setup'
              ? 'Create Password Account'
              : 'Sign In'}
        </button>
      </form>

      <div className="my-5 flex items-center gap-3 text-[11px] text-[#8d929b]">
        <div className="h-px flex-1 bg-white/10" aria-hidden="true" />
        <span className="uppercase tracking-wider">or</span>
        <div className="h-px flex-1 bg-white/10" aria-hidden="true" />
      </div>

      <button
        type="button"
        disabled={googleBusy}
        onClick={handleGoogleClick}
        className="font-label inline-flex w-full cursor-pointer items-center justify-center rounded-full border border-white/15 bg-white/[0.03] px-6 py-2.5 text-xs font-semibold tracking-wider text-[#eef0f3] uppercase transition-colors hover:border-[#7aa4ff] hover:text-white disabled:cursor-not-allowed disabled:opacity-60"
      >
        {googleBusy ? 'Opening Google...' : 'Continue with Google'}
      </button>
    </div>
  );
}

interface AdminSecurityTabProps {
  user: User;
  onRefreshAuth: () => Promise<void>;
  onSignOut?: () => Promise<void>;
  signOutLabel?: string;
}

export function AdminSecurityTab({
  user,
  onRefreshAuth,
  onSignOut,
  signOutLabel = 'Sign Out',
}: AdminSecurityTabProps) {
  const hasPassword = userHasPasswordProvider(user);

  // Change password state
  const [pwCurrent, setPwCurrent] = useState('');
  const [pwNew, setPwNew] = useState('');
  const [pwConfirm, setPwConfirm] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [pwBusy, setPwBusy] = useState(false);
  const [pwSuccess, setPwSuccess] = useState<string | null>(null);
  const [pwError, setPwError] = useState<string | null>(null);

  // Change email state
  const [emCurrentPw, setEmCurrentPw] = useState('');
  const [emNew, setEmNew] = useState('');
  const [emBusy, setEmBusy] = useState(false);
  const [emSuccess, setEmSuccess] = useState<string | null>(null);
  const [emError, setEmError] = useState<string | null>(null);

  const handlePasswordSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setPwError(null);
    setPwSuccess(null);

    if (pwNew.length < 8) {
      setPwError('New password must be at least 8 characters long.');
      return;
    }
    if (pwNew !== pwConfirm) {
      setPwError('New passwords do not match.');
      return;
    }

    setPwBusy(true);
    try {
      const result = await changeAdminPassword(pwCurrent, pwNew);
      if (!result.ok) {
        setPwError(result.message || 'Could not update password.');
      } else {
        setPwSuccess(result.message || 'Password updated.');
        setPwCurrent('');
        setPwNew('');
        setPwConfirm('');
        await onRefreshAuth();
      }
    } finally {
      setPwBusy(false);
    }
  };

  const handleEmailSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setEmError(null);
    setEmSuccess(null);

    if (!emNew.trim() || !emNew.includes('@')) {
      setEmError('Please enter a valid new email address.');
      return;
    }

    setEmBusy(true);
    try {
      const result = await changeAdminEmail(emCurrentPw, emNew, async () => {
        if (user.email) {
          await ensureAdminUidRegistered(user.uid, user.email);
        }
      });
      if (!result.ok) {
        setEmError(result.message || 'Could not start email change.');
      } else {
        setEmSuccess(result.message || 'Confirmation link sent.');
        setEmCurrentPw('');
        setEmNew('');
      }
    } finally {
      setEmBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Current Account Summary */}
      <div className="rounded-2xl border border-white/10 bg-[#121317] p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="font-label text-[11px] font-semibold tracking-[0.16em] text-[#7aa4ff] uppercase">
              Active Admin Account
            </p>
            <p className="mt-1 font-mono-tech text-base font-medium text-[#eef0f3]">
              {user.email}
            </p>
            <p className="mt-1 text-xs text-[#8d929b]">
              Sign-in methods:{' '}
              {hasPassword ? 'Email & Password' : 'Google only'}
              {user.providerData.some((p) => p.providerId === 'google.com') && hasPassword
                ? ' + Google'
                : ''}
              {' · '}
              <span className={user.emailVerified ? 'text-emerald-300' : 'text-amber-300'}>
                {user.emailVerified ? 'Email Verified' : 'Unverified'}
              </span>
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <KeyRound className="hidden h-7 w-7 text-[#7aa4ff] sm:block" strokeWidth={1.5} />
            {onSignOut && (
              <button
                type="button"
                onClick={() => onSignOut()}
                className="font-label inline-flex min-h-[40px] cursor-pointer items-center justify-center gap-2 rounded-full border border-rose-500/40 bg-rose-500/10 px-4 py-2 text-xs font-semibold tracking-wider text-rose-200 uppercase transition-colors hover:bg-rose-500/20 hover:text-white"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>{signOutLabel}</span>
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Change / Link Password */}
        <form
          onSubmit={handlePasswordSubmit}
          className="space-y-4 rounded-2xl border border-white/10 bg-[#121317] p-6"
        >
          <div>
            <h2 className="font-display text-2xl font-bold uppercase">
              {hasPassword ? 'Change Password' : 'Set a Password'}
            </h2>
            <p className="mt-1 text-xs text-[#8d929b]">
              {hasPassword
                ? 'Confirm your current password, then choose a strong new password (8+ characters).'
                : 'Add an Email & Password login to this admin account so you can sign in without Google popups.'}
            </p>
          </div>

          {hasPassword && (
            <div>
              <label className="font-label mb-1 block text-[11px] font-semibold tracking-wider text-[#a8adb8] uppercase">
                Current Password
              </label>
              <input
                type={showPw ? 'text' : 'password'}
                required
                autoComplete="current-password"
                value={pwCurrent}
                onChange={(e) => setPwCurrent(e.target.value)}
                className="w-full rounded-xl border border-white/15 bg-[#0b0c0e] px-3.5 py-2 text-sm text-[#eef0f3] focus:border-[#7aa4ff] focus:outline-none"
              />
            </div>
          )}

          <div>
            <label className="font-label mb-1 block text-[11px] font-semibold tracking-wider text-[#a8adb8] uppercase">
              New Password
            </label>
            <input
              type={showPw ? 'text' : 'password'}
              required
              minLength={8}
              autoComplete="new-password"
              value={pwNew}
              onChange={(e) => setPwNew(e.target.value)}
              placeholder="Minimum 8 characters"
              className="w-full rounded-xl border border-white/15 bg-[#0b0c0e] px-3.5 py-2 text-sm text-[#eef0f3] focus:border-[#7aa4ff] focus:outline-none"
            />
          </div>

          <div>
            <label className="font-label mb-1 block text-[11px] font-semibold tracking-wider text-[#a8adb8] uppercase">
              Confirm New Password
            </label>
            <input
              type={showPw ? 'text' : 'password'}
              required
              minLength={8}
              autoComplete="new-password"
              value={pwConfirm}
              onChange={(e) => setPwConfirm(e.target.value)}
              className="w-full rounded-xl border border-white/15 bg-[#0b0c0e] px-3.5 py-2 text-sm text-[#eef0f3] focus:border-[#7aa4ff] focus:outline-none"
            />
          </div>

          <label className="flex cursor-pointer items-center gap-2 text-xs text-[#a8adb8]">
            <input
              type="checkbox"
              checked={showPw}
              onChange={(e) => setShowPw(e.target.checked)}
              className="accent-[#3d7bff]"
            />
            <span>Show passwords</span>
          </label>

          {pwSuccess && (
            <p
              role="status"
              className="flex items-start gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-3.5 py-2.5 text-xs text-emerald-200"
            >
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
              <span>{pwSuccess}</span>
            </p>
          )}
          {pwError && (
            <p
              role="alert"
              className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-200"
            >
              {pwError}
            </p>
          )}

          <button
            type="submit"
            disabled={pwBusy}
            className="font-label inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#3d7bff] px-6 py-2.5 text-xs font-semibold tracking-wider text-white uppercase hover:bg-[#2d66e5] disabled:opacity-60"
          >
            <Lock className="h-3.5 w-3.5" />
            <span>
              {pwBusy
                ? 'Saving...'
                : hasPassword
                  ? 'Update Password'
                  : 'Enable Password Login'}
            </span>
          </button>
        </form>

        {/* Change Admin Email */}
        <form
          onSubmit={handleEmailSubmit}
          className="space-y-4 rounded-2xl border border-white/10 bg-[#121317] p-6"
        >
          <div>
            <h2 className="font-display text-2xl font-bold uppercase">
              Change Admin Email
            </h2>
            <p className="mt-1 text-xs text-[#8d929b]">
              We save your admin ID first so you never lose access, then send a confirmation link to
              your new inbox before switching.
            </p>
          </div>

          <div>
            <label className="font-label mb-1 block text-[11px] font-semibold tracking-wider text-[#a8adb8] uppercase">
              Current Email
            </label>
            <input
              type="text"
              readOnly
              value={user.email ?? ''}
              className="font-mono-tech w-full rounded-xl border border-white/10 bg-[#0b0c0e]/70 px-3.5 py-2 text-sm text-[#8d929b]"
            />
          </div>

          <div>
            <label className="font-label mb-1 block text-[11px] font-semibold tracking-wider text-[#a8adb8] uppercase">
              New Admin Email
            </label>
            <input
              type="email"
              required
              autoComplete="email"
              value={emNew}
              onChange={(e) => setEmNew(e.target.value)}
              placeholder="new-admin@example.com"
              className="w-full rounded-xl border border-white/15 bg-[#0b0c0e] px-3.5 py-2 text-sm text-[#eef0f3] focus:border-[#7aa4ff] focus:outline-none"
            />
          </div>

          {hasPassword && (
            <div>
              <label className="font-label mb-1 block text-[11px] font-semibold tracking-wider text-[#a8adb8] uppercase">
                Current Password (Confirm Identity)
              </label>
              <input
                type="password"
                required
                autoComplete="current-password"
                value={emCurrentPw}
                onChange={(e) => setEmCurrentPw(e.target.value)}
                className="w-full rounded-xl border border-white/15 bg-[#0b0c0e] px-3.5 py-2 text-sm text-[#eef0f3] focus:border-[#7aa4ff] focus:outline-none"
              />
            </div>
          )}

          {emSuccess && (
            <p
              role="status"
              className="flex items-start gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-3.5 py-2.5 text-xs leading-relaxed text-emerald-200"
            >
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
              <span>{emSuccess}</span>
            </p>
          )}
          {emError && (
            <p
              role="alert"
              className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-2.5 text-xs leading-relaxed text-rose-200"
            >
              {emError}
            </p>
          )}

          <button
            type="submit"
            disabled={emBusy}
            className="font-label inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#3d7bff] px-6 py-2.5 text-xs font-semibold tracking-wider text-white uppercase hover:bg-[#2d66e5] disabled:opacity-60"
          >
            <Mail className="h-3.5 w-3.5" />
            <span>{emBusy ? 'Sending Link...' : 'Change Email'}</span>
          </button>
        </form>
      </div>
    </div>
  );
}
