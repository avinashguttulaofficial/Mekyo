import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  Bookmark,
  CheckCircle2,
  Clock,
  CreditCard,
  KeyRound,
  LogOut,
  Settings,
  User as UserIcon,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useRouter } from '../context/RouterContext';
import {
  apiFetch,
  formatDateShort,
  formatDateTime,
  formatUsd,
} from '../lib/api';
import { BuyerDashboardPayload } from '../types/mekyo';

type DashboardTab =
  | 'overview'
  | 'unlocked'
  | 'favorites'
  | 'subscription'
  | 'purchases'
  | 'profile';

function formatRemainingServerWindow(expiresAtIso: string, serverNowIso: string): string {
  const diffMs = new Date(expiresAtIso).getTime() - new Date(serverNowIso).getTime();
  if (diffMs <= 0) return 'Expired';
  const totalMinutes = Math.floor(diffMs / 60000);
  const days = Math.floor(totalMinutes / (60 * 24));
  const hours = Math.floor((totalMinutes % (60 * 24)) / 60);
  const minutes = totalMinutes % 60;
  if (days > 0) return `${days}d ${hours}h remaining`;
  return `${hours}h ${minutes}m remaining`;
}

export function BuyerDashboardPage() {
  const { profile, loading: authLoading, getToken, signOut, refreshSession } = useAuth();
  const { navigate } = useRouter();

  const [tab, setTab] = useState<DashboardTab>('overview');
  const [data, setData] = useState<BuyerDashboardPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [displayName, setDisplayName] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const token = await getToken();
      if (!token) return;
      const payload = await apiFetch<BuyerDashboardPayload>('/api/dashboard', { token });
      setData(payload);
      setDisplayName(payload.profile?.displayName || profile?.displayName || '');
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to load your dashboard right now.'
      );
    } finally {
      setLoading(false);
    }
  }, [getToken]);

  useEffect(() => {
    if (!authLoading && !profile) {
      navigate('/login?redirect=/dashboard', { replace: true });
      return;
    }
    if (profile) {
      loadDashboard();
    }
  }, [authLoading, profile, navigate, loadDashboard]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    setNotice(null);
    try {
      const token = await getToken();
      await apiFetch('/api/me', {
        method: 'PATCH',
        token,
        body: { displayName },
      });
      await refreshSession();
      await loadDashboard();
      setNotice({ type: 'success', text: 'Profile updated successfully.' });
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to update profile.',
      });
    } finally {
      setSavingProfile(false);
    }
  };

  const handleCancelPro = async () => {
    setCancelling(true);
    setNotice(null);
    try {
      const token = await getToken();
      const res = await apiFetch<{ message: string }>('/api/subscriptions/cancel', {
        method: 'POST',
        token,
      });
      await refreshSession();
      await loadDashboard();
      setNotice({ type: 'success', text: res.message });
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to cancel subscription.',
      });
    } finally {
      setCancelling(false);
    }
  };

  const handleRemoveFavorite = async (promptId: number) => {
    try {
      const token = await getToken();
      await apiFetch(`/api/favorites/${promptId}`, { method: 'POST', token });
      setData((prev) =>
        prev
          ? {
            ...prev,
            favorites: prev.favorites.filter((f) => f.id !== promptId),
          }
          : null
      );
    } catch (err) {
      console.error('Failed to remove favorite:', err);
    }
  };

  const handleLogout = async () => {
    await signOut();
    navigate('/');
  };

  if (authLoading || loading) {
    return (
      <div className="mx-auto max-w-[1400px] px-6 py-14 lg:px-10">
        <div className="h-8 w-56 animate-pulse bg-[#18181C]" />
        <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
          <div className="h-32 animate-pulse bg-[#141418]" />
          <div className="h-32 animate-pulse bg-[#141418]" />
          <div className="h-32 animate-pulse bg-[#141418]" />
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="mx-auto max-w-[1400px] px-6 py-20 text-center lg:px-10">
        <p className="text-sm text-[#F87171]">{error || 'Dashboard unavailable.'}</p>
        <button
          type="button"
          onClick={loadDashboard}
          className="mt-4 rounded-sm bg-[#F5F4F0] px-4 py-2 text-xs font-semibold text-[#0A0A0B] cursor-pointer"
        >
          Retry
        </button>
      </div>
    );
  }

  const { access } = data;
  const activeSub = access.activeSubscription;
  const expiredPass = access.expiredOneDayPass;

  const navItems: Array<{ id: DashboardTab; label: string; icon: React.ReactNode }> = [
    { id: 'overview', label: 'Overview', icon: <UserIcon className="h-4 w-4" /> },
    { id: 'unlocked', label: 'Unlocked Prompts', icon: <KeyRound className="h-4 w-4" /> },
    { id: 'favorites', label: 'Favorites', icon: <Bookmark className="h-4 w-4" /> },
    {
      id: 'subscription',
      label: 'Plan & Pass',
      icon: <Clock className="h-4 w-4" />,
    },
    {
      id: 'purchases',
      label: 'Purchase History',
      icon: <CreditCard className="h-4 w-4" />,
    },
    { id: 'profile', label: 'Profile Settings', icon: <Settings className="h-4 w-4" /> },
  ];

  return (
    <div className="mx-auto max-w-[1400px] px-6 py-12 lg:px-10">
      <div className="flex flex-col items-start justify-between gap-4 border-b border-white/[0.08] pb-8 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-medium text-[#9A9A9E]">Member Dashboard</p>
          <h1 className="mt-2 font-display text-3xl font-bold tracking-[-0.025em] text-[#F5F4F0] sm:text-4xl">
            {data.profile?.displayName || data.profile?.email || profile?.displayName || profile?.email || 'Creator'}
          </h1>
          <p className="mt-1 text-xs text-[#9A9A9E]">{data.profile?.email || profile?.email}</p>
        </div>
        <div className="flex items-center gap-3">
          {(data.profile?.role === 'admin' || profile?.role === 'admin') && (
            <button
              type="button"
              onClick={() => navigate('/admin')}
              className="rounded-sm border border-[#C8F135]/40 px-4 py-2 text-xs font-semibold text-[#C8F135] hover:bg-[#C8F135]/10 cursor-pointer"
            >
              Open Admin Studio
            </button>
          )}
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-2 border border-white/[0.12] px-4 py-2 text-xs font-medium text-[#9A9A9E] hover:border-white/30 hover:text-[#F5F4F0] cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Sign out</span>
          </button>
        </div>
      </div>

      {notice && (
        <div
          role="status"
          className={`mt-6 flex items-center gap-2.5 border p-4 text-xs ${notice.type === 'success'
              ? 'border-[#4ADE80]/30 bg-[#4ADE80]/[0.06] text-[#F5F4F0]'
              : 'border-[#F87171]/35 bg-[#F87171]/[0.06] text-[#F5F4F0]'
            }`}
        >
          {notice.type === 'success' ? (
            <CheckCircle2 className="h-4 w-4 text-[#4ADE80]" />
          ) : (
            <AlertCircle className="h-4 w-4 text-[#F87171]" />
          )}
          <span>{notice.text}</span>
        </div>
      )}

      <div className="mt-8 grid grid-cols-1 gap-10 lg:grid-cols-12">
        {/* Sidebar Nav */}
        <aside className="lg:col-span-3">
          <nav className="flex flex-row gap-1 overflow-x-auto pb-2 lg:flex-col lg:pb-0">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`flex items-center gap-3 px-4 py-2.5 text-left text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${tab === item.id
                    ? 'bg-[#18181C] text-[#F5F4F0]'
                    : 'text-[#9A9A9E] hover:bg-[#121215] hover:text-[#F5F4F0]'
                  }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            ))}
          </nav>
        </aside>

        {/* Main Content Area */}
        <div className="lg:col-span-9">
          {tab === 'overview' && (
            <div className="space-y-8">
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
                <div className="border border-white/[0.08] bg-[#121215] p-6">
                  <p className="text-xs text-[#9A9A9E]">Current access</p>
                  <p className="mt-2 font-display text-2xl font-semibold text-[#F5F4F0]">
                    {access.activePlan === 'pro_monthly'
                      ? 'Pro Plan'
                      : access.activePlan === 'one_day_pass'
                        ? 'One-Day Pro Pass'
                        : access.activePlan === 'admin'
                          ? 'Admin Access'
                          : 'Free Plan'}
                  </p>
                  <p className="mt-2 text-xs text-[#C8F135]">
                    {activeSub
                      ? formatRemainingServerWindow(activeSub.expiresAt, access.serverNow)
                      : access.activePlan === 'admin'
                        ? 'Full vault access'
                        : 'Upgrade anytime for Pro vault'}
                  </p>
                </div>

                <div className="border border-white/[0.08] bg-[#121215] p-6">
                  <p className="text-xs text-[#9A9A9E]">Unlocked prompts</p>
                  <p className="mt-2 font-display text-2xl font-semibold tabular-nums text-[#F5F4F0]">
                    {data.unlockedPrompts.length}
                  </p>
                  <p className="mt-2 text-xs text-[#9A9A9E]">Ready to copy now</p>
                </div>

                <div className="border border-white/[0.08] bg-[#121215] p-6">
                  <p className="text-xs text-[#9A9A9E]">Saved favorites</p>
                  <p className="mt-2 font-display text-2xl font-semibold tabular-nums text-[#F5F4F0]">
                    {data.favorites.length}
                  </p>
                  <p className="mt-2 text-xs text-[#9A9A9E]">Bookmarked in library</p>
                </div>
              </div>

              {/* Server-verified One-Day Pass / Pro Window Details */}
              {activeSub ? (
                <div className="border border-[#C8F135]/35 bg-[#141512] p-6">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <p className="text-xs font-semibold text-[#C8F135]">
                        {activeSub.planType === 'one_day_pass'
                          ? 'Active 24-Hour One-Day Pass'
                          : activeSub.status === 'cancelled'
                            ? 'Pro Subscription (Cancels at period end)'
                            : 'Active Pro Subscription'}
                      </p>
                      <p className="mt-1 font-display text-xl font-semibold text-[#F5F4F0]">
                        {formatRemainingServerWindow(
                          activeSub.expiresAt,
                          access.serverNow
                        )}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => navigate('/explore')}
                      className="rounded-sm bg-[#C8F135] px-4 py-2 text-xs font-semibold text-[#0A0A0B] hover:bg-[#D8FA57] cursor-pointer"
                    >
                      Explore Pro Vault
                    </button>
                  </div>
                  <dl className="mt-5 grid grid-cols-1 gap-4 border-t border-white/[0.08] pt-4 text-xs sm:grid-cols-3">
                    <div>
                      <dt className="text-[#9A9A9E]">Activated (server time)</dt>
                      <dd className="mt-1 font-mono tabular-nums text-[#F5F4F0]">
                        {formatDateTime(activeSub.startedAt)}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[#9A9A9E]">Expires (server time)</dt>
                      <dd className="mt-1 font-mono tabular-nums text-[#F5F4F0]">
                        {formatDateTime(activeSub.expiresAt)}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[#9A9A9E]">Automatic renewal</dt>
                      <dd className="mt-1 font-medium text-[#F5F4F0]">
                        {activeSub.autoRenew ? 'Enabled' : 'Disabled'}
                      </dd>
                    </div>
                  </dl>
                </div>
              ) : expiredPass ? (
                <div className="border border-[#FBBF24]/30 bg-[#121215] p-6">
                  <p className="text-sm font-semibold text-[#F5F4F0]">
                    Your previous One-Day Pass has expired
                  </p>
                  <p className="mt-1 text-xs text-[#9A9A9E]">
                    Activated {formatDateTime(expiredPass.startedAt)} · Expired{' '}
                    {formatDateTime(expiredPass.expiresAt)}.
                  </p>
                  <button
                    type="button"
                    onClick={() => navigate('/pricing')}
                    className="mt-4 rounded-sm bg-[#C8F135] px-4 py-2 text-xs font-semibold text-[#0A0A0B] cursor-pointer"
                  >
                    Unlock Again
                  </button>
                </div>
              ) : (
                <div className="flex flex-col items-start justify-between gap-4 border border-white/[0.08] bg-[#121215] p-6 sm:flex-row sm:items-center">
                  <div>
                    <p className="font-display text-lg font-semibold text-[#F5F4F0]">
                      Unlock the complete Pro vault
                    </p>
                    <p className="mt-1 text-xs text-[#9A9A9E]">
                      Get instant access with Pro ($49/month) or a one-time 24-hour pass ($9.9).
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate('/pricing')}
                    className="rounded-sm bg-[#C8F135] px-5 py-2.5 text-xs font-semibold text-[#0A0A0B] whitespace-nowrap cursor-pointer"
                  >
                    View Plans
                  </button>
                </div>
              )}
            </div>
          )}

          {tab === 'unlocked' && (
            <div className="space-y-4">
              <h2 className="font-display text-2xl font-semibold text-[#F5F4F0]">
                My unlocked prompts
              </h2>
              {data.unlockedPrompts.length === 0 ? (
                <p className="text-sm text-[#9A9A9E]">No unlocked prompts yet.</p>
              ) : (
                <div className="divide-y divide-white/[0.08] border border-white/[0.08] bg-[#121215]">
                  {data.unlockedPrompts.map((item) => (
                    <div
                      key={item.id}
                      className="flex flex-col items-start justify-between gap-4 p-4 sm:flex-row sm:items-center"
                    >
                      <div className="flex items-center gap-4 min-w-0">
                        <img
                          src={item.coverImageUrl}
                          alt={item.title}
                          referrerPolicy="no-referrer"
                          className="h-14 w-20 shrink-0 object-cover border border-white/[0.08]"
                        />
                        <div className="min-w-0">
                          <p className="truncate font-display text-base font-semibold text-[#F5F4F0]">
                            {item.title}
                          </p>
                          <p className="text-xs text-[#9A9A9E]">
                            {item.categoryName} · {item.supportedModel} ·{' '}
                            <span
                              className={
                                item.accessType === 'pro'
                                  ? 'text-[#C8F135]'
                                  : 'text-[#F5F4F0]'
                              }
                            >
                              {item.accessType === 'pro' ? 'Pro' : 'Free'}
                            </span>
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => navigate(`/prompt/${item.slug}`)}
                        className="rounded-sm border border-white/[0.16] px-4 py-2 text-xs font-semibold text-[#F5F4F0] hover:border-[#C8F135] hover:text-[#C8F135] whitespace-nowrap cursor-pointer"
                      >
                        Open & Copy
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === 'favorites' && (
            <div className="space-y-4">
              <h2 className="font-display text-2xl font-semibold text-[#F5F4F0]">
                Saved favorites
              </h2>
              {data.favorites.length === 0 ? (
                <div className="border border-white/[0.08] bg-[#121215] p-10 text-center">
                  <p className="text-sm text-[#9A9A9E]">
                    You haven&apos;t bookmarked any prompts yet.
                  </p>
                  <button
                    type="button"
                    onClick={() => navigate('/explore')}
                    className="mt-4 rounded-sm bg-[#C8F135] px-4 py-2 text-xs font-semibold text-[#0A0A0B] cursor-pointer"
                  >
                    Browse Marketplace
                  </button>
                </div>
              ) : (
                <div className="divide-y divide-white/[0.08] border border-white/[0.08] bg-[#121215]">
                  {data.favorites.map((item) => (
                    <div
                      key={item.id}
                      className="flex flex-col items-start justify-between gap-4 p-4 sm:flex-row sm:items-center"
                    >
                      <div className="flex items-center gap-4 min-w-0">
                        <img
                          src={item.coverImageUrl}
                          alt={item.title}
                          referrerPolicy="no-referrer"
                          className="h-14 w-20 shrink-0 object-cover border border-white/[0.08]"
                        />
                        <div className="min-w-0">
                          <button
                            type="button"
                            onClick={() => navigate(`/prompt/${item.slug}`)}
                            className="truncate font-display text-base font-semibold text-[#F5F4F0] hover:underline text-left cursor-pointer"
                          >
                            {item.title}
                          </button>
                          <p className="text-xs text-[#9A9A9E]">
                            {item.categoryName} · {item.supportedModel} · Saved{' '}
                            {formatDateShort(item.savedAt)}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => navigate(`/prompt/${item.slug}`)}
                          className="rounded-sm bg-[#F5F4F0] px-3.5 py-2 text-xs font-semibold text-[#0A0A0B] cursor-pointer"
                        >
                          View
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRemoveFavorite(item.id)}
                          className="border border-white/[0.12] px-3.5 py-2 text-xs text-[#9A9A9E] hover:text-[#F87171] cursor-pointer"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === 'subscription' && (
            <div className="space-y-6">
              <h2 className="font-display text-2xl font-semibold text-[#F5F4F0]">
                Subscription & One-Day Pass status
              </h2>

              {data.subscriptions.length === 0 ? (
                <div className="border border-white/[0.08] bg-[#121215] p-8">
                  <p className="text-sm text-[#9A9A9E]">
                    You are currently on the Free Plan ($0). No active subscriptions or passes
                    found.
                  </p>
                  <button
                    type="button"
                    onClick={() => navigate('/pricing')}
                    className="mt-5 rounded-sm bg-[#C8F135] px-5 py-2.5 text-xs font-semibold text-[#0A0A0B] cursor-pointer"
                  >
                    Compare Plans
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  {data.subscriptions.map((sub) => {
                    const isExpired =
                      new Date(sub.expiresAt).getTime() <=
                      new Date(access.serverNow).getTime();
                    return (
                      <div
                        key={sub.id}
                        className="border border-white/[0.08] bg-[#121215] p-6"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-4">
                          <div>
                            <p className="font-display text-lg font-semibold text-[#F5F4F0]">
                              {sub.planType === 'pro_monthly'
                                ? 'Pro Monthly Plan'
                                : 'One-Day Pro Pass (24 Hours)'}
                            </p>
                            <p className="mt-1 text-xs text-[#9A9A9E]">
                              Status:{' '}
                              <span
                                className={
                                  isExpired
                                    ? 'text-[#9A9A9E]'
                                    : sub.status === 'cancelled'
                                      ? 'text-[#FBBF24]'
                                      : 'text-[#4ADE80]'
                                }
                              >
                                {isExpired
                                  ? 'Expired'
                                  : sub.status === 'cancelled'
                                    ? 'Cancelled (active until period end)'
                                    : 'Active'}
                              </span>
                            </p>
                          </div>

                          {sub.planType === 'pro_monthly' &&
                            sub.status === 'active' &&
                            !isExpired && (
                              <button
                                type="button"
                                disabled={cancelling}
                                onClick={handleCancelPro}
                                className="border border-[#F87171]/40 px-4 py-2 text-xs font-medium text-[#F87171] hover:bg-[#F87171]/10 disabled:opacity-50 cursor-pointer"
                              >
                                {cancelling ? 'Cancelling...' : 'Cancel Subscription'}
                              </button>
                            )}
                        </div>

                        <dl className="mt-4 grid grid-cols-1 gap-4 border-t border-white/[0.08] pt-4 text-xs sm:grid-cols-3">
                          <div>
                            <dt className="text-[#67676E]">Activation time</dt>
                            <dd className="mt-1 font-mono tabular-nums text-[#F5F4F0]">
                              {formatDateTime(sub.startedAt)}
                            </dd>
                          </div>
                          <div>
                            <dt className="text-[#67676E]">Expiration time</dt>
                            <dd className="mt-1 font-mono tabular-nums text-[#F5F4F0]">
                              {formatDateTime(sub.expiresAt)}
                            </dd>
                          </div>
                          <div>
                            <dt className="text-[#67676E]">Remaining</dt>
                            <dd className="mt-1 font-mono tabular-nums text-[#C8F135]">
                              {formatRemainingServerWindow(sub.expiresAt, access.serverNow)}
                            </dd>
                          </div>
                        </dl>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {tab === 'purchases' && (
            <div className="space-y-4">
              <h2 className="font-display text-2xl font-semibold text-[#F5F4F0]">
                Purchase history
              </h2>
              {data.purchases.length === 0 ? (
                <div className="border border-white/[0.08] bg-[#121215] p-8 text-sm text-[#9A9A9E]">
                  No purchases recorded yet.
                </div>
              ) : (
                <div className="overflow-x-auto border border-white/[0.08] bg-[#121215]">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-white/[0.08] text-[#9A9A9E]">
                      <tr>
                        <th className="px-4 py-3 font-medium">Date</th>
                        <th className="px-4 py-3 font-medium">Product</th>
                        <th className="px-4 py-3 font-medium">Reference</th>
                        <th className="px-4 py-3 font-medium">Amount</th>
                        <th className="px-4 py-3 font-medium">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/[0.06] text-[#F5F4F0]">
                      {data.purchases.map((p) => (
                        <tr key={p.id}>
                          <td className="px-4 py-3 font-mono tabular-nums text-[#9A9A9E]">
                            {formatDateShort(p.createdAt)}
                          </td>
                          <td className="px-4 py-3 font-medium">
                            {p.productType === 'pro_monthly'
                              ? 'Pro Monthly'
                              : 'One-Day Pro Pass'}
                          </td>
                          <td className="px-4 py-3 font-mono text-[#9A9A9E]">
                            {p.paymentReference || p.productReference}
                          </td>
                          <td className="px-4 py-3 font-mono tabular-nums">
                            {formatUsd(p.amount)} {p.currency}
                          </td>
                          <td className="px-4 py-3 capitalize">
                            <span
                              className={
                                p.status === 'paid'
                                  ? 'text-[#4ADE80]'
                                  : p.status === 'failed'
                                    ? 'text-[#F87171]'
                                    : 'text-[#FBBF24]'
                              }
                            >
                              {p.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {tab === 'profile' && (
            <div className="max-w-lg space-y-6">
              <h2 className="font-display text-2xl font-semibold text-[#F5F4F0]">
                Profile settings
              </h2>
              <form
                onSubmit={handleSaveProfile}
                className="space-y-5 border border-white/[0.08] bg-[#121215] p-6"
              >
                <div>
                  <label
                    htmlFor="profile-email"
                    className="block text-xs font-medium text-[#9A9A9E]"
                  >
                    Account email
                  </label>
                  <input
                    id="profile-email"
                    type="email"
                    value={data.profile?.email || profile?.email || ''}
                    disabled
                    className="mt-2 w-full border border-white/[0.08] bg-[#0A0A0B] px-3.5 py-2.5 text-sm text-[#67676E]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="profile-name"
                    className="block text-xs font-medium text-[#9A9A9E]"
                  >
                    Display name
                  </label>
                  <input
                    id="profile-name"
                    type="text"
                    required
                    maxLength={80}
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    className="mt-2 w-full border border-white/[0.14] bg-[#0A0A0B] px-3.5 py-2.5 text-sm text-[#F5F4F0] focus:border-[#C8F135] focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  disabled={savingProfile}
                  className="rounded-sm bg-[#C8F135] px-5 py-2.5 text-xs font-semibold text-[#0A0A0B] hover:bg-[#D8FA57] disabled:opacity-60 cursor-pointer"
                >
                  {savingProfile ? 'Saving...' : 'Save changes'}
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
