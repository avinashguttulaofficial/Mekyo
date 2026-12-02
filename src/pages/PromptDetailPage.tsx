import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Bookmark,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Lock,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useRouter } from '../context/RouterContext';
import {
  ApiError,
  apiFetch,
  formatDateShort,
  formatDateTime,
  formatUsd,
  openRazorpayCheckout,
  RazorpayOrderPayload,
} from '../lib/api';
import { PromptDetailItem } from '../types/mekyo';
import { DemoMediaPlayer } from '../components/DemoMediaPlayer';

interface PromptDetailPageProps {
  slug: string;
}

export function PromptDetailPage({ slug }: PromptDetailPageProps) {
  const { navigate } = useRouter();
  const { profile, pricing, getToken, refreshSession } = useAuth();

  const [prompt, setPrompt] = useState<PromptDetailItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState<string | null>(null);
  const [checkoutBusy, setCheckoutBusy] = useState<'pro_monthly' | 'one_day_pass' | null>(
    null
  );
  const [checkoutBanner, setCheckoutBanner] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const loadPrompt = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const token = await getToken();
      const res = await apiFetch<{ prompt: PromptDetailItem }>(
        `/api/prompts/${encodeURIComponent(slug)}`,
        { token }
      );
      setPrompt(res.prompt);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to load this prompt right now.'
      );
    } finally {
      setLoading(false);
    }
  }, [slug, getToken]);

  useEffect(() => {
    loadPrompt();
  }, [loadPrompt, profile?.id]);

  const handleFavorite = async () => {
    if (!prompt) return;
    if (!profile) {
      navigate(`/login?redirect=${encodeURIComponent(`/prompt/${prompt.slug}`)}`);
      return;
    }
    try {
      const token = await getToken();
      const res = await apiFetch<{ favorited: boolean }>(
        `/api/favorites/${prompt.id}`,
        { method: 'POST', token }
      );
      setPrompt((prev) => (prev ? { ...prev, isFavorited: res.favorited } : null));
    } catch (err) {
      console.error('Failed to update favorite:', err);
    }
  };

  const handleCopyPrompt = async () => {
    if (!prompt) return;
    setCopyError(null);

    if (!profile) {
      navigate(`/login?redirect=${encodeURIComponent(`/prompt/${prompt.slug}`)}`);
      return;
    }

    try {
      const token = await getToken();
      const res = await apiFetch<{ fullPrompt: string }>(
        `/api/prompts/${prompt.id}/copy`,
        { method: 'POST', token }
      );
      await navigator.clipboard.writeText(res.fullPrompt);
      setCopied(true);
      setPrompt((prev) =>
        prev ? { ...prev, copyCount: prev.copyCount + 1 } : null
      );
      window.setTimeout(() => setCopied(false), 2400);
    } catch (err) {
      setCopyError(
        err instanceof Error ? err.message : 'Unable to copy prompt right now.'
      );
    }
  };

  const handleUnlockCheckout = async (
    productType: 'pro_monthly' | 'one_day_pass'
  ) => {
    if (!prompt) return;
    setCheckoutBanner(null);

    if (!profile) {
      navigate(`/login?redirect=${encodeURIComponent(`/prompt/${prompt.slug}`)}`);
      return;
    }

    setCheckoutBusy(productType);
    try {
      const token = await getToken();
      const order = await apiFetch<RazorpayOrderPayload>(
        '/api/payments/create-order',
        {
          method: 'POST',
          token,
          body: { productType },
        }
      );

      openRazorpayCheckout({
        order,
        userEmail: profile.email,
        userName: profile.displayName || profile.email,
        onSuccess: async (paymentResp) => {
          try {
            const freshToken = await getToken();
            await apiFetch('/api/payments/verify', {
              method: 'POST',
              token: freshToken,
              body: paymentResp,
            });
            await refreshSession();
            await loadPrompt();
            setCheckoutBusy(null);
            setCheckoutBanner({
              type: 'success',
              message:
                productType === 'pro_monthly'
                  ? 'Pro access unlocked. The full prompt is now revealed below.'
                  : `24-hour One-Day Pro Pass activated. The full prompt is now revealed below.`,
            });
          } catch (verifyErr) {
            setCheckoutBusy(null);
            setCheckoutBanner({
              type: 'error',
              message:
                verifyErr instanceof Error
                  ? verifyErr.message
                  : 'Payment signature verification failed.',
            });
          }
        },
        onFailure: (msg) => {
          setCheckoutBusy(null);
          setCheckoutBanner({ type: 'error', message: msg });
        },
        onDismiss: () => setCheckoutBusy(null),
      });
    } catch (err) {
      setCheckoutBusy(null);
      setCheckoutBanner({
        type: 'error',
        message:
          err instanceof ApiError
            ? err.message
            : 'Unable to initiate Razorpay checkout.',
      });
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-[1400px] px-6 py-12 lg:px-10">
        <div className="h-4 w-32 animate-pulse bg-[#18181C]" />
        <div className="mt-8 grid grid-cols-1 gap-12 lg:grid-cols-12">
          <div className="aspect-[16/10] animate-pulse bg-[#141418] lg:col-span-7" />
          <div className="space-y-4 lg:col-span-5">
            <div className="h-4 w-48 animate-pulse bg-[#18181C]" />
            <div className="h-10 w-full animate-pulse bg-[#18181C]" />
            <div className="h-24 w-full animate-pulse bg-[#141418]" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !prompt) {
    return (
      <div className="mx-auto max-w-[1400px] px-6 py-24 text-center lg:px-10">
        <h1 className="font-display text-3xl font-bold text-[#F5F4F0]">
          Prompt unavailable
        </h1>
        <p className="mt-3 text-sm text-[#9A9A9E]">
          {error || 'This prompt could not be found.'}
        </p>
        <button
          type="button"
          onClick={() => navigate('/explore')}
          className="mt-6 rounded-sm bg-[#C8F135] px-5 py-2.5 text-xs font-semibold text-[#0A0A0B] cursor-pointer"
        >
          Return to Marketplace
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1400px] px-6 py-10 lg:px-10 lg:py-14">
      {/* Breadcrumb back link */}
      <div className="mb-8 flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => navigate('/explore')}
          className="inline-flex items-center gap-2 text-xs font-medium text-[#9A9A9E] transition-colors hover:text-[#F5F4F0] cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to marketplace</span>
        </button>

        <button
          type="button"
          onClick={handleFavorite}
          className={`inline-flex items-center gap-2 border px-3.5 py-2 text-xs font-medium transition-colors cursor-pointer ${prompt.isFavorited
              ? 'border-[#C8F135]/50 text-[#C8F135]'
              : 'border-white/[0.12] text-[#9A9A9E] hover:border-white/30 hover:text-[#F5F4F0]'
            }`}
        >
          <Bookmark
            className={`h-3.5 w-3.5 ${prompt.isFavorited ? 'fill-current' : ''}`}
          />
          <span>{prompt.isFavorited ? 'Saved' : 'Save prompt'}</span>
        </button>
      </div>

      {/* Main 2-column PDP layout */}
      <div className="grid grid-cols-1 items-start gap-12 lg:grid-cols-12">
        {/* LEFT: Primary Media Demonstration & Example Gallery */}
        <div className="lg:col-span-7">
          <DemoMediaPlayer
            title={prompt.title}
            coverImageUrl={prompt.coverImageUrl}
            media={prompt.media}
          />

          {/* Product Details Specification Grid below media */}
          <div className="mt-10 border-t border-white/[0.08] pt-8">
            <h2 className="font-display text-lg font-semibold text-[#F5F4F0]">
              What you receive
            </h2>
            <div className="mt-4 grid grid-cols-1 gap-6 sm:grid-cols-2">
              <div className="space-y-1.5">
                <p className="text-xs font-semibold text-[#F5F4F0]">
                  Complete prompt architecture
                </p>
                <p className="text-sm leading-relaxed text-[#9A9A9E]">
                  Unredacted camera, lighting, atmosphere, and negative-control instructions
                  formatted for one-click copying.
                </p>
              </div>
              <div className="space-y-1.5">
                <p className="text-xs font-semibold text-[#F5F4F0]">
                  Verified model compatibility
                </p>
                <p className="text-sm leading-relaxed text-[#9A9A9E]">
                  Tested directly on {prompt.supportedModel} with real unedited output
                  demonstrations shown above.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT: Contiguous Sticky Product & Prompt Vault Column */}
        <div className="space-y-6 lg:sticky lg:top-24 lg:col-span-5">
          {/* Unboxed Metadata Line */}
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#9A9A9E]">
            <span>{prompt.categoryName}</span>
            <span aria-hidden="true">·</span>
            <span>{prompt.supportedModel}</span>
            <span aria-hidden="true">·</span>
            <span>{prompt.difficultyLevel}</span>
            <span aria-hidden="true">·</span>
            <span
              className={
                prompt.accessType === 'pro'
                  ? 'font-semibold text-[#C8F135]'
                  : 'font-semibold text-[#F5F4F0]'
              }
            >
              {prompt.accessType === 'pro' ? pricing.labels.pro : pricing.labels.free}
            </span>
          </div>

          <h1
            className="font-display text-3xl font-bold tracking-[-0.025em] text-[#F5F4F0] sm:text-4xl"
            style={{ textWrap: 'balance' }}
          >
            {prompt.title}
          </h1>

          <p className="text-sm leading-relaxed text-[#9A9A9E]">{prompt.description}</p>

          {/* Compact Structured Specifications */}
          <dl className="grid grid-cols-2 gap-4 border-y border-white/[0.08] py-5 text-xs">
            <div>
              <dt className="text-[#67676E]">Supported AI model</dt>
              <dd className="mt-1 font-medium text-[#F5F4F0]">{prompt.supportedModel}</dd>
            </div>
            <div>
              <dt className="text-[#67676E]">Difficulty level</dt>
              <dd className="mt-1 font-medium text-[#F5F4F0]">{prompt.difficultyLevel}</dd>
            </div>
            <div className="col-span-2">
              <dt className="text-[#67676E]">Estimated use case</dt>
              <dd className="mt-1 font-medium text-[#F5F4F0]">
                {prompt.useCase || 'Editorial & commercial production'}
              </dd>
            </div>
            <div>
              <dt className="text-[#67676E]">Last updated</dt>
              <dd className="mt-1 font-mono tabular-nums text-[#F5F4F0]">
                {formatDateShort(prompt.updatedAt)}
              </dd>
            </div>
            <div>
              <dt className="text-[#67676E]">Access tier</dt>
              <dd className="mt-1 font-medium text-[#F5F4F0]">
                {prompt.accessType === 'pro'
                  ? `${pricing.labels.pro} (${formatUsd(pricing.proMonthlyUsd)}/mo or ${formatUsd(pricing.oneDayPassUsd)} / ${pricing.oneDayPassHours}h)`
                  : `${pricing.labels.free} (${formatUsd(pricing.freeUsd)})`}
              </dd>
            </div>
          </dl>

          {checkoutBanner && (
            <div
              role="status"
              className={`flex items-start gap-2.5 border p-4 text-xs ${checkoutBanner.type === 'success'
                  ? 'border-[#4ADE80]/30 bg-[#4ADE80]/[0.06] text-[#F5F4F0]'
                  : 'border-[#F87171]/35 bg-[#F87171]/[0.06] text-[#F5F4F0]'
                }`}
            >
              {checkoutBanner.type === 'success' ? (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#4ADE80]" />
              ) : (
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#F87171]" />
              )}
              <span>{checkoutBanner.message}</span>
            </div>
          )}

          {/* PROMPT VAULT BLOCK */}
          <div className="border border-white/[0.1] bg-[#121215] p-6">
            <div className="flex items-center justify-between gap-4 border-b border-white/[0.08] pb-4">
              <div className="flex items-center gap-2">
                {prompt.canAccessFullPrompt ? (
                  <CheckCircle2 className="h-4 w-4 text-[#4ADE80]" />
                ) : (
                  <Lock className="h-4 w-4 text-[#C8F135]" />
                )}
                <h2 className="text-xs font-semibold tracking-wider text-[#F5F4F0]">
                  {prompt.canAccessFullPrompt ? 'Full prompt unlocked' : 'Prompt preview'}
                </h2>
              </div>
              {prompt.accessExpiresAt && prompt.accessState === 'unlocked_pass' && (
                <span className="font-mono text-[11px] tabular-nums text-[#9A9A9E]">
                  Ends {formatDateTime(prompt.accessExpiresAt)}
                </span>
              )}
            </div>

            {prompt.canAccessFullPrompt ? (
              <div className="mt-4 space-y-5">
                <div className="relative overflow-hidden border border-white/[0.06] bg-[#0A0A0B] p-4">
                  <p className="font-mono text-xs leading-relaxed text-[#9A9A9E]">
                    {prompt.previewText}
                  </p>

                </div>

                {copyError && (
                  <p className="text-xs text-[#F87171]">{copyError}</p>
                )}

                <button
                  type="button"
                  onClick={handleCopyPrompt}
                  className="flex w-full items-center justify-center gap-2 rounded-sm bg-[#C8F135] px-5 py-3.5 text-sm font-semibold text-[#0A0A0B] transition-colors hover:bg-[#D8FA57] cursor-pointer"
                >
                  {copied ? (
                    <>
                      <Check className="h-4 w-4" />
                      <span>Copied to clipboard</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-4 w-4" />
                      <span>
                        {prompt.accessType === 'free'
                          ? 'Copy Free Prompt'
                          : 'Copy Full Prompt'}
                      </span>
                    </>
                  )}
                </button>
              </div>
            ) : (
              <div className="mt-4 space-y-5">
                {/* Limited Public Preview (complete premium prompt is never transmitted) */}
                <div className="relative overflow-hidden border border-white/[0.06] bg-[#0A0A0B] p-4">
                  <p className="font-mono text-xs leading-relaxed text-[#9A9A9E]">
                    {prompt.previewText}
                  </p>
                  <div className="mt-3 select-none font-mono text-xs leading-relaxed text-[#67676E]/35 blur-[4px]">
                    LIGHTING ARCHITECTURE: Secondary bounce fill, color science LUT calibration,
                    aspect framing parameters, negative stability instructions...
                  </div>
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#0A0A0B] via-[#0A0A0B]/80 to-transparent" />
                </div>

                {/* Access State Specific CTAs */}
                {prompt.accessState === 'login_required_free' ? (
                  <div className="space-y-3">
                    <p className="text-xs leading-relaxed text-[#9A9A9E]">
                      This prompt is included in the Free Plan ($0). Sign in to reveal and copy
                      the complete prompt.
                    </p>
                    <button
                      type="button"
                      onClick={() =>
                        navigate(
                          `/login?redirect=${encodeURIComponent(`/prompt/${prompt.slug}`)}`
                        )
                      }
                      className="flex w-full items-center justify-center gap-2 rounded-sm bg-[#C8F135] px-5 py-3.5 text-sm font-semibold text-[#0A0A0B] hover:bg-[#D8FA57] transition-colors cursor-pointer"
                    >
                      <Copy className="h-4 w-4" />
                      <span>Copy Free Prompt</span>
                    </button>
                  </div>
                ) : prompt.accessState === 'expired_pass' ? (
                  <div className="space-y-3">
                    <div className="flex items-start gap-2.5 border border-[#FBBF24]/30 bg-[#FBBF24]/[0.06] p-3.5 text-xs text-[#F5F4F0]">
                      <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[#FBBF24]" />
                      <div>
                        <p className="font-semibold">Your access has expired</p>
                        <p className="mt-0.5 text-[#9A9A9E]">
                          Your 24-hour One-Day Pass ended on{' '}
                          {prompt.expiredPassAt
                            ? formatDateTime(prompt.expiredPassAt)
                            : 'a previous session'}
                          . Renew access to unlock this prompt again.
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={checkoutBusy !== null}
                      onClick={() => handleUnlockCheckout('one_day_pass')}
                      className="w-full rounded-sm bg-[#C8F135] px-5 py-3.5 text-sm font-semibold text-[#0A0A0B] hover:bg-[#D8FA57] disabled:opacity-60 cursor-pointer"
                    >
                      {checkoutBusy === 'one_day_pass'
                        ? 'Opening Checkout...'
                        : `Unlock Again — ${formatUsd(pricing.oneDayPassUsd)} / ${pricing.oneDayPassHours} hours`}
                    </button>
                    <button
                      type="button"
                      disabled={checkoutBusy !== null}
                      onClick={() => handleUnlockCheckout('pro_monthly')}
                      className="w-full rounded-sm border border-white/[0.16] px-5 py-3 text-sm font-semibold text-[#F5F4F0] hover:border-white/35 disabled:opacity-60 cursor-pointer"
                    >
                      {checkoutBusy === 'pro_monthly'
                        ? 'Opening Checkout...'
                        : `Unlock with Pro — ${formatUsd(pricing.proMonthlyUsd)}/month`}
                    </button>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <p className="text-xs leading-relaxed text-[#9A9A9E]">
                      Unlock the complete prompt behind this output with Pro membership or a
                      one-time 24-hour pass.
                    </p>
                    <button
                      type="button"
                      disabled={checkoutBusy !== null}
                      onClick={() => handleUnlockCheckout('pro_monthly')}
                      className="w-full rounded-sm bg-[#C8F135] px-5 py-3.5 text-sm font-semibold text-[#0A0A0B] hover:bg-[#D8FA57] disabled:opacity-60 transition-colors cursor-pointer"
                    >
                      {checkoutBusy === 'pro_monthly'
                        ? 'Opening Razorpay Checkout...'
                        : `Unlock with Pro — ${formatUsd(pricing.proMonthlyUsd)}/month`}
                    </button>
                    <button
                      type="button"
                      disabled={checkoutBusy !== null}
                      onClick={() => handleUnlockCheckout('one_day_pass')}
                      className="w-full rounded-sm bg-[#F5F4F0] px-5 py-3 text-sm font-semibold text-[#0A0A0B] hover:bg-white disabled:opacity-60 transition-colors cursor-pointer"
                    >
                      {checkoutBusy === 'one_day_pass'
                        ? 'Opening Razorpay Checkout...'
                        : `Get 24-Hour Access — ${formatUsd(pricing.oneDayPassUsd)}`}
                    </button>
                  </div>
                )}
              </div>
            )}

            <div className="mt-5 flex items-center gap-2 border-t border-white/[0.08] pt-4 text-[11px] text-[#9A9A9E]">
              <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#9A9A9E]" />
              <span>
                One-Day Pass has no automatic renewal. Pro can be cancelled anytime in your
                dashboard.
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
