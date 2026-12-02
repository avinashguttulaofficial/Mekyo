import { useEffect, useState } from 'react';
import { AlertCircle, ArrowRight, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useRouter } from '../context/RouterContext';

interface AuthPageProps {
  mode: 'login' | 'signup' | 'forgot';
}

export function AuthPage({ mode }: AuthPageProps) {
  const { profile, authBusy, signInWithGoogle } = useAuth();
  const { searchParams, navigate } = useRouter();
  const [error, setError] = useState<string | null>(null);

  const rawRedirect = searchParams.get('redirect') || '/dashboard';
  // Prevent open redirect — allow only internal relative routes
  const safeRedirect =
    rawRedirect.startsWith('/') && !rawRedirect.startsWith('//')
      ? rawRedirect
      : '/dashboard';

  useEffect(() => {
    if (profile && mode !== 'forgot') {
      navigate(safeRedirect, { replace: true });
    }
  }, [profile, mode, navigate, safeRedirect]);

  const handleGoogleAuth = async () => {
    setError(null);
    try {
      const signedIn = await signInWithGoogle();
      if (signedIn) {
        navigate(safeRedirect, { replace: true });
      }
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'Google sign-in was cancelled or could not complete.';
      setError(message);
    }
  };

  return (
    <div className="mx-auto grid min-h-[calc(100vh-4rem)] max-w-[1400px] grid-cols-1 lg:grid-cols-12">
      {/* Left Visual Showcase Column */}
      <div className="relative hidden overflow-hidden border-r border-white/[0.08] bg-[#121215] lg:col-span-6 lg:block">
        <img
          src="/src/assets/images/hero_nordic_monolith_1795598789085.jpg"
          alt="Mekyo curated visual prompt output"
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover opacity-80"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0A0A0B] via-[#0A0A0B]/40 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 p-12">
          <p className="text-xs font-medium tracking-wide text-[#C8F135]">
            Mekyo Member Vault
          </p>
          <h2 className="mt-3 max-w-md font-display text-3xl font-semibold leading-tight text-[#F5F4F0]">
            Watch what it creates. Unlock how it was made.
          </h2>
          <p className="mt-3 max-w-sm text-sm text-[#9A9A9E]">
            Sign in to save favorite prompts, copy free prompts, and unlock instant Pro or
            24-hour access across all devices.
          </p>
        </div>
      </div>

      {/* Right Auth Column */}
      <div className="flex flex-col justify-center px-6 py-16 lg:col-span-6 lg:px-16">
        <div className="mx-auto w-full max-w-md">
          {mode === 'forgot' ? (
            <div className="space-y-6">
              <div>
                <h1 className="font-display text-3xl font-bold tracking-[-0.02em] text-[#F5F4F0]">
                  Account recovery
                </h1>
                <p className="mt-3 text-sm leading-relaxed text-[#9A9A9E]">
                  Mekyo authenticates accounts securely through Google Sign-In so you never
                  need to manage or reset a separate Mekyo password.
                </p>
              </div>

              <div className="border border-white/[0.08] bg-[#121215] p-5 text-sm leading-relaxed text-[#9A9A9E]">
                If you lost access to your Google account, use{' '}
                <a
                  href="https://accounts.google.com/signin/recovery"
                  target="_blank"
                  rel="noreferrer"
                  className="text-[#C8F135] underline underline-offset-4"
                >
                  Google Account Recovery
                </a>{' '}
                to restore sign-in, then return to Mekyo.
              </div>

              <button
                type="button"
                onClick={() => navigate('/login')}
                className="inline-flex items-center gap-2 text-sm font-medium text-[#F5F4F0] hover:text-[#C8F135] cursor-pointer"
              >
                <span>Back to Sign In</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <div className="space-y-8">
              <div>
                <h1 className="font-display text-3xl font-bold tracking-[-0.025em] text-[#F5F4F0]">
                  {mode === 'signup' ? 'Create your Mekyo account' : 'Sign in to Mekyo'}
                </h1>
                <p className="mt-2.5 text-sm leading-relaxed text-[#9A9A9E]">
                  {mode === 'signup'
                    ? 'Start with the Free Plan ($0). Save favorites, copy free prompts, or upgrade anytime.'
                    : 'Access your unlocked prompts, saved library, and active Pro or 24-hour pass.'}
                </p>
              </div>

              {error && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 border border-[#F87171]/35 bg-[#F87171]/[0.06] p-4 text-xs text-[#F5F4F0]"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#F87171]" />
                  <span>{error}</span>
                </div>
              )}

              <div className="space-y-4">
                <button
                  type="button"
                  disabled={authBusy}
                  onClick={handleGoogleAuth}
                  className="flex w-full items-center justify-center gap-3 rounded-sm bg-[#C8F135] px-5 py-3.5 text-sm font-semibold text-[#0A0A0B] transition-colors hover:bg-[#D8FA57] disabled:opacity-60 cursor-pointer"
                >
                  <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      fill="currentColor"
                      d="M21.35 11.1h-9.18v2.92h5.27c-.23 1.48-1.72 4.35-5.27 4.35-3.17 0-5.76-2.63-5.76-5.87s2.59-5.87 5.76-5.87c1.81 0 3.02.77 3.71 1.43l2.53-2.44C16.79 4.11 14.68 3.2 12.17 3.2 7.21 3.2 3.2 7.21 3.2 12.5s4.01 9.3 8.97 9.3c5.18 0 8.61-3.64 8.61-8.77 0-.59-.06-1.04-.15-1.93z"
                    />
                  </svg>
                  <span>
                    {authBusy
                      ? 'Authenticating...'
                      : mode === 'signup'
                      ? 'Continue with Google'
                      : 'Sign in with Google'}
                  </span>
                </button>

                <div className="flex items-center gap-2 text-xs text-[#67676E]">
                  <ShieldCheck className="h-4 w-4 shrink-0 text-[#9A9A9E]" />
                  <span>
                    Secured via Firebase Authentication. Session tokens remain in memory.
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 border-t border-white/[0.08] pt-6 text-xs text-[#9A9A9E]">
                {mode === 'login' ? (
                  <button
                    type="button"
                    onClick={() =>
                      navigate(`/signup?redirect=${encodeURIComponent(safeRedirect)}`)
                    }
                    className="hover:text-[#F5F4F0] transition-colors cursor-pointer"
                  >
                    New to Mekyo? Create a free account
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() =>
                      navigate(`/login?redirect=${encodeURIComponent(safeRedirect)}`)
                    }
                    className="hover:text-[#F5F4F0] transition-colors cursor-pointer"
                  >
                    Already have an account? Sign in
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => navigate('/forgot-password')}
                  className="hover:text-[#F5F4F0] transition-colors cursor-pointer"
                >
                  Trouble signing in?
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
