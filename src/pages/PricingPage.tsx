import { PricingSection } from '../components/PricingSection';
import { useAuth } from '../context/AuthContext';
import { formatUsd } from '../lib/api';

export function PricingPage() {
  const { pricing } = useAuth();

  const faqs = [
    {
      q: 'What is the difference between Pro and the One-Day Pro Pass?',
      a: `Pro (${formatUsd(pricing.proMonthlyUsd)}/month) provides ongoing access to all premium prompts, Pro collections, and every newly published release while active. The One-Day Pro Pass (${formatUsd(pricing.oneDayPassUsd)} / ${pricing.oneDayPassHours} hours) is a one-time payment that unlocks the entire premium library for exactly ${pricing.oneDayPassHours} hours with no automatic renewal.`,
    },
    {
      q: 'When does the 24-hour One-Day Pro Pass timer begin?',
      a: 'The 24-hour window starts only after your Razorpay payment signature is verified on our server. Activation and expiration timestamps are enforced server-side and displayed in your dashboard.',
    },
    {
      q: 'Can I cancel my Pro subscription anytime?',
      a: 'Yes. You can cancel your monthly Pro subscription directly from your Member Dashboard at any time. Your access continues through the end of the current paid period.',
    },
    {
      q: 'Can I preview prompts before paying?',
      a: 'Every prompt page lets you watch its demonstration, inspect full-resolution example outputs, check supported AI models, and read a limited preview before unlocking.',
    },
  ];

  return (
    <div className="mx-auto max-w-[1400px] px-6 py-14 lg:px-10 lg:py-20">
      <div className="max-w-2xl">
        <p className="text-xs font-medium tracking-wide text-[#9A9A9E]">
          Simple, transparent access
        </p>
        <h1
          className="mt-3 font-display text-4xl font-bold tracking-[-0.03em] text-[#F5F4F0] sm:text-5xl"
          style={{ textWrap: 'balance' }}
        >
          Choose how you unlock Mekyo.
        </h1>
        <p className="mt-4 text-base leading-relaxed text-[#9A9A9E]">
          Start free to inspect results and copy free prompts. Upgrade to Pro for continuous
          production access, or pick a 24-hour pass for a focused sprint.
        </p>
      </div>

      <div className="mt-12">
        <PricingSection />
      </div>

      <section className="mt-24 border-t border-white/[0.08] pt-16">
        <h2 className="font-display text-2xl font-semibold text-[#F5F4F0]">
          Frequently asked questions
        </h2>
        <div className="mt-8 grid grid-cols-1 gap-8 md:grid-cols-2">
          {faqs.map((item) => (
            <div key={item.q} className="space-y-2 border-t border-white/[0.08] pt-5">
              <h3 className="font-display text-base font-semibold text-[#F5F4F0]">
                {item.q}
              </h3>
              <p className="text-sm leading-relaxed text-[#9A9A9E]">{item.a}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
