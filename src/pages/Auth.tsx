import { useState, type FormEvent } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Mail,
  Moon,
  ShieldCheck,
  Smartphone,
  Sun,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { BrandMark } from '@/components/ui/BrandMark';
import { useAuth } from '@/contexts/AuthContext';
import { useTheme } from '@/contexts/ThemeContext';
import { supabase, isSupabaseConfigured } from '@/lib/supabase';
import { cn } from '@/lib/utils';

type AuthChannel = 'email' | 'phone';
type EmailMode = 'signin' | 'signup' | 'magic';

interface AuthPageProps {
  isModal?: boolean;
  onClose?: () => void;
}

export function AuthPage({ isModal = false, onClose }: AuthPageProps) {
  const { continueAsGuest } = useAuth();
  const { theme, toggleTheme } = useTheme();

  const [channel, setChannel] = useState<AuthChannel>('email');
  const [emailMode, setEmailMode] = useState<EmailMode>('signin');

  // Email state
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  // Phone OTP state
  const [phone, setPhone] = useState('+91');
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'error' | 'success'; text: string } | null>(null);

  const handleEmailSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!isSupabaseConfigured || !supabase) {
      setFeedback({
        type: 'error',
        text: 'Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to your .env file to enable cloud accounts.',
      });
      return;
    }

    setFeedback(null);
    setSubmitting(true);
    try {
      if (emailMode === 'magic') {
        const { error } = await supabase.auth.signInWithOtp({
          email: email.trim(),
          options: { emailRedirectTo: window.location.origin },
        });
        if (error) throw error;
        setFeedback({
          type: 'success',
          text: `Magic link sent to ${email.trim()}. Open the email to finish signing in.`,
        });
        toast.success('Magic link sent');
      } else if (emailMode === 'signup') {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            emailRedirectTo: window.location.origin,
            data: fullName.trim() ? { full_name: fullName.trim() } : undefined,
          },
        });
        if (error) throw error;
        if (!data.session) {
          setFeedback({
            type: 'success',
            text: 'Confirmation email sent. Verify your inbox to activate cloud sync.',
          });
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (error) throw error;
      }
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Authentication failed. Please try again.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleSendPhoneOtp = async (e: FormEvent) => {
    e.preventDefault();
    if (!isSupabaseConfigured || !supabase) {
      setFeedback({
        type: 'error',
        text: 'Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to your .env file to enable SMS OTP sign-in.',
      });
      return;
    }

    const sanitized = phone.replace(/\s+/g, '');
    if (!/^\+\d{8,15}$/.test(sanitized)) {
      setFeedback({
        type: 'error',
        text: 'Include country code in E.164 format, e.g. +919876543210.',
      });
      return;
    }

    setFeedback(null);
    setSubmitting(true);
    try {
      const { error } = await supabase.auth.signInWithOtp({ phone: sanitized });
      if (error) throw error;
      setOtpSent(true);
      setFeedback({
        type: 'success',
        text: `6-digit verification code sent to ${sanitized}.`,
      });
      toast.success('OTP sent via SMS');
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Could not send OTP. Check Supabase SMS provider settings.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyPhoneOtp = async (e: FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    setFeedback(null);
    setSubmitting(true);
    try {
      const { error } = await supabase.auth.verifyOtp({
        phone: phone.replace(/\s+/g, ''),
        token: otpCode.trim(),
        type: 'sms',
      });
      if (error) throw error;
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Invalid verification code.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const cardContent = (
    <div className="w-full max-w-[410px] rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6 sm:p-7">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-[var(--text-primary)]">
            <BrandMark />
            <span className="text-[15px] font-semibold tracking-tight">Ledgr</span>
          </div>
          <h1 className="mt-4 text-[19px] font-semibold tracking-tight text-[var(--text-primary)]">
            {isModal ? 'Sync your ledger across devices' : 'Personal finance, quietly clear.'}
          </h1>
          <p className="mt-1 text-[13px] text-[var(--text-muted)]">
            {isModal
              ? 'Sign in to migrate your local entries into your private cloud account.'
              : 'Sign in with email or mobile OTP, or start immediately in Guest Mode.'}
          </p>
        </div>

        {isModal && onClose && (
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1 text-[var(--text-muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text-primary)]"
            aria-label="Close sign in dialog"
          >
            <X className="h-4 w-4" strokeWidth={1.75} />
          </button>
        )}
      </div>

      {/* Supabase not configured banner */}
      {!isSupabaseConfigured && (
        <div className="mt-4 flex items-start gap-2.5 rounded-lg border border-amber-200 bg-amber-50/70 p-3 text-[12px] text-amber-800 dark:border-amber-900/70 dark:bg-amber-950/30 dark:text-amber-200">
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
          <span>
            Cloud sync is awaiting environment keys (<code className="font-mono text-[11px]">VITE_SUPABASE_URL</code>). Continue as Guest to use the complete app locally.
          </span>
        </div>
      )}

      {/* Segmented Login Method Toggle (Email vs Mobile OTP) */}
      <div className="mt-5 grid grid-cols-2 rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)] p-1">
        <button
          type="button"
          onClick={() => {
            setChannel('email');
            setFeedback(null);
          }}
          className={cn(
            'flex items-center justify-center gap-1.5 rounded-md py-1.5 text-[12.5px] font-medium transition-colors duration-150',
            channel === 'email'
              ? 'bg-[var(--surface)] text-[var(--text-primary)] shadow-2xs'
              : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
          )}
        >
          <Mail className="h-3.5 w-3.5" strokeWidth={1.75} />
          Email
        </button>
        <button
          type="button"
          onClick={() => {
            setChannel('phone');
            setFeedback(null);
          }}
          className={cn(
            'flex items-center justify-center gap-1.5 rounded-md py-1.5 text-[12.5px] font-medium transition-colors duration-150',
            channel === 'phone'
              ? 'bg-[var(--surface)] text-[var(--text-primary)] shadow-2xs'
              : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
          )}
        >
          <Smartphone className="h-3.5 w-3.5" strokeWidth={1.75} />
          Mobile OTP
        </button>
      </div>

      {/* Email Form */}
      {channel === 'email' && (
        <form onSubmit={handleEmailSubmit} className="mt-4 space-y-3">
          {emailMode === 'signup' && (
            <div>
              <label htmlFor="auth-name" className="mb-1 block text-[12px] font-medium text-[var(--text-secondary)]">
                Name
              </label>
              <input
                id="auth-name"
                type="text"
                autoComplete="name"
                placeholder="Aarav Mehta"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="h-9.5 w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 text-[13px] text-[var(--text-primary)] outline-none focus:border-[var(--border-strong)]"
              />
            </div>
          )}

          <div>
            <label htmlFor="auth-email" className="mb-1 block text-[12px] font-medium text-[var(--text-secondary)]">
              Email address
            </label>
            <input
              id="auth-email"
              type="email"
              autoComplete="email"
              required
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="h-9.5 w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 text-[13px] text-[var(--text-primary)] outline-none focus:border-[var(--border-strong)]"
            />
          </div>

          {emailMode !== 'magic' && (
            <div>
              <label htmlFor="auth-password" className="mb-1 block text-[12px] font-medium text-[var(--text-secondary)]">
                Password
              </label>
              <input
                id="auth-password"
                type="password"
                autoComplete={emailMode === 'signup' ? 'new-password' : 'current-password'}
                required
                minLength={6}
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="h-9.5 w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 text-[13px] text-[var(--text-primary)] outline-none focus:border-[var(--border-strong)]"
              />
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="flex h-9.5 w-full items-center justify-center gap-2 rounded-lg bg-[var(--accent)] px-4 text-[13px] font-medium text-[var(--accent-fg)] transition-colors duration-150 hover:bg-[var(--accent-hover)] disabled:opacity-60"
          >
            {submitting
              ? 'Please wait...'
              : emailMode === 'magic'
                ? 'Send magic link'
                : emailMode === 'signup'
                  ? 'Create account'
                  : 'Sign in'}
            {!submitting && <ArrowRight className="h-3.5 w-3.5" strokeWidth={2} />}
          </button>

          <div className="flex items-center justify-between pt-0.5 text-[12px] text-[var(--text-muted)]">
            {emailMode === 'signin' ? (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setEmailMode('signup');
                    setFeedback(null);
                  }}
                  className="hover:text-[var(--text-primary)] hover:underline"
                >
                  Create an account
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEmailMode('magic');
                    setFeedback(null);
                  }}
                  className="hover:text-[var(--text-primary)] hover:underline"
                >
                  Use magic link
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setEmailMode('signin');
                  setFeedback(null);
                }}
                className="hover:text-[var(--text-primary)] hover:underline"
              >
                Back to password sign in
              </button>
            )}
          </div>
        </form>
      )}

      {/* Mobile OTP Form */}
      {channel === 'phone' && (
        <form
          onSubmit={otpSent ? handleVerifyPhoneOtp : handleSendPhoneOtp}
          className="mt-4 space-y-3"
        >
          <div>
            <label htmlFor="auth-phone" className="mb-1 block text-[12px] font-medium text-[var(--text-secondary)]">
              Mobile number (with country code)
            </label>
            <input
              id="auth-phone"
              type="tel"
              autoComplete="tel"
              required
              disabled={otpSent}
              placeholder="+91 98765 43210"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="font-money h-9.5 w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 text-[13.5px] text-[var(--text-primary)] outline-none focus:border-[var(--border-strong)] disabled:opacity-60"
            />
          </div>

          {otpSent && (
            <div>
              <label htmlFor="auth-otp" className="mb-1 block text-[12px] font-medium text-[var(--text-secondary)]">
                6-digit OTP code
              </label>
              <input
                id="auth-otp"
                type="text"
                inputMode="numeric"
                pattern="\d{6}"
                maxLength={6}
                required
                autoFocus
                placeholder="123456"
                value={otpCode}
                onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
                className="font-money h-9.5 w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 text-center text-[16px] tracking-[0.35em] text-[var(--text-primary)] outline-none focus:border-[var(--border-strong)]"
              />
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="flex h-9.5 w-full items-center justify-center gap-2 rounded-lg bg-[var(--accent)] px-4 text-[13px] font-medium text-[var(--accent-fg)] transition-colors duration-150 hover:bg-[var(--accent-hover)] disabled:opacity-60"
          >
            {submitting ? 'Please wait...' : otpSent ? 'Verify & sign in' : 'Send SMS code'}
          </button>

          {otpSent && (
            <button
              type="button"
              onClick={() => {
                setOtpSent(false);
                setOtpCode('');
                setFeedback(null);
              }}
              className="text-[12px] text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:underline"
            >
              Change phone number
            </button>
          )}
        </form>
      )}

      {/* Status feedback */}
      {feedback && (
        <div
          className={cn(
            'mt-3.5 flex items-start gap-2 rounded-lg border p-2.5 text-[12px]',
            feedback.type === 'error'
              ? 'border-rose-200 bg-rose-50/70 text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/30 dark:text-rose-200'
              : 'border-emerald-200 bg-emerald-50/70 text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:text-emerald-200'
          )}
        >
          {feedback.type === 'error' ? (
            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
          ) : (
            <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Guest Mode Entry */}
      {!isModal && (
        <>
          <div className="my-5 flex items-center gap-3">
            <div className="h-px flex-1 bg-[var(--border)]" />
            <span className="text-[11px] uppercase tracking-wider text-[var(--text-muted)]">or</span>
            <div className="h-px flex-1 bg-[var(--border)]" />
          </div>

          <button
            type="button"
            onClick={continueAsGuest}
            className="flex h-9.5 w-full items-center justify-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-4 text-[13px] font-medium text-[var(--text-primary)] transition-colors duration-150 hover:bg-[var(--surface-subtle)]"
          >
            Continue as Guest
          </button>
          <p className="mt-2.5 flex items-center justify-center gap-1.5 text-[11.5px] text-[var(--text-muted)]">
            <ShieldCheck className="h-3.5 w-3.5 text-[#10B981]" strokeWidth={1.75} />
            Local-first. Upgrade to cloud sync anytime.
          </p>
        </>
      )}
    </div>
  );

  if (isModal) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        <div
          className="animate-fade-in fixed inset-0 bg-black/40"
          onClick={onClose}
          aria-hidden="true"
        />
        <div className="animate-modal-in relative z-10 w-full max-w-[410px]">{cardContent}</div>
      </div>
    );
  }

  return (
    <div className="relative flex min-h-screen flex-col bg-[var(--bg)]">
      <div className="flex h-14 items-center justify-end px-4 sm:px-6">
        <button
          type="button"
          onClick={toggleTheme}
          className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[var(--text-secondary)] transition-colors duration-150 hover:bg-[var(--surface-subtle)] hover:text-[var(--text-primary)]"
          aria-label="Toggle color theme"
        >
          {theme === 'light' ? (
            <Moon className="h-4 w-4" strokeWidth={1.75} />
          ) : (
            <Sun className="h-4 w-4" strokeWidth={1.75} />
          )}
        </button>
      </div>

      <main className="flex flex-1 flex-col items-center justify-center px-4 pb-14">
        {cardContent}
        <p className="mt-6 text-[11.5px] text-[var(--text-muted)]">
          Multi-device ledger powered by Supabase PostgreSQL &amp; Row Level Security.
        </p>
      </main>
    </div>
  );
}
