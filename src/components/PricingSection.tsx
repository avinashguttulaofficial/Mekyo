import { useState } from 'react';
import { AlertCircle, Check, CheckCircle2, Clock, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useRouter } from '../context/RouterContext';
import {
  ApiError,
  apiFetch,
  formatUsd,
  openRazorpayCheckout,
  RazorpayOrderPayload,
} from '../lib/api';

interface PricingSectionProps {
  compact?: boolean;
  onUnlocked?: () => void;
}

export function PricingSection({ compact = false, onUnlocked }: PricingSectionProps) {
  const { profile, access, pricing, getToken, refreshSession } = useAuth();
  const { pathname, navigate } = useRouter();

  const [busyPlan, setBusyPlan] = useState<'pro_monthly' | 'one_day_pass' | null>(null);
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    title: string;
    detail: string;
  } | null>(null);

  const startCheckout = async (productType: 'pro_monthly' | 'one_day_pass') => {
    setFeedback(null);

    if (!profile) {
      navigate(
        `/login?redirect=${encodeURIComponent(
          pathname === '/pricing' ? `/pricing?plan=${productType}` : pathname
        )}`
      );
      return;
    }

    setBusyPlan(productType);
    try {
      const token = await getToken();
      const order = await apiFetch<RazorpayOrderPayload>('/api/payments/create-order', {
        method: 'POST',
        token,
        body: { productType },
      });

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
            setBusyPlan(null);
            setFeedback({
              type: 'success',
              title:
                productType === 'pro_monthly'
                  ? 'Pro subscription activated'
                  : 'One-Day Pro Pass activated',
              detail:
                productType === 'pro_monthly'
                  ? 'All premium prompts and Pro collections are now unlocked across your account.'
                  : `Full premium access is live for the next ${pricing.oneDayPassHours} hours with no automatic renewal.`,
            });
            onUnlocked?.();
          } catch (verifyErr) {
            setBusyPlan(null);
            setFeedback({
              type: 'error',
              title: 'Payment verification failed',
              detail:
                verifyErr instanceof Error
                  ? verifyErr.message
                  : 'We could not verify your payment signature on the server.',
            });
          }
        },
        onFailure: (msg) => {
          setBusyPlan(null);
          setFeedback({
            type: 'error',
            title: 'Payment was not completed',
            detail: msg,
          });
        },
        onDismiss: () => {
          setBusyPlan(null);
        },
      });
    } catch (err) {
      setBusyPlan(null);
      const message =
        err instanceof ApiError
          ? err.message
          : 'Could not start payment checkout. Please try again.';
      setFeedback({
        type: 'error',
        title: 'Checkout unavailable',
        detail: message,
      });
    }
  };

  return (
    <div className="space-y-8">
      {feedback && (
        <div
          role="status"
          className={`flex items-start gap-3 border p-5 ${
            feedback.type === 'success'
              ? 'border-[#4ADE80]/30 bg-[#4ADE80]/[0.06] text-[#F5F4F0]'
              : 'border-[#F87171]/35 bg-[#F87171]/[0.06] text-[#F5F4F0]'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#4ADE80]" />
          ) : (
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-[#F87171]" />
          )}
          <div className="space-y-1 text-sm">
            <p className="font-semibold">{feedback.title}</p>
            <p className="text-[#9A9A9E]">{feedback.detail}</p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* FREE PLAN — $0 */}
        <div className="flex flex-col justify-between border border-white/[0.08] bg-[#121215] p-8">
          <div>
            <p className="text-xs font-semibold tracking-wider text-[#9A9A9E]">
              {pricing.labels.free}
            </p>
            <div className="mt-4 flex items-baseline gap-2">
              <span className="font-display text-4xl font-bold tabular-nums text-[#F5F4F0]">
                {formatUsd(pricing.freeUsd)}
              </span>
              <span className="text-sm text-[#9A9A9E]">forever</span>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-[#9A9A9E]">
              Explore the complete public marketplace, watch demos, and test free curated prompts.
            </p>

            <ul className="mt-8 space-y-3 border-t border-white/[0.08] pt-6 text-sm text-[#F5F4F0]/90">
              {[
                'Browse the complete public marketplace',
                'Watch prompt demonstration videos',
                'Inspect high-resolution example outputs',
                'Copy and use all free prompts',
                'Save favorite prompts to your library',
                'View descriptions and supported AI models',
              ].map((feat) => (
                <li key={feat} className="flex items-start gap-2.5">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#9A9A9E]" />
                  <span>{feat}</span>
                </li>
              ))}
            </ul>
          </div>

          <button
            type="button"
            onClick={() => navigate(profile ? '/explore?access=free' : '/signup')}
            className="mt-8 w-full rounded-sm border border-white/[0.16] px-5 py-3 text-sm font-semibold text-[#F5F4F0] transition-colors hover:border-white/35 hover:bg-white/[0.04] cursor-pointer"
          >
            {profile ? 'Browse Free Prompts' : 'Create Free Account'}
          </button>
        </div>

        {/* PRO PLAN — $49 / MONTH */}
        <div className="flex flex-col justify-between border border-[#C8F135]/50 bg-[#141512] p-8">
          <div>
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold tracking-wider text-[#C8F135]">
                {pricing.labels.pro}
              </p>
              <span className="text-xs font-medium text-[#9A9A9E]">
                Full Creative Vault
              </span>
            </div>
            <div className="mt-4 flex items-baseline gap-2">
              <span className="font-display text-4xl font-bold tabular-nums text-[#F5F4F0]">
                {formatUsd(pricing.proMonthlyUsd)}
              </span>
              <span className="text-sm text-[#9A9A9E]">/month</span>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-[#9A9A9E]">
              For art directors, AI filmmakers, and teams shipping production visual work every week.
            </p>

            <ul className="mt-8 space-y-3 border-t border-white/[0.08] pt-6 text-sm text-[#F5F4F0]">
              {[
                'Unlimited access to all premium prompts',
                'Copy complete, unredacted prompt architectures',
                'Access exclusive curated Pro collections',
                'Immediate access to newly published prompts',
                'Full unlocked library in your member dashboard',
                'Cancel anytime directly from account settings',
              ].map((feat) => (
                <li key={feat} className="flex items-start gap-2.5">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#C8F135]" />
                  <span>{feat}</span>
                </li>
              ))}
            </ul>
          </div>

          <button
            type="button"
            disabled={busyPlan !== null || access?.activePlan === 'pro_monthly'}
            onClick={() => startCheckout('pro_monthly')}
            className="mt-8 w-full rounded-sm bg-[#C8F135] px-5 py-3 text-sm font-semibold text-[#0A0A0B] transition-colors hover:bg-[#D8FA57] disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
          >
            {access?.activePlan === 'pro_monthly'
              ? 'Active Pro Plan'
              : busyPlan === 'pro_monthly'
              ? 'Opening Razorpay Checkout...'
              : `Unlock with Pro — ${formatUsd(pricing.proMonthlyUsd)}/month`}
          </button>
        </div>

        {/* ONE-DAY PRO PASS — $9.9 / 24 HOURS */}
        <div className="flex flex-col justify-between border border-white/[0.08] bg-[#121215] p-8">
          <div>
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold tracking-wider text-[#F5F4F0]">
                {pricing.labels.oneDayPass}
              </p>
              <span className="text-xs font-medium text-[#9A9A9E]">
                No subscription
              </span>
            </div>
            <div className="mt-4 flex items-baseline gap-2">
              <span className="font-display text-4xl font-bold tabular-nums text-[#F5F4F0]">
                {formatUsd(pricing.oneDayPassUsd)}
              </span>
              <span className="text-sm text-[#9A9A9E]">
                / {pricing.oneDayPassHours} hours
              </span>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-[#9A9A9E]">
              Need premium prompts for a single sprint or client pitch? Unlock the entire vault for 24 hours.
            </p>

            <ul className="mt-8 space-y-3 border-t border-white/[0.08] pt-6 text-sm text-[#F5F4F0]/90">
              {[
                `Unlock all premium prompts for ${pricing.oneDayPassHours} hours`,
                'Copy complete premium prompts during your pass',
                'Full access to curated Pro collections',
                'One-time payment — no recurring subscription',
                'Zero automatic renewal or surprise billing',
                'Server-verified expiration after 24 hours',
              ].map((feat) => (
                <li key={feat} className="flex items-start gap-2.5">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#F5F4F0]" />
                  <span>{feat}</span>
                </li>
              ))}
            </ul>
          </div>

          <button
            type="button"
            disabled={busyPlan !== null || access?.activePlan === 'pro_monthly'}
            onClick={() => startCheckout('one_day_pass')}
            className="mt-8 w-full rounded-sm bg-[#F5F4F0] px-5 py-3 text-sm font-semibold text-[#0A0A0B] transition-colors hover:bg-white disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
          >
            {busyPlan === 'one_day_pass'
              ? 'Opening Razorpay Checkout...'
              : `Get 24-Hour Access — ${formatUsd(pricing.oneDayPassUsd)}`}
          </button>
        </div>
      </div>

      {!compact && (
        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-white/[0.08] pt-6 text-xs text-[#9A9A9E]">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-[#C8F135]" />
            <span>Server-verified Razorpay checkout · Instant entitlement sync</span>
          </div>
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-[#9A9A9E]" />
            <span>One-Day Pass clock starts only after verified payment confirmation</span>
          </div>
        </div>
      )}
    </div>
  );
}
