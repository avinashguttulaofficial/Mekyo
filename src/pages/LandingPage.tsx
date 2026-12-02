import React, { useEffect, useState } from 'react';
import { ArrowRight, Play, Pause } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useRouter } from '../context/RouterContext';
import { apiFetch } from '../lib/api';
import { PromptCardItem } from '../types/mekyo';
import { PromptCard } from '../components/PromptCard';
import { PricingSection } from '../components/PricingSection';

const HOW_IT_WORKS = [
  {
    step: '01',
    title: 'Discover a prompt',
    body: 'Browse curated visual prompts organized by creative discipline and target AI model.',
  },
  {
    step: '02',
    title: 'Watch the demonstration',
    body: 'Evaluate real cinema demos and studio renders before spending a single dollar.',
  },
  {
    step: '03',
    title: 'Explore the result',
    body: 'Inspect multi-frame output galleries, lighting notes, difficulty, and use cases.',
  },
  {
    step: '04',
    title: 'Unlock the prompt',
    body: 'Choose monthly Pro membership or a 24-hour One-Day Pass with instant access.',
  },
  {
    step: '05',
    title: 'Copy and create',
    body: 'Copy the complete production-tested prompt architecture straight into your model.',
  },
];

const CURATED_COLLECTIONS = [
  {
    name: 'Cinema Architecture',
    subtitle: 'Anamorphic architectural films and atmospheric coastal landscapes.',
    image: '/src/assets/images/hero_nordic_monolith_1795598789085.jpg',
  },
  {
    name: 'Commercial Studio',
    subtitle: 'Tabletop fragrance macros, hardware industrial renders, and gallery branding.',
    image: '/src/assets/images/prompt_obsidian_fragrance_1795598792098.jpg',
  },
  {
    name: 'Editorial Light',
    subtitle: 'Medium-format fashion lookbooks and chiaroscuro botanical fine art.',
    image: '/src/assets/images/prompt_couture_portrait_1795598794788.jpg',
  },
];

export function LandingPage() {
  const { navigate } = useRouter();
  const { profile, pricing, getToken } = useAuth();

  const [prompts, setPrompts] = useState<PromptCardItem[]>([]);
  const [models, setModels] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [heroIndex, setHeroIndex] = useState(0);
  const [heroMotion, setHeroMotion] = useState(true);
  const [activeFeed, setActiveFeed] = useState<'trending' | 'new'>('trending');

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const token = await getToken();
        const [promptRes, modelRes] = await Promise.all([
          apiFetch<{ prompts: PromptCardItem[] }>('/api/prompts?limit=12', { token }),
          apiFetch<{ models: string[] }>('/api/models'),
        ]);
        if (active) {
          setPrompts(promptRes.prompts);
          setModels(modelRes.models);
        }
      } catch (err) {
        console.error('Failed to load landing data:', err);
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [getToken, profile?.id]);

  const handleToggleFavorite = async (promptId: number, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!profile) {
      navigate('/login?redirect=/');
      return;
    }
    try {
      const token = await getToken();
      const res = await apiFetch<{ favorited: boolean }>(
        `/api/favorites/${promptId}`,
        { method: 'POST', token }
      );
      setPrompts((prev) =>
        prev.map((item) =>
          item.id === promptId ? { ...item, isFavorited: res.favorited } : item
        )
      );
    } catch (err) {
      console.error('Favorite toggle failed:', err);
    }
  };

  const featuredPrompts = prompts.filter((p) => p.isFeatured).slice(0, 6);
  const heroShowcase =
    featuredPrompts.length > 0 ? featuredPrompts.slice(0, 3) : prompts.slice(0, 3);
  const currentHero = heroShowcase[heroIndex] || heroShowcase[0];

  const feedItems =
    activeFeed === 'trending'
      ? [...prompts]
          .sort((a, b) => b.copyCount - a.copyCount)
          .slice(0, 3)
      : [...prompts].slice(0, 3);

  return (
    <div className="bg-[#0A0A0B]">
      {/* 1. EDITORIAL CINEMA HERO */}
      <section className="mx-auto max-w-[1400px] px-6 pb-20 pt-14 lg:px-10 lg:pb-28 lg:pt-20">
        <div className="grid grid-cols-1 items-end gap-10 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <p className="text-xs font-medium tracking-wide text-[#9A9A9E]">
              Premium AI prompts with real results
            </p>
            <h1
              className="mt-4 max-w-2xl font-display font-bold tracking-[-0.03em] text-[#F5F4F0]"
              style={{
                fontSize: 'clamp(2.5rem, 4.8vw, 4.25rem)',
                lineHeight: 1.04,
                textWrap: 'balance',
              }}
            >
              Discover the prompt behind the result.
            </h1>
          </div>

          <div className="flex flex-col items-start justify-end gap-6 lg:col-span-5 lg:pb-2">
            <p className="max-w-md text-base leading-relaxed text-[#9A9A9E]">
              Explore premium AI prompts with cinematic demos, real outputs, and instant
              access. Watch what it creates. Unlock how it was made.
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => navigate('/explore')}
                className="inline-flex items-center gap-2 rounded-sm bg-[#C8F135] px-6 py-3 text-sm font-semibold text-[#0A0A0B] transition-colors hover:bg-[#D8FA57] whitespace-nowrap cursor-pointer"
              >
                <span>Explore prompts</span>
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => navigate('/pricing')}
                className="inline-flex items-center justify-center rounded-sm border border-white/[0.16] px-6 py-3 text-sm font-semibold text-[#F5F4F0] transition-colors hover:border-white/35 hover:bg-white/[0.04] whitespace-nowrap cursor-pointer"
              >
                Get Pro
              </button>
            </div>
          </div>
        </div>

        {/* Large Visual Proof Demonstration Stage */}
        <div className="mt-12 border border-white/[0.08] bg-[#121215]">
          <div className="relative aspect-[16/9] w-full overflow-hidden bg-[#121215] max-h-[680px]">
            {currentHero ? (
              <>
                <img
                  src={currentHero.coverImageUrl}
                  alt={currentHero.title}
                  referrerPolicy="no-referrer"
                  className={`h-full w-full object-cover ${
                    heroMotion ? 'animate-cinema-pan' : ''
                  }`}
                />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent" />

                <div className="absolute inset-x-0 bottom-0 flex flex-col justify-between gap-4 p-6 sm:flex-row sm:items-end sm:p-8">
                  <div className="max-w-xl">
                    <div className="flex items-center gap-2 text-xs text-[#F5F4F0]/80">
                      <span>{currentHero.categoryName}</span>
                      <span aria-hidden="true">·</span>
                      <span>{currentHero.supportedModel}</span>
                      <span aria-hidden="true">·</span>
                      <span
                        className={
                          currentHero.accessType === 'pro'
                            ? 'font-semibold text-[#C8F135]'
                            : 'font-semibold text-[#F5F4F0]'
                        }
                      >
                        {currentHero.accessType === 'pro'
                          ? pricing.labels.pro
                          : pricing.labels.free}
                      </span>
                    </div>
                    <h2 className="mt-2 font-display text-2xl font-semibold text-[#F5F4F0] sm:text-3xl">
                      {currentHero.title}
                    </h2>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <button
                      type="button"
                      onClick={() => setHeroMotion((prev) => !prev)}
                      aria-label={heroMotion ? 'Pause showcase motion' : 'Play showcase motion'}
                      className="inline-flex h-10 w-10 items-center justify-center border border-white/25 bg-black/55 text-[#F5F4F0] backdrop-blur-sm hover:border-[#C8F135] hover:text-[#C8F135] cursor-pointer"
                    >
                      {heroMotion ? (
                        <Pause className="h-4 w-4" />
                      ) : (
                        <Play className="h-4 w-4 fill-current" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => navigate(`/prompt/${currentHero.slug}`)}
                      className="inline-flex items-center gap-2 rounded-sm bg-[#F5F4F0] px-5 py-2.5 text-xs font-semibold text-[#0A0A0B] hover:bg-white whitespace-nowrap cursor-pointer"
                    >
                      <span>Inspect prompt</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </>
            ) : (
              <div className="h-full w-full animate-pulse bg-[#16161A]" />
            )}
          </div>

          {/* Editorial Showcase Switcher Strip */}
          {heroShowcase.length > 1 && (
            <div className="grid grid-cols-1 divide-y divide-white/[0.08] border-t border-white/[0.08] sm:grid-cols-3 sm:divide-x sm:divide-y-0">
              {heroShowcase.map((item, idx) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setHeroIndex(idx)}
                  className={`flex items-center justify-between gap-4 px-6 py-4 text-left transition-colors cursor-pointer ${
                    idx === heroIndex
                      ? 'bg-[#18181C] text-[#F5F4F0]'
                      : 'bg-[#121215] text-[#9A9A9E] hover:text-[#F5F4F0]'
                  }`}
                >
                  <div className="min-w-0">
                    <p className="text-[11px] font-mono tabular-nums text-[#67676E]">
                      0{idx + 1} · {item.supportedModel}
                    </p>
                    <p className="mt-1 truncate text-sm font-medium">{item.title}</p>
                  </div>
                  <span
                    className={`h-1.5 w-6 shrink-0 transition-colors ${
                      idx === heroIndex ? 'bg-[#C8F135]' : 'bg-white/[0.12]'
                    }`}
                    aria-hidden="true"
                  />
                </button>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 2. FEATURED PROMPTS */}
      <section className="border-t border-white/[0.08] py-20 lg:py-24">
        <div className="mx-auto max-w-[1400px] px-6 lg:px-10">
          <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <h2 className="font-display text-3xl font-semibold tracking-[-0.02em] text-[#F5F4F0] sm:text-4xl">
                Featured prompts
              </h2>
              <p className="mt-2 text-sm text-[#9A9A9E]">
                Hand-selected visual proofs with full example outputs and tested parameters.
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/explore')}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#F5F4F0] hover:text-[#C8F135] transition-colors whitespace-nowrap cursor-pointer"
            >
              <span>View full catalog</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          {loading ? (
            <div className="mt-10 grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 6 }).map((_, idx) => (
                <div key={idx} className="space-y-3">
                  <div className="aspect-[4/3] w-full animate-pulse bg-[#141418]" />
                  <div className="h-3 w-1/2 animate-pulse bg-[#18181C]" />
                  <div className="h-5 w-4/5 animate-pulse bg-[#18181C]" />
                </div>
              ))}
            </div>
          ) : (
            <div className="mt-10 grid grid-cols-1 gap-x-7 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
              {(featuredPrompts.length > 0 ? featuredPrompts : prompts.slice(0, 6)).map(
                (prompt) => (
                  <PromptCard
                    key={prompt.id}
                    prompt={prompt}
                    onToggleFavorite={handleToggleFavorite}
                    freeLabel={pricing.labels.free}
                    proLabel={pricing.labels.pro}
                  />
                )
              )}
            </div>
          )}
        </div>
      </section>

      {/* 3. HOW MEKYO WORKS — Clean Editorial Sequence */}
      <section className="border-t border-white/[0.08] bg-[#0D0D0F] py-20 lg:py-24">
        <div className="mx-auto max-w-[1400px] px-6 lg:px-10">
          <div className="max-w-xl">
            <h2 className="font-display text-3xl font-semibold tracking-[-0.02em] text-[#F5F4F0] sm:text-4xl">
              How Mekyo works
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#9A9A9E]">
              Every prompt is proven visually first. Inspect the finished frame, verify the
              model compatibility, and unlock the exact prompt behind it.
            </p>
          </div>

          <ol className="mt-14 grid grid-cols-1 gap-8 border-t border-white/[0.08] pt-10 md:grid-cols-5">
            {HOW_IT_WORKS.map((item) => (
              <li key={item.step} className="space-y-3">
                <span className="font-mono text-xs tabular-nums text-[#C8F135]">
                  {item.step}
                </span>
                <h3 className="font-display text-lg font-semibold text-[#F5F4F0]">
                  {item.title}
                </h3>
                <p className="text-sm leading-relaxed text-[#9A9A9E]">{item.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* 4. FEATURED COLLECTIONS + TRENDING / NEW ARRIVALS */}
      <section className="border-t border-white/[0.08] py-20 lg:py-24">
        <div className="mx-auto max-w-[1400px] px-6 lg:px-10">
          {/* Curated Collections */}
          <div>
            <h2 className="font-display text-3xl font-semibold tracking-[-0.02em] text-[#F5F4F0]">
              Featured collections
            </h2>
            <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
              {CURATED_COLLECTIONS.map((col) => (
                <button
                  key={col.name}
                  type="button"
                  onClick={() =>
                    navigate(`/explore?collection=${encodeURIComponent(col.name)}`)
                  }
                  className="group relative aspect-[16/10] overflow-hidden border border-white/[0.08] bg-[#121215] text-left cursor-pointer"
                >
                  <img
                    src={col.image}
                    alt={col.name}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-transparent" />
                  <div className="absolute inset-x-0 bottom-0 p-6">
                    <h3 className="font-display text-xl font-semibold text-[#F5F4F0]">
                      {col.name}
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-[#F5F4F0]/75">
                      {col.subtitle}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Trending & New Arrivals Switcher */}
          <div className="mt-24">
            <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
              <div className="flex items-center gap-6 border-b border-white/[0.08] pb-2">
                <button
                  type="button"
                  onClick={() => setActiveFeed('trending')}
                  className={`font-display text-2xl font-semibold transition-colors cursor-pointer ${
                    activeFeed === 'trending'
                      ? 'text-[#F5F4F0]'
                      : 'text-[#67676E] hover:text-[#9A9A9E]'
                  }`}
                >
                  Trending prompts
                </button>
                <button
                  type="button"
                  onClick={() => setActiveFeed('new')}
                  className={`font-display text-2xl font-semibold transition-colors cursor-pointer ${
                    activeFeed === 'new'
                      ? 'text-[#F5F4F0]'
                      : 'text-[#67676E] hover:text-[#9A9A9E]'
                  }`}
                >
                  New arrivals
                </button>
              </div>
              <button
                type="button"
                onClick={() =>
                  navigate(
                    activeFeed === 'trending'
                      ? '/explore?sort=popular'
                      : '/explore?sort=newest'
                  )
                }
                className="text-sm font-medium text-[#9A9A9E] hover:text-[#F5F4F0] transition-colors cursor-pointer"
              >
                Explore all →
              </button>
            </div>

            <div className="mt-8 grid grid-cols-1 gap-7 sm:grid-cols-2 lg:grid-cols-3">
              {feedItems.map((prompt) => (
                <PromptCard
                  key={prompt.id}
                  prompt={prompt}
                  onToggleFavorite={handleToggleFavorite}
                  freeLabel={pricing.labels.free}
                  proLabel={pricing.labels.pro}
                />
              ))}
            </div>
          </div>

          {/* Popular AI Models Strip */}
          {models.length > 0 && (
            <div className="mt-20 border-t border-white/[0.08] pt-12">
              <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
                <p className="text-xs font-semibold tracking-wider text-[#9A9A9E]">
                  Popular AI models in catalog
                </p>
                <div className="flex flex-wrap items-center gap-x-8 gap-y-3">
                  {models.map((model) => (
                    <button
                      key={model}
                      type="button"
                      onClick={() =>
                        navigate(`/explore?model=${encodeURIComponent(model)}`)
                      }
                      className="font-display text-lg font-medium text-[#9A9A9E] transition-colors hover:text-[#C8F135] cursor-pointer"
                    >
                      {model}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* 5. PRICING PREVIEW & FINAL CTA */}
      <section className="border-t border-white/[0.08] bg-[#0D0D0F] py-20 lg:py-28">
        <div className="mx-auto max-w-[1400px] px-6 lg:px-10">
          <div className="mb-12 flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <h2 className="font-display text-3xl font-semibold tracking-[-0.02em] text-[#F5F4F0] sm:text-4xl">
                Transparent access plans
              </h2>
              <p className="mt-2 max-w-xl text-sm text-[#9A9A9E]">
                Start free, subscribe monthly to Pro, or unlock the entire vault for 24 hours
                with zero recurring commitment.
              </p>
            </div>
          </div>

          <PricingSection compact />

          <div className="mt-20 flex flex-col items-start justify-between gap-6 border-t border-white/[0.08] pt-14 md:flex-row md:items-center">
            <div>
              <h2
                className="font-display text-3xl font-semibold tracking-[-0.02em] text-[#F5F4F0] sm:text-4xl"
                style={{ textWrap: 'balance' }}
              >
                Watch what it creates. Unlock how it was made.
              </h2>
            </div>
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => navigate('/explore')}
                className="rounded-sm bg-[#C8F135] px-6 py-3 text-sm font-semibold text-[#0A0A0B] hover:bg-[#D8FA57] transition-colors whitespace-nowrap cursor-pointer"
              >
                Explore prompts
              </button>
              <button
                type="button"
                onClick={() => navigate('/pricing')}
                className="rounded-sm border border-white/[0.16] px-6 py-3 text-sm font-semibold text-[#F5F4F0] hover:border-white/35 transition-colors whitespace-nowrap cursor-pointer"
              >
                Compare plans
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
