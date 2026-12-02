import { useRouter } from '../context/RouterContext';

export function Footer() {
  const { navigate } = useRouter();

  return (
    <footer className="border-t border-white/[0.08] bg-[#0A0A0B]">
      <div className="mx-auto max-w-[1400px] px-6 py-16 lg:px-10">
        <div className="grid grid-cols-1 gap-12 md:grid-cols-12">
          <div className="md:col-span-5">
            <button
              type="button"
              onClick={() => navigate('/')}
              className="font-display text-2xl font-bold tracking-[-0.03em] text-[#F5F4F0] cursor-pointer"
            >
              Mekyo
            </button>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-[#9A9A9E]">
              Premium AI prompts with real results. Watch what it creates, inspect the
              output, and unlock how it was made.
            </p>
          </div>

          <div className="md:col-span-2">
            <h3 className="text-xs font-semibold tracking-wider text-[#F5F4F0]">
              Marketplace
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-[#9A9A9E]">
              <li>
                <button
                  type="button"
                  onClick={() => navigate('/explore')}
                  className="hover:text-[#F5F4F0] transition-colors cursor-pointer"
                >
                  Explore Prompts
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('/categories')}
                  className="hover:text-[#F5F4F0] transition-colors cursor-pointer"
                >
                  Categories
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('/explore?access=free')}
                  className="hover:text-[#F5F4F0] transition-colors cursor-pointer"
                >
                  Free Prompts
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('/explore?access=pro')}
                  className="hover:text-[#F5F4F0] transition-colors cursor-pointer"
                >
                  Pro Vault
                </button>
              </li>
            </ul>
          </div>

          <div className="md:col-span-2">
            <h3 className="text-xs font-semibold tracking-wider text-[#F5F4F0]">
              Access Plans
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-[#9A9A9E]">
              <li>
                <button
                  type="button"
                  onClick={() => navigate('/pricing')}
                  className="hover:text-[#F5F4F0] transition-colors cursor-pointer"
                >
                  Pricing Overview
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('/pricing')}
                  className="hover:text-[#F5F4F0] transition-colors cursor-pointer"
                >
                  Pro Monthly ($49)
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('/pricing')}
                  className="hover:text-[#F5F4F0] transition-colors cursor-pointer"
                >
                  One-Day Pro Pass ($9.9)
                </button>
              </li>
            </ul>
          </div>

          <div className="md:col-span-3">
            <h3 className="text-xs font-semibold tracking-wider text-[#F5F4F0]">
              Account
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-[#9A9A9E]">
              <li>
                <button
                  type="button"
                  onClick={() => navigate('/dashboard')}
                  className="hover:text-[#F5F4F0] transition-colors cursor-pointer"
                >
                  Member Dashboard
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('/login')}
                  className="hover:text-[#F5F4F0] transition-colors cursor-pointer"
                >
                  Sign In
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('/signup')}
                  className="hover:text-[#F5F4F0] transition-colors cursor-pointer"
                >
                  Create Free Account
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-14 flex flex-col items-start justify-between gap-4 border-t border-white/[0.08] pt-8 text-xs text-[#67676E] sm:flex-row sm:items-center">
          <p>© {new Date().getFullYear()} Mekyo. All rights reserved.</p>
          <p>Curated AI prompt library · Instant server-verified access</p>
        </div>
      </div>
    </footer>
  );
}
