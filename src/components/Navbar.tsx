import React, { useState } from 'react';
import { Menu, Search, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useRouter } from '../context/RouterContext';

export function Navbar() {
  const { pathname, navigate } = useRouter();
  const { profile, access } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  const handleLink = (to: string) => {
    setMobileOpen(false);
    setSearchOpen(false);
    navigate(to);
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const query = searchTerm.trim();
    setSearchOpen(false);
    setMobileOpen(false);
    navigate(query ? `/explore?q=${encodeURIComponent(query)}` : '/explore');
  };

  const isActive = (prefix: string) =>
    prefix === '/' ? pathname === '/' : pathname.startsWith(prefix);

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-white/[0.08] bg-[#0A0A0B]/92 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-[1400px] items-center justify-between gap-8 px-6 lg:px-10">
          {/* Zone 1: Brand Wordmark (single element, no attached subtitles) */}
          <button
            type="button"
            onClick={() => handleLink('/')}
            className="font-display text-xl font-bold tracking-[-0.03em] text-[#F5F4F0] transition-opacity hover:opacity-85 whitespace-nowrap shrink-0 cursor-pointer"
          >
            Mekyo
          </button>

          {/* Zone 2: Concise single-line navigation links */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-[#9A9A9E]"
          >
            <button
              type="button"
              onClick={() => handleLink('/explore')}
              className={`transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                isActive('/explore')
                  ? 'text-[#F5F4F0]'
                  : 'hover:text-[#F5F4F0]'
              }`}
            >
              Explore
            </button>
            <button
              type="button"
              onClick={() => handleLink('/categories')}
              className={`transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                isActive('/categories')
                  ? 'text-[#F5F4F0]'
                  : 'hover:text-[#F5F4F0]'
              }`}
            >
              Categories
            </button>
            <button
              type="button"
              onClick={() => handleLink('/pricing')}
              className={`transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                isActive('/pricing')
                  ? 'text-[#F5F4F0]'
                  : 'hover:text-[#F5F4F0]'
              }`}
            >
              Pricing
            </button>
            <button
              type="button"
              onClick={() => setSearchOpen((prev) => !prev)}
              className="inline-flex items-center gap-1.5 transition-colors hover:text-[#F5F4F0] whitespace-nowrap shrink-0 cursor-pointer"
              aria-label="Search prompts"
            >
              <Search className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Search</span>
            </button>
            {profile ? (
              <>
                <button
                  type="button"
                  onClick={() => handleLink('/dashboard')}
                  className={`transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive('/dashboard')
                      ? 'text-[#F5F4F0]'
                      : 'hover:text-[#F5F4F0]'
                  }`}
                >
                  Dashboard
                </button>
                {profile.role === 'admin' && (
                  <button
                    type="button"
                    onClick={() => handleLink('/admin')}
                    className={`transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      isActive('/admin')
                        ? 'text-[#C8F135]'
                        : 'hover:text-[#F5F4F0]'
                    }`}
                  >
                    Admin
                  </button>
                )}
              </>
            ) : (
              <button
                type="button"
                onClick={() =>
                  handleLink(`/login?redirect=${encodeURIComponent(pathname)}`)
                }
                className={`transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive('/login')
                    ? 'text-[#F5F4F0]'
                    : 'hover:text-[#F5F4F0]'
                }`}
              >
                Login
              </button>
            )}
          </nav>

          {/* Zone 3: Single primary CTA action */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() =>
                handleLink(access?.hasActiveAccess ? '/dashboard' : '/pricing')
              }
              className="hidden sm:inline-flex items-center justify-center rounded-sm bg-[#C8F135] px-4 py-2 text-xs font-semibold tracking-wide text-[#0A0A0B] transition-colors hover:bg-[#D8FA57] whitespace-nowrap shrink-0 cursor-pointer"
            >
              {access?.activePlan === 'pro_monthly'
                ? 'Pro Active'
                : access?.activePlan === 'one_day_pass'
                ? '24h Pass Active'
                : 'Get Pro'}
            </button>

            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              className="inline-flex h-10 w-10 items-center justify-center border border-white/[0.12] text-[#F5F4F0] md:hidden cursor-pointer"
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileOpen}
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Inline clean search bar reveal */}
        {searchOpen && (
          <div className="border-t border-white/[0.08] bg-[#121215]">
            <form
              onSubmit={handleSearchSubmit}
              className="mx-auto flex max-w-[1400px] items-center gap-3 px-6 py-3 lg:px-10"
            >
              <Search className="h-4 w-4 text-[#9A9A9E] shrink-0" aria-hidden="true" />
              <input
                type="search"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search by visual style, AI model, or use case..."
                autoFocus
                className="w-full bg-transparent text-sm text-[#F5F4F0] placeholder:text-[#67676E] focus:outline-none"
              />
              <button
                type="submit"
                className="rounded-sm bg-[#F5F4F0] px-4 py-1.5 text-xs font-semibold text-[#0A0A0B] hover:bg-white whitespace-nowrap shrink-0 cursor-pointer"
              >
                Search
              </button>
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                className="p-1.5 text-[#9A9A9E] hover:text-[#F5F4F0] cursor-pointer"
                aria-label="Close search"
              >
                <X className="h-4 w-4" />
              </button>
            </form>
          </div>
        )}

        {/* Mobile navigation panel */}
        {mobileOpen && (
          <div className="border-t border-white/[0.08] bg-[#0A0A0B] px-6 py-5 md:hidden">
            <form onSubmit={handleSearchSubmit} className="mb-5 flex items-center gap-2 border border-white/[0.12] bg-[#121215] px-3 py-2">
              <Search className="h-4 w-4 text-[#9A9A9E] shrink-0" />
              <input
                type="search"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search prompts..."
                className="w-full bg-transparent text-sm text-[#F5F4F0] placeholder:text-[#67676E] focus:outline-none"
              />
            </form>
            <div className="flex flex-col gap-3 text-base font-medium text-[#F5F4F0]">
              <button type="button" onClick={() => handleLink('/explore')} className="py-1.5 text-left">
                Explore
              </button>
              <button type="button" onClick={() => handleLink('/categories')} className="py-1.5 text-left">
                Categories
              </button>
              <button type="button" onClick={() => handleLink('/pricing')} className="py-1.5 text-left">
                Pricing
              </button>
              {profile ? (
                <>
                  <button type="button" onClick={() => handleLink('/dashboard')} className="py-1.5 text-left">
                    Dashboard
                  </button>
                  {profile.role === 'admin' && (
                    <button type="button" onClick={() => handleLink('/admin')} className="py-1.5 text-left text-[#C8F135]">
                      Admin Studio
                    </button>
                  )}
                </>
              ) : (
                <button type="button" onClick={() => handleLink('/login')} className="py-1.5 text-left">
                  Login
                </button>
              )}
              <button
                type="button"
                onClick={() => handleLink('/pricing')}
                className="mt-2 w-full rounded-sm bg-[#C8F135] px-4 py-3 text-center text-sm font-semibold text-[#0A0A0B]"
              >
                Get Pro
              </button>
            </div>
          </div>
        )}
      </header>
    </>
  );
}
