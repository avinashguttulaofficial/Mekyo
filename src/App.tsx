import { AuthProvider } from './context/AuthContext';
import { RouterProvider, useRouter } from './context/RouterContext';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { LandingPage } from './pages/LandingPage';
import { MarketplacePage } from './pages/MarketplacePage';
import { PromptDetailPage } from './pages/PromptDetailPage';
import { PricingPage } from './pages/PricingPage';
import { AuthPage } from './pages/AuthPage';
import { BuyerDashboardPage } from './pages/BuyerDashboardPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';

function AppRoutes() {
  const { pathname } = useRouter();

  const renderPage = () => {
    if (pathname === '/' || pathname === '') {
      return <LandingPage />;
    }
    if (pathname === '/explore') {
      return <MarketplacePage />;
    }
    if (pathname === '/categories' || pathname.startsWith('/categories/')) {
      return <MarketplacePage initialCategoriesMode />;
    }
    if (pathname.startsWith('/prompt/')) {
      const slug = decodeURIComponent(pathname.slice('/prompt/'.length));
      return <PromptDetailPage slug={slug} />;
    }
    if (pathname === '/pricing') {
      return <PricingPage />;
    }
    if (pathname === '/login') {
      return <AuthPage mode="login" />;
    }
    if (pathname === '/signup') {
      return <AuthPage mode="signup" />;
    }
    if (pathname === '/forgot-password') {
      return <AuthPage mode="forgot" />;
    }
    if (pathname === '/dashboard') {
      return <BuyerDashboardPage />;
    }
    if (pathname === '/admin') {
      return <AdminDashboardPage />;
    }

    return <LandingPage />;
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#0A0A0B] text-[#F5F4F0]">
      <Navbar />
      <main className="flex-1">{renderPage()}</main>
      <Footer />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <RouterProvider>
        <AppRoutes />
      </RouterProvider>
    </AuthProvider>
  );
}
