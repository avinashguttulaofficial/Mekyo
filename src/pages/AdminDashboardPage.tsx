import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  CreditCard,
  FolderKanban,
  Layers,
  Plus,
  Settings,
  Trash2,
  Upload,
  Users,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useRouter } from '../context/RouterContext';
import {
  apiFetch,
  formatDateShort,
  formatDateTime,
  formatUsd,
} from '../lib/api';
import {
  AdminOverviewPayload,
  AdminPromptRecord,
  CategoryItem,
  PromptMediaItem,
} from '../types/mekyo';

type AdminTab = 'prompts' | 'categories' | 'pricing' | 'buyers' | 'transactions';

interface PromptFormState {
  id?: number;
  title: string;
  slug: string;
  description: string;
  previewText: string;
  fullPrompt: string;
  coverImageUrl: string;
  categoryId: number;
  supportedModel: string;
  difficultyLevel: 'Beginner' | 'Intermediate' | 'Advanced';
  useCase: string;
  collectionName: string;
  accessType: 'free' | 'pro';
  status: 'draft' | 'published' | 'archived';
  isFeatured: boolean;
  isTrending: boolean;
  media: PromptMediaItem[];
}

function emptyPromptForm(defaultCategoryId: number): PromptFormState {
  return {
    title: '',
    slug: '',
    description: '',
    previewText: '',
    fullPrompt: '',
    coverImageUrl: '',
    categoryId: defaultCategoryId,
    supportedModel: 'Midjourney v7',
    difficultyLevel: 'Intermediate',
    useCase: '',
    collectionName: '',
    accessType: 'pro',
    status: 'draft',
    isFeatured: false,
    isTrending: false,
    media: [],
  };
}

export function AdminDashboardPage() {
  const { profile, loading: authLoading, getToken, refreshPricing } = useAuth();
  const { navigate } = useRouter();

  const [tab, setTab] = useState<AdminTab>('prompts');
  const [data, setData] = useState<AdminOverviewPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [banner, setBanner] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  // Prompt editor state
  const [editorOpen, setEditorOpen] = useState(false);
  const [form, setForm] = useState<PromptFormState>(emptyPromptForm(1));
  const [savingPrompt, setSavingPrompt] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [newMediaUrl, setNewMediaUrl] = useState('');
  const [newMediaType, setNewMediaType] = useState<'demo_video' | 'example_image' | 'example_video'>('example_image');
  const [newMediaCaption, setNewMediaCaption] = useState('');

  // Category editor state
  const [catName, setCatName] = useState('');
  const [catDesc, setCatDesc] = useState('');
  const [editingCatId, setEditingCatId] = useState<number | null>(null);

  // Pricing settings form
  const [pricingForm, setPricingForm] = useState({
    pricing_free_usd: 0,
    pricing_pro_monthly_usd: 49,
    pricing_one_day_pass_usd: 9.9,
    pricing_one_day_pass_hours: 24,
    label_free: 'Free',
    label_pro: 'Pro',
    label_one_day_pass: 'One-Day Pro Pass',
  });

  const loadAdminData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const token = await getToken();
      if (!token) return;
      const res = await apiFetch<AdminOverviewPayload>('/api/admin/overview', { token });
      setData(res);
      setPricingForm({
        pricing_free_usd: res.pricing.freeUsd,
        pricing_pro_monthly_usd: res.pricing.proMonthlyUsd,
        pricing_one_day_pass_usd: res.pricing.oneDayPassUsd,
        pricing_one_day_pass_hours: res.pricing.oneDayPassHours,
        label_free: res.pricing.labels.free,
        label_pro: res.pricing.labels.pro,
        label_one_day_pass: res.pricing.labels.oneDayPass,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load admin studio.');
    } finally {
      setLoading(false);
    }
  }, [getToken]);

  useEffect(() => {
    if (!authLoading && (!profile || profile.role !== 'admin')) {
      navigate(profile ? '/dashboard' : '/login?redirect=/admin', { replace: true });
      return;
    }
    if (profile?.role === 'admin') {
      loadAdminData();
    }
  }, [authLoading, profile, navigate, loadAdminData]);

  const uploadMediaFile = async (
    file: File,
    onDone: (url: string, mimeType: string) => void
  ) => {
    setBanner(null);
    setUploadProgress(5);
    try {
      const token = await getToken();
      const formData = new FormData();
      formData.append('file', file);

      await new Promise<void>((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.open('POST', '/api/admin/upload');
        if (token) xhr.setRequestHeader('Authorization', `Bearer ${token}`);
        xhr.upload.onprogress = (ev) => {
          if (ev.lengthComputable) {
            setUploadProgress(Math.round((ev.loaded / ev.total) * 100));
          }
        };
        xhr.onload = () => {
          const parsed = JSON.parse(xhr.responseText || '{}');
          if (xhr.status >= 200 && xhr.status < 300) {
            onDone(parsed.url, parsed.mimeType);
            resolve();
          } else {
            reject(new Error(parsed.error || 'Upload failed'));
          }
        };
        xhr.onerror = () => reject(new Error('Network error during file upload'));
        xhr.send(formData);
      });
    } catch (err) {
      setBanner({
        type: 'error',
        text: err instanceof Error ? err.message : 'File upload failed.',
      });
    } finally {
      setUploadProgress(null);
    }
  };

  const openNewPrompt = () => {
    const defaultCat = data?.categories[0]?.id || 1;
    setForm(emptyPromptForm(defaultCat));
    setEditorOpen(true);
    setBanner(null);
  };

  const openEditPrompt = (p: AdminPromptRecord) => {
    setForm({
      id: p.id,
      title: p.title,
      slug: p.slug,
      description: p.description,
      previewText: p.previewText,
      fullPrompt: p.fullPrompt,
      coverImageUrl: p.coverImageUrl,
      categoryId: p.categoryId,
      supportedModel: p.supportedModel,
      difficultyLevel: p.difficultyLevel,
      useCase: p.useCase,
      collectionName: p.collectionName || '',
      accessType: p.accessType,
      status: p.status,
      isFeatured: p.isFeatured,
      isTrending: p.isTrending,
      media: p.media || [],
    });
    setEditorOpen(true);
    setBanner(null);
  };

  const handleSavePrompt = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingPrompt(true);
    setBanner(null);
    try {
      const token = await getToken();
      const payload = {
        ...form,
        slug: form.slug.trim() || undefined,
        collectionName: form.collectionName.trim() || null,
        media: form.media.map((m, idx) => ({
          mediaType: m.mediaType,
          mediaUrl: m.mediaUrl,
          posterUrl: m.posterUrl || null,
          caption: m.caption || null,
          sortOrder: idx,
        })),
      };

      if (form.id) {
        await apiFetch(`/api/admin/prompts/${form.id}`, {
          method: 'PUT',
          token,
          body: payload,
        });
        setBanner({ type: 'success', text: 'Prompt updated successfully.' });
      } else {
        await apiFetch('/api/admin/prompts', {
          method: 'POST',
          token,
          body: payload,
        });
        setBanner({ type: 'success', text: 'Prompt created successfully.' });
      }
      setEditorOpen(false);
      await loadAdminData();
    } catch (err) {
      setBanner({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to save prompt.',
      });
    } finally {
      setSavingPrompt(false);
    }
  };

  const handleQuickStatus = async (
    id: number,
    status: 'draft' | 'published' | 'archived'
  ) => {
    try {
      const token = await getToken();
      await apiFetch(`/api/admin/prompts/${id}/status`, {
        method: 'PATCH',
        token,
        body: { status },
      });
      await loadAdminData();
      setBanner({ type: 'success', text: `Prompt marked as ${status}.` });
    } catch (err) {
      setBanner({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to change status.',
      });
    }
  };

  const handleDeletePrompt = async (id: number) => {
    try {
      const token = await getToken();
      await apiFetch(`/api/admin/prompts/${id}`, { method: 'DELETE', token });
      await loadAdminData();
      setBanner({ type: 'success', text: 'Prompt deleted.' });
    } catch (err) {
      setBanner({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to delete prompt.',
      });
    }
  };

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    setBanner(null);
    try {
      const token = await getToken();
      if (editingCatId) {
        await apiFetch(`/api/admin/categories/${editingCatId}`, {
          method: 'PUT',
          token,
          body: { name: catName, description: catDesc, sortOrder: 0 },
        });
        setBanner({ type: 'success', text: 'Category updated.' });
      } else {
        await apiFetch('/api/admin/categories', {
          method: 'POST',
          token,
          body: { name: catName, description: catDesc, sortOrder: 10 },
        });
        setBanner({ type: 'success', text: 'Category added.' });
      }
      setCatName('');
      setCatDesc('');
      setEditingCatId(null);
      await loadAdminData();
    } catch (err) {
      setBanner({
        type: 'error',
        text: err instanceof Error ? err.message : 'Category save failed.',
      });
    }
  };

  const handleDeleteCategory = async (cat: CategoryItem) => {
    try {
      const token = await getToken();
      await apiFetch(`/api/admin/categories/${cat.id}`, {
        method: 'DELETE',
        token,
      });
      await loadAdminData();
      setBanner({ type: 'success', text: `Deleted category "${cat.name}".` });
    } catch (err) {
      setBanner({
        type: 'error',
        text: err instanceof Error ? err.message : 'Cannot delete category.',
      });
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setBanner(null);
    try {
      const token = await getToken();
      await apiFetch('/api/admin/settings', {
        method: 'PUT',
        token,
        body: {
          pricing_free_usd: Number(pricingForm.pricing_free_usd),
          pricing_pro_monthly_usd: Number(pricingForm.pricing_pro_monthly_usd),
          pricing_one_day_pass_usd: Number(pricingForm.pricing_one_day_pass_usd),
          pricing_one_day_pass_hours: Number(pricingForm.pricing_one_day_pass_hours),
          label_free: pricingForm.label_free,
          label_pro: pricingForm.label_pro,
          label_one_day_pass: pricingForm.label_one_day_pass,
        },
      });
      await refreshPricing();
      await loadAdminData();
      setBanner({ type: 'success', text: 'Pricing & access labels updated.' });
    } catch (err) {
      setBanner({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to save pricing settings.',
      });
    }
  };

  const handleRoleToggle = async (targetId: string, nextRole: 'buyer' | 'admin') => {
    try {
      const token = await getToken();
      await apiFetch(`/api/admin/users/${targetId}/role`, {
        method: 'PATCH',
        token,
        body: { role: nextRole },
      });
      await loadAdminData();
      setBanner({ type: 'success', text: 'User role updated.' });
    } catch (err) {
      setBanner({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to change user role.',
      });
    }
  };

  if (authLoading || loading) {
    return (
      <div className="mx-auto max-w-[1400px] px-6 py-14 lg:px-10">
        <div className="h-8 w-56 animate-pulse bg-[#18181C]" />
        <div className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-5">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-24 animate-pulse bg-[#141418]" />
          ))}
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="mx-auto max-w-[1400px] px-6 py-20 text-center lg:px-10">
        <p className="text-sm text-[#F87171]">{error || 'Admin studio unavailable.'}</p>
        <button
          type="button"
          onClick={loadAdminData}
          className="mt-4 rounded-sm bg-[#F5F4F0] px-4 py-2 text-xs font-semibold text-[#0A0A0B]"
        >
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1400px] px-6 py-12 lg:px-10">
      {/* Header */}
      <div className="flex flex-col items-start justify-between gap-4 border-b border-white/[0.08] pb-8 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-medium text-[#C8F135]">Admin Studio</p>
          <h1 className="mt-2 font-display text-3xl font-bold tracking-[-0.025em] text-[#F5F4F0] sm:text-4xl">
            Marketplace Management
          </h1>
          <p className="mt-1 text-xs text-[#9A9A9E]">
            Publish curated prompts, manage media demonstrations, pricing, categories, and
            orders.
          </p>
        </div>
        <button
          type="button"
          onClick={openNewPrompt}
          className="inline-flex items-center gap-2 rounded-sm bg-[#C8F135] px-5 py-2.5 text-xs font-semibold text-[#0A0A0B] hover:bg-[#D8FA57] cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          <span>New Prompt</span>
        </button>
      </div>

      {/* KPI Strip */}
      <div className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-5">
        <div className="border border-white/[0.08] bg-[#121215] p-5">
          <p className="text-xs text-[#9A9A9E]">Published prompts</p>
          <p className="mt-2 font-display text-2xl font-bold tabular-nums text-[#F5F4F0]">
            {data.stats.publishedPrompts} / {data.stats.totalPrompts}
          </p>
        </div>
        <div className="border border-white/[0.08] bg-[#121215] p-5">
          <p className="text-xs text-[#9A9A9E]">Registered users</p>
          <p className="mt-2 font-display text-2xl font-bold tabular-nums text-[#F5F4F0]">
            {data.stats.totalBuyers}
          </p>
        </div>
        <div className="border border-white/[0.08] bg-[#121215] p-5">
          <p className="text-xs text-[#9A9A9E]">Active Pro</p>
          <p className="mt-2 font-display text-2xl font-bold tabular-nums text-[#C8F135]">
            {data.stats.activeProCount}
          </p>
        </div>
        <div className="border border-white/[0.08] bg-[#121215] p-5">
          <p className="text-xs text-[#9A9A9E]">Active 24h Passes</p>
          <p className="mt-2 font-display text-2xl font-bold tabular-nums text-[#F5F4F0]">
            {data.stats.activePassCount}
          </p>
        </div>
        <div className="border border-white/[0.08] bg-[#121215] p-5">
          <p className="text-xs text-[#9A9A9E]">Verified revenue</p>
          <p className="mt-2 font-display text-2xl font-bold tabular-nums text-[#4ADE80]">
            {formatUsd(data.stats.totalRevenueUsd)}
          </p>
        </div>
      </div>

      {banner && (
        <div
          role="status"
          className={`mt-6 flex items-center gap-2.5 border p-4 text-xs ${
            banner.type === 'success'
              ? 'border-[#4ADE80]/30 bg-[#4ADE80]/[0.06] text-[#F5F4F0]'
              : 'border-[#F87171]/35 bg-[#F87171]/[0.06] text-[#F5F4F0]'
          }`}
        >
          {banner.type === 'success' ? (
            <CheckCircle2 className="h-4 w-4 text-[#4ADE80]" />
          ) : (
            <AlertCircle className="h-4 w-4 text-[#F87171]" />
          )}
          <span>{banner.text}</span>
        </div>
      )}

      {/* Section Tabs */}
      <div className="mt-8 flex flex-wrap gap-2 border-b border-white/[0.08] pb-4">
        {(
          [
            { id: 'prompts', label: 'Prompts', icon: <Layers className="h-3.5 w-3.5" /> },
            {
              id: 'categories',
              label: 'Categories',
              icon: <FolderKanban className="h-3.5 w-3.5" />,
            },
            {
              id: 'pricing',
              label: 'Pricing & Labels',
              icon: <Settings className="h-3.5 w-3.5" />,
            },
            {
              id: 'buyers',
              label: 'Buyers & Subscriptions',
              icon: <Users className="h-3.5 w-3.5" />,
            },
            {
              id: 'transactions',
              label: 'Transactions',
              icon: <CreditCard className="h-3.5 w-3.5" />,
            },
          ] as const
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => {
              setTab(item.id);
              setEditorOpen(false);
            }}
            className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
              tab === item.id
                ? 'bg-[#F5F4F0] text-[#0A0A0B]'
                : 'border border-white/[0.1] bg-[#121215] text-[#9A9A9E] hover:text-[#F5F4F0]'
            }`}
          >
            {item.icon}
            <span>{item.label}</span>
          </button>
        ))}
      </div>

      {/* TAB 1: PROMPTS MANAGER */}
      {tab === 'prompts' && (
        <div className="mt-8">
          {editorOpen ? (
            <form
              onSubmit={handleSavePrompt}
              className="space-y-8 border border-white/[0.1] bg-[#121215] p-6 lg:p-8"
            >
              <div className="flex items-center justify-between border-b border-white/[0.08] pb-4">
                <h2 className="font-display text-xl font-semibold text-[#F5F4F0]">
                  {form.id ? 'Edit prompt product' : 'Create new prompt product'}
                </h2>
                <button
                  type="button"
                  onClick={() => setEditorOpen(false)}
                  className="text-xs text-[#9A9A9E] hover:text-[#F5F4F0] cursor-pointer"
                >
                  Cancel
                </button>
              </div>

              <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-[#9A9A9E]">
                    Prompt title *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                    className="mt-1.5 w-full border border-white/[0.14] bg-[#0A0A0B] px-3.5 py-2.5 text-sm text-[#F5F4F0] focus:border-[#C8F135] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#9A9A9E]">
                    URL Slug (auto-generated if blank)
                  </label>
                  <input
                    type="text"
                    value={form.slug}
                    onChange={(e) => setForm({ ...form, slug: e.target.value })}
                    placeholder="nordic-monolith-film"
                    className="mt-1.5 w-full border border-white/[0.14] bg-[#0A0A0B] px-3.5 py-2.5 font-mono text-xs text-[#F5F4F0] focus:border-[#C8F135] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#9A9A9E]">
                    Category *
                  </label>
                  <select
                    value={form.categoryId}
                    onChange={(e) =>
                      setForm({ ...form, categoryId: Number(e.target.value) })
                    }
                    className="mt-1.5 w-full border border-white/[0.14] bg-[#0A0A0B] px-3.5 py-2.5 text-sm text-[#F5F4F0] focus:border-[#C8F135] focus:outline-none"
                  >
                    {data.categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#9A9A9E]">
                    Supported AI model *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.supportedModel}
                    onChange={(e) =>
                      setForm({ ...form, supportedModel: e.target.value })
                    }
                    placeholder="Midjourney v7, Runway Gen-4, Veo 3, Flux Pro, Sora..."
                    className="mt-1.5 w-full border border-white/[0.14] bg-[#0A0A0B] px-3.5 py-2.5 text-sm text-[#F5F4F0] focus:border-[#C8F135] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#9A9A9E]">
                    Access tier
                  </label>
                  <select
                    value={form.accessType}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        accessType: e.target.value as 'free' | 'pro',
                      })
                    }
                    className="mt-1.5 w-full border border-white/[0.14] bg-[#0A0A0B] px-3.5 py-2.5 text-sm text-[#F5F4F0]"
                  >
                    <option value="pro">Pro (Locked)</option>
                    <option value="free">Free ($0)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#9A9A9E]">
                    Publish status
                  </label>
                  <select
                    value={form.status}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        status: e.target.value as 'draft' | 'published' | 'archived',
                      })
                    }
                    className="mt-1.5 w-full border border-white/[0.14] bg-[#0A0A0B] px-3.5 py-2.5 text-sm text-[#F5F4F0]"
                  >
                    <option value="draft">Draft</option>
                    <option value="published">Published</option>
                    <option value="archived">Archived</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#9A9A9E]">
                    Difficulty level
                  </label>
                  <select
                    value={form.difficultyLevel}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        difficultyLevel: e.target.value as
                          | 'Beginner'
                          | 'Intermediate'
                          | 'Advanced',
                      })
                    }
                    className="mt-1.5 w-full border border-white/[0.14] bg-[#0A0A0B] px-3.5 py-2.5 text-sm text-[#F5F4F0]"
                  >
                    <option value="Beginner">Beginner</option>
                    <option value="Intermediate">Intermediate</option>
                    <option value="Advanced">Advanced</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#9A9A9E]">
                    Collection name (optional)
                  </label>
                  <input
                    type="text"
                    value={form.collectionName}
                    onChange={(e) =>
                      setForm({ ...form, collectionName: e.target.value })
                    }
                    placeholder="Cinema Architecture, Commercial Studio..."
                    className="mt-1.5 w-full border border-white/[0.14] bg-[#0A0A0B] px-3.5 py-2.5 text-sm text-[#F5F4F0]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#9A9A9E]">
                  Estimated use case
                </label>
                <input
                  type="text"
                  value={form.useCase}
                  onChange={(e) => setForm({ ...form, useCase: e.target.value })}
                  className="mt-1.5 w-full border border-white/[0.14] bg-[#0A0A0B] px-3.5 py-2.5 text-sm text-[#F5F4F0]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#9A9A9E]">
                  Public description *
                </label>
                <textarea
                  required
                  rows={3}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="mt-1.5 w-full border border-white/[0.14] bg-[#0A0A0B] px-3.5 py-2.5 text-sm text-[#F5F4F0]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#9A9A9E]">
                  Public limited preview text * (safe excerpt shown before unlock)
                </label>
                <textarea
                  required
                  rows={2}
                  value={form.previewText}
                  onChange={(e) => setForm({ ...form, previewText: e.target.value })}
                  className="mt-1.5 w-full border border-white/[0.14] bg-[#0A0A0B] px-3.5 py-2.5 font-mono text-xs text-[#F5F4F0]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#C8F135]">
                  Complete protected prompt * (never exposed publicly on Pro items)
                </label>
                <textarea
                  required
                  rows={5}
                  value={form.fullPrompt}
                  onChange={(e) => setForm({ ...form, fullPrompt: e.target.value })}
                  className="mt-1.5 w-full border border-[#C8F135]/30 bg-[#0A0A0B] px-3.5 py-2.5 font-mono text-xs text-[#F5F4F0]"
                />
              </div>

              {/* Cover Image Upload or URL */}
              <div className="space-y-3 border-t border-white/[0.08] pt-6">
                <label className="block text-xs font-medium text-[#9A9A9E]">
                  Cover / poster image URL or upload *
                </label>
                <div className="flex flex-wrap gap-3">
                  <input
                    type="text"
                    required
                    value={form.coverImageUrl}
                    onChange={(e) =>
                      setForm({ ...form, coverImageUrl: e.target.value })
                    }
                    placeholder="https://... or /uploads/..."
                    className="min-w-[260px] flex-1 border border-white/[0.14] bg-[#0A0A0B] px-3.5 py-2.5 text-sm text-[#F5F4F0]"
                  />
                  <label className="inline-flex items-center gap-2 border border-white/[0.16] px-4 py-2.5 text-xs font-semibold text-[#F5F4F0] hover:border-[#C8F135] cursor-pointer">
                    <Upload className="h-3.5 w-3.5" />
                    <span>Upload image</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          uploadMediaFile(file, (url) =>
                            setForm((prev) => ({ ...prev, coverImageUrl: url }))
                          );
                        }
                      }}
                    />
                  </label>
                </div>
                {form.coverImageUrl && (
                  <img
                    src={form.coverImageUrl}
                    alt="Cover preview"
                    referrerPolicy="no-referrer"
                    className="h-36 w-56 border border-white/[0.08] object-cover"
                  />
                )}
              </div>

              {/* Demo Video & Example Outputs Media Manager */}
              <div className="space-y-4 border-t border-white/[0.08] pt-6">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold text-[#F5F4F0]">
                    Demo videos & example output media ({form.media.length})
                  </p>
                  {uploadProgress !== null && (
                    <span className="font-mono text-xs tabular-nums text-[#C8F135]">
                      Uploading {uploadProgress}%
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
                  <select
                    value={newMediaType}
                    onChange={(e) =>
                      setNewMediaType(
                        e.target.value as
                          | 'demo_video'
                          | 'example_image'
                          | 'example_video'
                      )
                    }
                    className="border border-white/[0.14] bg-[#0A0A0B] px-3 py-2 text-xs text-[#F5F4F0] md:col-span-3"
                  >
                    <option value="demo_video">Demo Video (MP4/WebM)</option>
                    <option value="example_image">Example Output Image</option>
                    <option value="example_video">Example Output Video</option>
                  </select>
                  <input
                    type="text"
                    value={newMediaUrl}
                    onChange={(e) => setNewMediaUrl(e.target.value)}
                    placeholder="Media URL or upload file..."
                    className="border border-white/[0.14] bg-[#0A0A0B] px-3 py-2 text-xs text-[#F5F4F0] md:col-span-4"
                  />
                  <input
                    type="text"
                    value={newMediaCaption}
                    onChange={(e) => setNewMediaCaption(e.target.value)}
                    placeholder="Frame caption (optional)"
                    className="border border-white/[0.14] bg-[#0A0A0B] px-3 py-2 text-xs text-[#F5F4F0] md:col-span-3"
                  />
                  <div className="flex gap-2 md:col-span-2">
                    <button
                      type="button"
                      onClick={() => {
                        if (!newMediaUrl.trim()) return;
                        setForm((prev) => ({
                          ...prev,
                          media: [
                            ...prev.media,
                            {
                              mediaType: newMediaType,
                              mediaUrl: newMediaUrl.trim(),
                              posterUrl: prev.coverImageUrl || null,
                              caption: newMediaCaption.trim() || null,
                              sortOrder: prev.media.length,
                            },
                          ],
                        }));
                        setNewMediaUrl('');
                        setNewMediaCaption('');
                      }}
                      className="flex-1 bg-[#F5F4F0] px-3 py-2 text-xs font-semibold text-[#0A0A0B] cursor-pointer"
                    >
                      Add
                    </button>
                    <label
                      title="Upload MP4, WebM, JPG, PNG, WebP"
                      className="inline-flex items-center justify-center border border-white/[0.16] px-3 py-2 text-xs text-[#F5F4F0] hover:border-[#C8F135] cursor-pointer"
                    >
                      <Upload className="h-3.5 w-3.5" />
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp,video/mp4,video/webm"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            uploadMediaFile(file, (url, mime) => {
                              const detectedType = mime.startsWith('video/')
                                ? newMediaType === 'example_video'
                                  ? 'example_video'
                                  : 'demo_video'
                                : 'example_image';
                              setForm((prev) => ({
                                ...prev,
                                media: [
                                  ...prev.media,
                                  {
                                    mediaType: detectedType,
                                    mediaUrl: url,
                                    posterUrl: prev.coverImageUrl || null,
                                    caption: newMediaCaption.trim() || file.name,
                                    sortOrder: prev.media.length,
                                  },
                                ],
                              }));
                            });
                          }
                        }}
                      />
                    </label>
                  </div>
                </div>

                {form.media.length > 0 && (
                  <div className="divide-y divide-white/[0.06] border border-white/[0.08] bg-[#0A0A0B]">
                    {form.media.map((m, idx) => (
                      <div
                        key={`${m.mediaUrl}-${idx}`}
                        className="flex items-center justify-between gap-4 px-4 py-2.5 text-xs"
                      >
                        <div className="min-w-0">
                          <span className="font-mono text-[#C8F135]">{m.mediaType}</span>
                          <span className="mx-2 text-[#67676E]">·</span>
                          <span className="truncate text-[#F5F4F0]">
                            {m.caption || m.mediaUrl}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            setForm((prev) => ({
                              ...prev,
                              media: prev.media.filter((_, i) => i !== idx),
                            }))
                          }
                          className="text-[#9A9A9E] hover:text-[#F87171] cursor-pointer"
                          aria-label="Remove media item"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-6 border-t border-white/[0.08] pt-5 text-xs text-[#F5F4F0]">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.isFeatured}
                    onChange={(e) =>
                      setForm({ ...form, isFeatured: e.target.checked })
                    }
                    className="accent-[#C8F135]"
                  />
                  <span>Feature on landing page</span>
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.isTrending}
                    onChange={(e) =>
                      setForm({ ...form, isTrending: e.target.checked })
                    }
                    className="accent-[#C8F135]"
                  />
                  <span>Mark as trending</span>
                </label>
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="submit"
                  disabled={savingPrompt}
                  className="rounded-sm bg-[#C8F135] px-6 py-2.5 text-xs font-semibold text-[#0A0A0B] hover:bg-[#D8FA57] disabled:opacity-60 cursor-pointer"
                >
                  {savingPrompt
                    ? 'Saving...'
                    : form.id
                    ? 'Save prompt changes'
                    : 'Create prompt'}
                </button>
                <button
                  type="button"
                  onClick={() => setEditorOpen(false)}
                  className="border border-white/[0.14] px-5 py-2.5 text-xs font-medium text-[#9A9A9E] hover:text-[#F5F4F0] cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </form>
          ) : (
            <div className="overflow-x-auto border border-white/[0.08] bg-[#121215]">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-white/[0.08] text-[#9A9A9E]">
                  <tr>
                    <th className="px-4 py-3 font-medium">Prompt</th>
                    <th className="px-4 py-3 font-medium">Category / Model</th>
                    <th className="px-4 py-3 font-medium">Access</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                    <th className="px-4 py-3 font-medium">Copies</th>
                    <th className="px-4 py-3 font-medium text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06] text-[#F5F4F0]">
                  {data.prompts.map((p) => (
                    <tr key={p.id}>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <img
                            src={p.coverImageUrl}
                            alt={p.title}
                            referrerPolicy="no-referrer"
                            className="h-10 w-14 shrink-0 object-cover border border-white/[0.08]"
                          />
                          <div>
                            <p className="font-medium text-[#F5F4F0]">{p.title}</p>
                            <p className="font-mono text-[11px] text-[#67676E]">
                              /{p.slug}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-[#9A9A9E]">
                        {p.categoryName} · {p.supportedModel}
                      </td>
                      <td className="px-4 py-3 font-medium">
                        <span
                          className={
                            p.accessType === 'pro' ? 'text-[#C8F135]' : 'text-[#F5F4F0]'
                          }
                        >
                          {p.accessType === 'pro' ? 'Pro' : 'Free'}
                        </span>
                      </td>
                      <td className="px-4 py-3 capitalize">
                        <span
                          className={
                            p.status === 'published'
                              ? 'text-[#4ADE80]'
                              : p.status === 'draft'
                              ? 'text-[#FBBF24]'
                              : 'text-[#9A9A9E]'
                          }
                        >
                          {p.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-mono tabular-nums text-[#9A9A9E]">
                        {p.copyCount}
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => openEditPrompt(p)}
                            className="border border-white/[0.14] px-2.5 py-1 text-[11px] text-[#F5F4F0] hover:border-[#C8F135] cursor-pointer"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              handleQuickStatus(
                                p.id,
                                p.status === 'published' ? 'draft' : 'published'
                              )
                            }
                            className="border border-white/[0.14] px-2.5 py-1 text-[11px] text-[#9A9A9E] hover:text-[#F5F4F0] cursor-pointer"
                          >
                            {p.status === 'published' ? 'Unpublish' : 'Publish'}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeletePrompt(p.id)}
                            className="border border-white/[0.14] px-2 py-1 text-[11px] text-[#9A9A9E] hover:text-[#F87171] cursor-pointer"
                            aria-label={`Delete ${p.title}`}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: CATEGORIES */}
      {tab === 'categories' && (
        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
          <form
            onSubmit={handleSaveCategory}
            className="space-y-4 border border-white/[0.08] bg-[#121215] p-6 lg:col-span-4"
          >
            <h2 className="font-display text-lg font-semibold text-[#F5F4F0]">
              {editingCatId ? 'Edit category' : 'Add category'}
            </h2>
            <div>
              <label className="block text-xs text-[#9A9A9E]">Name *</label>
              <input
                type="text"
                required
                value={catName}
                onChange={(e) => setCatName(e.target.value)}
                className="mt-1.5 w-full border border-white/[0.14] bg-[#0A0A0B] px-3 py-2 text-sm text-[#F5F4F0]"
              />
            </div>
            <div>
              <label className="block text-xs text-[#9A9A9E]">Description</label>
              <textarea
                rows={3}
                value={catDesc}
                onChange={(e) => setCatDesc(e.target.value)}
                className="mt-1.5 w-full border border-white/[0.14] bg-[#0A0A0B] px-3 py-2 text-sm text-[#F5F4F0]"
              />
            </div>
            <div className="flex gap-2">
              <button
                type="submit"
                className="rounded-sm bg-[#C8F135] px-4 py-2 text-xs font-semibold text-[#0A0A0B] cursor-pointer"
              >
                {editingCatId ? 'Update' : 'Create'}
              </button>
              {editingCatId && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingCatId(null);
                    setCatName('');
                    setCatDesc('');
                  }}
                  className="border border-white/[0.14] px-4 py-2 text-xs text-[#9A9A9E] cursor-pointer"
                >
                  Cancel
                </button>
              )}
            </div>
          </form>

          <div className="divide-y divide-white/[0.06] border border-white/[0.08] bg-[#121215] lg:col-span-8">
            {data.categories.map((cat) => (
              <div
                key={cat.id}
                className="flex items-center justify-between gap-4 p-4 text-xs"
              >
                <div>
                  <p className="font-display text-base font-semibold text-[#F5F4F0]">
                    {cat.name}{' '}
                    <span className="font-mono text-xs text-[#67676E]">
                      ({cat.promptCount} prompts)
                    </span>
                  </p>
                  <p className="mt-1 text-[#9A9A9E]">{cat.description}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingCatId(cat.id);
                      setCatName(cat.name);
                      setCatDesc(cat.description);
                    }}
                    className="border border-white/[0.14] px-3 py-1.5 text-[#F5F4F0] cursor-pointer"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteCategory(cat)}
                    className="border border-white/[0.14] px-2.5 py-1.5 text-[#9A9A9E] hover:text-[#F87171] cursor-pointer"
                    aria-label={`Delete ${cat.name}`}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: CONFIGURABLE PRICING & LABELS */}
      {tab === 'pricing' && (
        <form
          onSubmit={handleSaveSettings}
          className="mt-8 max-w-2xl space-y-6 border border-white/[0.08] bg-[#121215] p-6 lg:p-8"
        >
          <div>
            <h2 className="font-display text-xl font-semibold text-[#F5F4F0]">
              Configurable pricing & access labels
            </h2>
            <p className="mt-1 text-xs text-[#9A9A9E]">
              Server checkout orders and storefront pricing cards read directly from these
              PostgreSQL settings.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div>
              <label className="block text-xs text-[#9A9A9E]">Free Plan (USD)</label>
              <input
                type="number"
                step="0.1"
                min={0}
                value={pricingForm.pricing_free_usd}
                onChange={(e) =>
                  setPricingForm({
                    ...pricingForm,
                    pricing_free_usd: Number(e.target.value),
                  })
                }
                className="mt-1.5 w-full border border-white/[0.14] bg-[#0A0A0B] px-3 py-2 font-mono text-sm text-[#F5F4F0]"
              />
            </div>
            <div>
              <label className="block text-xs text-[#9A9A9E]">
                Pro Plan Monthly (USD)
              </label>
              <input
                type="number"
                step="0.1"
                min={1}
                value={pricingForm.pricing_pro_monthly_usd}
                onChange={(e) =>
                  setPricingForm({
                    ...pricingForm,
                    pricing_pro_monthly_usd: Number(e.target.value),
                  })
                }
                className="mt-1.5 w-full border border-white/[0.14] bg-[#0A0A0B] px-3 py-2 font-mono text-sm text-[#F5F4F0]"
              />
            </div>
            <div>
              <label className="block text-xs text-[#9A9A9E]">
                One-Day Pro Pass (USD)
              </label>
              <input
                type="number"
                step="0.1"
                min={0.5}
                value={pricingForm.pricing_one_day_pass_usd}
                onChange={(e) =>
                  setPricingForm({
                    ...pricingForm,
                    pricing_one_day_pass_usd: Number(e.target.value),
                  })
                }
                className="mt-1.5 w-full border border-white/[0.14] bg-[#0A0A0B] px-3 py-2 font-mono text-sm text-[#F5F4F0]"
              />
            </div>
            <div>
              <label className="block text-xs text-[#9A9A9E]">
                One-Day Pass Duration (hours)
              </label>
              <input
                type="number"
                min={1}
                max={720}
                value={pricingForm.pricing_one_day_pass_hours}
                onChange={(e) =>
                  setPricingForm({
                    ...pricingForm,
                    pricing_one_day_pass_hours: Number(e.target.value),
                  })
                }
                className="mt-1.5 w-full border border-white/[0.14] bg-[#0A0A0B] px-3 py-2 font-mono text-sm text-[#F5F4F0]"
              />
            </div>
            <div>
              <label className="block text-xs text-[#9A9A9E]">Free label</label>
              <input
                type="text"
                value={pricingForm.label_free}
                onChange={(e) =>
                  setPricingForm({ ...pricingForm, label_free: e.target.value })
                }
                className="mt-1.5 w-full border border-white/[0.14] bg-[#0A0A0B] px-3 py-2 text-sm text-[#F5F4F0]"
              />
            </div>
            <div>
              <label className="block text-xs text-[#9A9A9E]">Pro label</label>
              <input
                type="text"
                value={pricingForm.label_pro}
                onChange={(e) =>
                  setPricingForm({ ...pricingForm, label_pro: e.target.value })
                }
                className="mt-1.5 w-full border border-white/[0.14] bg-[#0A0A0B] px-3 py-2 text-sm text-[#F5F4F0]"
              />
            </div>
          </div>

          <button
            type="submit"
            className="rounded-sm bg-[#C8F135] px-6 py-2.5 text-xs font-semibold text-[#0A0A0B] hover:bg-[#D8FA57] cursor-pointer"
          >
            Save Pricing Settings
          </button>
        </form>
      )}

      {/* TAB 4: BUYERS & SUBSCRIPTIONS */}
      {tab === 'buyers' && (
        <div className="mt-8 space-y-10">
          <div>
            <h2 className="font-display text-xl font-semibold text-[#F5F4F0]">
              Registered accounts
            </h2>
            <div className="mt-4 overflow-x-auto border border-white/[0.08] bg-[#121215]">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-white/[0.08] text-[#9A9A9E]">
                  <tr>
                    <th className="px-4 py-3 font-medium">User</th>
                    <th className="px-4 py-3 font-medium">Role</th>
                    <th className="px-4 py-3 font-medium">Joined</th>
                    <th className="px-4 py-3 font-medium text-right">Role control</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06] text-[#F5F4F0]">
                  {data.users.map((u) => (
                    <tr key={u.id}>
                      <td className="px-4 py-3">
                        <p className="font-medium">{u.displayName || '—'}</p>
                        <p className="text-[#9A9A9E]">{u.email}</p>
                      </td>
                      <td className="px-4 py-3 capitalize">
                        <span
                          className={
                            u.role === 'admin' ? 'text-[#C8F135]' : 'text-[#F5F4F0]'
                          }
                        >
                          {u.role}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-mono tabular-nums text-[#9A9A9E]">
                        {formatDateShort(u.createdAt)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        {u.id !== profile?.id && (
                          <button
                            type="button"
                            onClick={() =>
                              handleRoleToggle(
                                u.id,
                                u.role === 'admin' ? 'buyer' : 'admin'
                              )
                            }
                            className="border border-white/[0.14] px-3 py-1 text-[11px] text-[#9A9A9E] hover:text-[#F5F4F0] cursor-pointer"
                          >
                            Make {u.role === 'admin' ? 'Buyer' : 'Admin'}
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div>
            <h2 className="font-display text-xl font-semibold text-[#F5F4F0]">
              Subscription & One-Day Pass records
            </h2>
            <div className="mt-4 overflow-x-auto border border-white/[0.08] bg-[#121215]">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-white/[0.08] text-[#9A9A9E]">
                  <tr>
                    <th className="px-4 py-3 font-medium">Buyer</th>
                    <th className="px-4 py-3 font-medium">Plan</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                    <th className="px-4 py-3 font-medium">Started</th>
                    <th className="px-4 py-3 font-medium">Expires</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06] text-[#F5F4F0]">
                  {data.subscriptions.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-4 py-6 text-center text-[#9A9A9E]">
                        No subscriptions or passes issued yet.
                      </td>
                    </tr>
                  ) : (
                    data.subscriptions.map((s) => (
                      <tr key={s.id}>
                        <td className="px-4 py-3">{s.email}</td>
                        <td className="px-4 py-3">
                          {s.planType === 'pro_monthly'
                            ? 'Pro Monthly'
                            : 'One-Day Pro Pass'}
                        </td>
                        <td className="px-4 py-3 capitalize">{s.status}</td>
                        <td className="px-4 py-3 font-mono tabular-nums text-[#9A9A9E]">
                          {formatDateTime(s.startedAt)}
                        </td>
                        <td className="px-4 py-3 font-mono tabular-nums text-[#9A9A9E]">
                          {formatDateTime(s.expiresAt)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: PAYMENT TRANSACTIONS */}
      {tab === 'transactions' && (
        <div className="mt-8 overflow-x-auto border border-white/[0.08] bg-[#121215]">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-white/[0.08] text-[#9A9A9E]">
              <tr>
                <th className="px-4 py-3 font-medium">Date</th>
                <th className="px-4 py-3 font-medium">Buyer</th>
                <th className="px-4 py-3 font-medium">Order ID</th>
                <th className="px-4 py-3 font-medium">Payment ID</th>
                <th className="px-4 py-3 font-medium">Amount</th>
                <th className="px-4 py-3 font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06] text-[#F5F4F0]">
              {data.transactions.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-[#9A9A9E]">
                    No Razorpay payment transactions recorded yet.
                  </td>
                </tr>
              ) : (
                data.transactions.map((t) => (
                  <tr key={t.id}>
                    <td className="px-4 py-3 font-mono tabular-nums text-[#9A9A9E]">
                      {formatDateTime(t.createdAt)}
                    </td>
                    <td className="px-4 py-3">{t.email}</td>
                    <td className="px-4 py-3 font-mono text-[#9A9A9E]">
                      {t.providerOrderId}
                    </td>
                    <td className="px-4 py-3 font-mono text-[#9A9A9E]">
                      {t.providerPaymentId || '—'}
                    </td>
                    <td className="px-4 py-3 font-mono tabular-nums">
                      {formatUsd(t.amount)} {t.currency}
                    </td>
                    <td className="px-4 py-3 capitalize">
                      <span
                        className={
                          t.status === 'verified'
                            ? 'text-[#4ADE80]'
                            : t.status === 'failed'
                            ? 'text-[#F87171]'
                            : 'text-[#FBBF24]'
                        }
                      >
                        {t.status}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
