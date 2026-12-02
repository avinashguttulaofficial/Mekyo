import React, { useEffect, useState } from 'react';
import { RotateCcw, Search } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useRouter } from '../context/RouterContext';
import { apiFetch } from '../lib/api';
import { CategoryItem, PromptCardItem } from '../types/mekyo';
import { PromptCard } from '../components/PromptCard';

interface MarketplacePageProps {
  initialCategoriesMode?: boolean;
}

export function MarketplacePage({ initialCategoriesMode = false }: MarketplacePageProps) {
  const { searchParams, navigate } = useRouter();
  const { profile, pricing, getToken } = useAuth();

  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [models, setModels] = useState<string[]>([]);
  const [prompts, setPrompts] = useState<PromptCardItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState(searchParams.get('q') || '');
  const [selectedCategory, setSelectedCategory] = useState(
    searchParams.get('category') || 'all'
  );
  const [selectedModel, setSelectedModel] = useState(
    searchParams.get('model') || 'all'
  );
  const [selectedAccess, setSelectedAccess] = useState<'all' | 'free' | 'pro'>(
    (searchParams.get('access') as 'all' | 'free' | 'pro') || 'all'
  );
  const [selectedCollection, setSelectedCollection] = useState(
    searchParams.get('collection') || ''
  );
  const [sortBy, setSortBy] = useState<'newest' | 'popular'>(
    searchParams.get('sort') === 'popular' ? 'popular' : 'newest'
  );

  // Sync URL query params if user navigated from navbar search or collection link
  useEffect(() => {
    setSearch(searchParams.get('q') || '');
    setSelectedCategory(searchParams.get('category') || 'all');
    setSelectedModel(searchParams.get('model') || 'all');
    setSelectedAccess(
      (searchParams.get('access') as 'all' | 'free' | 'pro') || 'all'
    );
    setSelectedCollection(searchParams.get('collection') || '');
    setSortBy(searchParams.get('sort') === 'popular' ? 'popular' : 'newest');
  }, [searchParams.toString()]);

  useEffect(() => {
    let active = true;
    Promise.all([
      apiFetch<{ categories: CategoryItem[] }>('/api/categories'),
      apiFetch<{ models: string[] }>('/api/models'),
    ])
      .then(([catRes, modelRes]) => {
        if (active) {
          setCategories(catRes.categories);
          setModels(modelRes.models);
        }
      })
      .catch((err) => console.error('Failed to load filters:', err));

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(async () => {
      setLoading(true);
      setError(null);
      try {
        const params = new URLSearchParams();
        if (search.trim()) params.set('search', search.trim());
        if (selectedCategory !== 'all') params.set('category', selectedCategory);
        if (selectedModel !== 'all') params.set('model', selectedModel);
        if (selectedAccess !== 'all') params.set('access', selectedAccess);
        if (selectedCollection) params.set('collection', selectedCollection);
        params.set('sort', sortBy);

        const token = await getToken();
        const res = await apiFetch<{ prompts: PromptCardItem[] }>(
          `/api/prompts?${params.toString()}`,
          { token }
        );
        if (active) setPrompts(res.prompts);
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error ? err.message : 'Unable to load marketplace prompts.'
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }, 150);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [
    search,
    selectedCategory,
    selectedModel,
    selectedAccess,
    selectedCollection,
    sortBy,
    getToken,
    profile?.id,
  ]);

  const resetFilters = () => {
    setSearch('');
    setSelectedCategory('all');
    setSelectedModel('all');
    setSelectedAccess('all');
    setSelectedCollection('');
    setSortBy('newest');
    navigate('/explore', { replace: true });
  };

  const handleToggleFavorite = async (promptId: number, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!profile) {
      navigate('/login?redirect=/explore');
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
      console.error('Toggle favorite failed:', err);
    }
  };

  const hasActiveFilters =
    Boolean(search.trim()) ||
    selectedCategory !== 'all' ||
    selectedModel !== 'all' ||
    selectedAccess !== 'all' ||
    Boolean(selectedCollection);

  return (
    <div className="mx-auto max-w-[1400px] px-6 py-12 lg:px-10 lg:py-16">
      {/* Header */}
      <div className="flex flex-col items-start justify-between gap-6 border-b border-white/[0.08] pb-10 lg:flex-row lg:items-end">
        <div>
          <h1 className="font-display text-4xl font-bold tracking-[-0.03em] text-[#F5F4F0] sm:text-5xl">
            {initialCategoriesMode
              ? 'Browse by category'
              : selectedCollection
              ? selectedCollection
              : 'Explore prompts'}
          </h1>
          <p className="mt-3 max-w-xl text-sm text-[#9A9A9E]">
            Watch demonstrations, inspect outputs across leading AI models, and unlock
            production-tested prompts on demand.
          </p>
        </div>

        {/* Search Input */}
        <div className="flex w-full items-center gap-2.5 border border-white/[0.14] bg-[#121215] px-4 py-2.5 lg:w-96">
          <Search className="h-4 w-4 shrink-0 text-[#9A9A9E]" aria-hidden="true" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search prompts, styles, models..."
            aria-label="Search prompts"
            className="w-full bg-transparent text-sm text-[#F5F4F0] placeholder:text-[#67676E] focus:outline-none"
          />
        </div>
      </div>

      {/* Category Directory Cards when visiting /categories */}
      {initialCategoriesMode && categories.length > 0 && (
        <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {categories.map((cat) => {
            const active = selectedCategory === cat.slug;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(active ? 'all' : cat.slug)}
                className={`flex flex-col justify-between border p-5 text-left transition-colors cursor-pointer ${
                  active
                    ? 'border-[#C8F135] bg-[#151711]'
                    : 'border-white/[0.08] bg-[#121215] hover:border-white/25'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display text-lg font-semibold text-[#F5F4F0]">
                    {cat.name}
                  </span>
                  <span className="font-mono text-xs tabular-nums text-[#9A9A9E]">
                    {cat.promptCount}
                  </span>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-[#9A9A9E]">
                  {cat.description}
                </p>
              </button>
            );
          })}
        </div>
      )}

      {/* Filter Bar */}
      <div className="mt-8 flex flex-col gap-5 border-b border-white/[0.08] pb-6">
        {/* Interactive category filter buttons */}
        <div
          className="flex flex-wrap items-center gap-2"
          role="group"
          aria-label="Filter by category"
        >
          <button
            type="button"
            onClick={() => setSelectedCategory('all')}
            className={`px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
              selectedCategory === 'all'
                ? 'bg-[#F5F4F0] text-[#0A0A0B]'
                : 'border border-white/[0.1] bg-[#121215] text-[#9A9A9E] hover:text-[#F5F4F0]'
            }`}
          >
            All Categories
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedCategory(cat.slug)}
              className={`px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                selectedCategory === cat.slug
                  ? 'bg-[#F5F4F0] text-[#0A0A0B]'
                  : 'border border-white/[0.1] bg-[#121215] text-[#9A9A9E] hover:text-[#F5F4F0]'
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>

        {/* Secondary controls: Access, AI Model, Sort */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            {/* Access segmented control */}
            <div
              className="inline-flex border border-white/[0.1] bg-[#121215] p-0.5"
              role="group"
              aria-label="Filter by access tier"
            >
              {(['all', 'free', 'pro'] as const).map((tier) => (
                <button
                  key={tier}
                  type="button"
                  onClick={() => setSelectedAccess(tier)}
                  className={`px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    selectedAccess === tier
                      ? 'bg-[#C8F135] text-[#0A0A0B]'
                      : 'text-[#9A9A9E] hover:text-[#F5F4F0]'
                  }`}
                >
                  {tier === 'all'
                    ? 'All Access'
                    : tier === 'free'
                    ? pricing.labels.free
                    : pricing.labels.pro}
                </button>
              ))}
            </div>

            {/* AI Model selector */}
            <select
              value={selectedModel}
              onChange={(e) => setSelectedModel(e.target.value)}
              aria-label="Filter by AI model"
              className="border border-white/[0.12] bg-[#121215] px-3.5 py-2 text-xs font-medium text-[#F5F4F0] focus:border-[#C8F135] focus:outline-none cursor-pointer"
            >
              <option value="all">All AI Models</option>
              {models.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1.5 px-2.5 py-2 text-xs font-medium text-[#9A9A9E] hover:text-[#F5F4F0] transition-colors cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Reset filters</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-3">
            <span className="font-mono text-xs tabular-nums text-[#67676E]">
              {loading ? 'Loading...' : `${prompts.length} prompts`}
            </span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'newest' | 'popular')}
              aria-label="Sort prompts"
              className="border border-white/[0.12] bg-[#121215] px-3.5 py-2 text-xs font-medium text-[#F5F4F0] focus:border-[#C8F135] focus:outline-none cursor-pointer"
            >
              <option value="newest">Sort: Newest</option>
              <option value="popular">Sort: Popular</option>
            </select>
          </div>
        </div>
      </div>

      {/* Results Grid / Loading Skeletons / Error / Empty State */}
      {error ? (
        <div className="mt-12 border border-[#F87171]/30 bg-[#F87171]/[0.06] p-8 text-center">
          <p className="text-sm font-medium text-[#F5F4F0]">{error}</p>
          <button
            type="button"
            onClick={resetFilters}
            className="mt-4 rounded-sm bg-[#F5F4F0] px-4 py-2 text-xs font-semibold text-[#0A0A0B] cursor-pointer"
          >
            Try again
          </button>
        </div>
      ) : loading ? (
        <div className="mt-10 grid grid-cols-1 gap-x-7 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div key={idx} className="space-y-3">
              <div className="aspect-[4/3] w-full animate-pulse bg-[#141418]" />
              <div className="h-3 w-1/2 animate-pulse bg-[#18181C]" />
              <div className="h-5 w-4/5 animate-pulse bg-[#18181C]" />
            </div>
          ))}
        </div>
      ) : prompts.length === 0 ? (
        <div className="mt-16 border border-white/[0.08] bg-[#121215] px-8 py-16 text-center">
          <h2 className="font-display text-2xl font-semibold text-[#F5F4F0]">
            No prompts match these filters
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-[#9A9A9E]">
            Try clearing your search query or switching to a broader AI model or category.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="mt-6 rounded-sm bg-[#C8F135] px-5 py-2.5 text-xs font-semibold text-[#0A0A0B] hover:bg-[#D8FA57] cursor-pointer"
          >
            Clear all filters
          </button>
        </div>
      ) : (
        <div className="mt-10 grid grid-cols-1 gap-x-7 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
          {prompts.map((prompt) => (
            <PromptCard
              key={prompt.id}
              prompt={prompt}
              onToggleFavorite={handleToggleFavorite}
              freeLabel={pricing.labels.free}
              proLabel={pricing.labels.pro}
            />
          ))}
        </div>
      )}
    </div>
  );
}
