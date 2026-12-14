import { useState, useEffect, lazy, Suspense } from 'react';
import { Toaster } from "@/components/ui/toaster"
import { QueryClientProvider } from '@tanstack/react-query'
import { queryClientInstance } from '@/lib/query-client'
import { BrowserRouter as Router, Route, Routes, useLocation, Navigate } from 'react-router-dom';
import PageNotFound from './lib/PageNotFound';
import { AuthProvider, useAuth } from '@/lib/AuthContext';
import UserNotRegisteredError from '@/components/UserNotRegisteredError';
import ScrollToTop from './components/ScrollToTop';
import { CartProvider } from '@/context/CartContext';
import { WishlistProvider } from '@/context/WishlistContext';
import { LocationProvider } from '@/context/LocationContext';
import { MealKitProvider } from '@/context/MealKitContext';
import Layout from '@/components/layout/Layout';
import Splash from '@/components/Splash';
import RiderSplash from '@/components/rider/RiderSplash';
import GuestGate from '@/components/GuestGate';
import ProtectedRoute from '@/components/ProtectedRoute';
import { StaffThemeProvider } from '@/lib/staffTheme.jsx';
const Admin = lazy(() => import('@/pages/Admin'));
import { AnimatePresence } from 'framer-motion';
import { ThemeProvider } from 'next-themes';
const Home = lazy(() => import('@/pages/Home'));
const PackageDetail = lazy(() => import('@/pages/PackageDetail'));
const Packages = lazy(() => import('@/pages/Packages'));
const Categories = lazy(() => import('@/pages/Categories'));
const CategoryProducts = lazy(() => import('@/pages/CategoryProducts'));
const SearchResults = lazy(() => import('@/pages/SearchResults'));
const Offers = lazy(() => import('@/pages/Offers'));
const Cart = lazy(() => import('@/pages/Cart'));
const Checkout = lazy(() => import('@/pages/Checkout'));
const PaymentCallback = lazy(() => import('@/pages/PaymentCallback'));
const PaymentSuccess = lazy(() => import('@/pages/PaymentSuccess'));
const Shop = lazy(() => import('@/pages/Shop'));
const Wishlist = lazy(() => import('@/pages/Wishlist'));
const Profile = lazy(() => import('@/pages/Profile'));
const BudgetShop = lazy(() => import('@/pages/BudgetShop'));
const OrderTracking = lazy(() => import('@/pages/OrderTracking'));

const Login = lazy(() => import('@/pages/Login'));
const Register = lazy(() => import('@/pages/Register'));
const ForgotPassword = lazy(() => import('@/pages/ForgotPassword'));
const ResetPassword = lazy(() => import('@/pages/ResetPassword'));
const OAuthCallback = lazy(() => import('@/pages/OAuthCallback'));
const Orders = lazy(() => import('@/pages/Orders'));
const Order = lazy(() => import('@/pages/Order'));
const OrderDetail = lazy(() => import('@/pages/OrderDetail'));
const PaymentMethods = lazy(() => import('@/pages/PaymentMethods'));
const Notifications = lazy(() => import('@/pages/Notifications'));
const HelpSupport = lazy(() => import('@/pages/HelpSupport'));
const SupportTickets = lazy(() => import('@/pages/SupportTickets'));

const About = lazy(() => import('@/pages/About'));
const Privacy = lazy(() => import('@/pages/Privacy'));
const Terms = lazy(() => import('@/pages/Terms'));
const DeleteAccount = lazy(() => import('@/pages/DeleteAccount'));
const SettingsPage = lazy(() => import('@/pages/Settings'));
const Account = lazy(() => import('@/pages/Account'));
import RiderApp from '@/RiderApp';
import StaffApp from '@/StaffApp';
const LiveOrderTracking = lazy(() => import('@/pages/LiveOrderTracking'));
const AdminSetup = lazy(() => import('@/pages/staff/AdminSetup'));


const AuthenticatedApp = () => {
  const { isLoadingAuth, isLoadingPublicSettings, authError, user } = useAuth();
  const location = useLocation();
  const isRiderPath = location.pathname.startsWith('/rider');
  const isStaffPath =
  location.pathname.startsWith('/admin') || location.pathname.startsWith('/staff');

  if (isLoadingPublicSettings || isLoadingAuth) {
    return (
      <div className="fixed inset-0 flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin"></div>
      </div>
    );
  }

  // Operations stay outside customer layout and onboarding. The named Admin
  // page is an explicit route; subpages use relative routes under the wildcard.
  if (isRiderPath) return <RiderApp />;
  if (isStaffPath) return (
    <StaffThemeProvider>
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center text-muted-foreground">Loading Admin...</div>}>
      <Routes>
        <Route path="/admin/login" element={<StaffApp />} />
        <Route path="/admin/setup" element={<AdminSetup />} />
        <Route element={<ProtectedRoute unauthenticatedElement={<Navigate to={`/admin/login?returnTo=${encodeURIComponent(location.pathname + location.search)}`} replace />} />}>
          <Route path="/admin" element={<Admin />} />
          <Route path="/admin/*" element={<StaffApp />} />
          <Route path="/staff/*" element={<StaffApp />} />
        </Route>
      </Routes>
    </Suspense>
    </StaffThemeProvider>
  );

  // Prevent riders from accessing customer shopping / admin pages.
  // Riders are redirected to their dashboard.
  if (user?.role === 'rider') {
    return <Navigate to="/rider/home" replace />;
  }

  if (authError && authError.type === 'user_not_registered') {
    return <UserNotRegisteredError />;
  }

  return (
    <CartProvider>
    <WishlistProvider>
    <MealKitProvider>
    <LocationProvider>
      <Suspense fallback={<div className="fixed inset-0 flex items-center justify-center"><div className="w-8 h-8 border-4 border-gray-200 border-t-[#2E7D32] rounded-full animate-spin" /></div>}>
      <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/auth/callback" element={<OAuthCallback />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/reset-password" element={<ResetPassword />} />
          {/* Rider app lives at /rider/* — handled by <RiderApp /> above,
              completely separate from the customer routes below. */}
          <Route element={<Layout />}>
              <Route path="/" element={<Home />} />
              <Route path="/package/:id" element={<PackageDetail />} />
              <Route path="/packages" element={<Packages />} />
              <Route path="/shop/:slug" element={<Shop />} />
              <Route path="/categories" element={<Categories />} />
              <Route path="/category/:id" element={<CategoryProducts />} />
              <Route path="/search" element={<SearchResults />} />
              <Route path="/offers" element={<Offers />} />
              <Route path="/cart" element={<Cart />} />
              <Route path="/order" element={<Order />} />
              <Route path="/checkout" element={<GuestGate><Checkout /></GuestGate>} />
              <Route path="/payment/callback" element={<PaymentCallback />} />
              <Route path="/orders/:id/payment-success" element={<GuestGate><PaymentSuccess /></GuestGate>} />
              <Route path="/wishlist" element={<Wishlist />} />
              <Route path="/profile" element={<GuestGate><Profile /></GuestGate>} />
              <Route path="/budget/:range" element={<BudgetShop />} />
              <Route path="/track" element={<OrderTracking />} />
              <Route path="/track-order/:id" element={<LiveOrderTracking />} />

              <Route path="/orders" element={<GuestGate><Orders /></GuestGate>} />
              <Route path="/orders/:id" element={<GuestGate><OrderDetail /></GuestGate>} />
              <Route path="/payment-methods" element={<GuestGate><PaymentMethods /></GuestGate>} />
              <Route path="/notifications" element={<GuestGate><Notifications /></GuestGate>} />
              <Route path="/support" element={<HelpSupport />} />
              <Route path="/tickets" element={<GuestGate><SupportTickets /></GuestGate>} />

              <Route path="/about" element={<About />} />
            <Route path="/privacy" element={<Privacy />} />
<Route path="/terms" element={<Terms />} />
            <Route path="/delete-account" element={<DeleteAccount />} />
              <Route path="/settings" element={<GuestGate><SettingsPage /></GuestGate>} />
              <Route path="/account" element={<GuestGate><Account /></GuestGate>} />
          </Route>
          <Route path="*" element={<PageNotFound />} />
        </Routes>
        </Suspense>
      </LocationProvider>
      </MealKitProvider>
      </WishlistProvider>
    </CartProvider>
  );
};

function AppShell() {
  // The splash covers the first cold open only. Returning to the app in the
  // same session goes straight to the page instead of a loading screen.
  const [showSplash, setShowSplash] = useState(() => {
    try {
      return sessionStorage.getItem('ukart_splash_shown') !== '1';
    } catch {
      return true;
    }
  });
  const finishSplash = () => {
    try {
      sessionStorage.setItem('ukart_splash_shown', '1');
    } catch {}
    setShowSplash(false);
  };
  const location = useLocation();
  const isRiderPath = location.pathname.startsWith('/rider');
  const isStaffPath = location.pathname.startsWith('/admin') || location.pathname.startsWith('/staff');
  useEffect(() => {
    const ref = new URLSearchParams(window.location.search).get('ref');
    if (ref) {
      localStorage.setItem('ukart_ref', ref);
      const url = new URL(window.location.href);
      url.searchParams.delete('ref');
      window.history.replaceState({}, '', url.pathname + url.search);
    }
  }, []);

  // Restore customer app identity when leaving rider routes
  useEffect(() => {
    if (!isRiderPath) {
      document.title = 'Ukart';
      const manifest = document.querySelector('link[rel="manifest"]');
      if (manifest) manifest.setAttribute('href', '/manifest.json');
      const themeColor = document.querySelector('meta[name="theme-color"]');
      if (themeColor) themeColor.setAttribute('content', '#2E7D32');
    }
  }, [isRiderPath]);
  return (
    <>
      <AuthenticatedApp />
      <AnimatePresence>
        {showSplash && !isStaffPath && (
          isRiderPath ? <RiderSplash onDone={finishSplash} /> : <Splash onDone={finishSplash} />
        )}
      </AnimatePresence>
    </>
  );
}

function App() {
  return (
    <AuthProvider>
      <ThemeProvider attribute="class" defaultTheme="light" enableSystem={false}>
        <QueryClientProvider client={queryClientInstance}>
          <Router>
            <ScrollToTop />
            <AppShell />
          </Router>
          <Toaster />
        </QueryClientProvider>
      </ThemeProvider>
    </AuthProvider>
  )
}

export default App
  if (loading) {
    return (
      <div className="flex justify-center p-12">
        <Loader2 className="w-7 h-7 animate-spin text-[#2E7D32]" />
      </div>
    );
  }

  const activePlans = plans.filter((p) => p.status === 'active');
  const completedPlans = plans.filter(
    (p) => p.status === 'completed' || p.status === 'rounded_up'
  );
  const totalCollected = plans.reduce((s, p) => s + Number(p.amount_paid || 0), 0);

  const visiblePlans =
    filter === 'active'
      ? activePlans
      : filter === 'completed'
      ? completedPlans
      : plans;

  return (
    <div className="uk-page space-y-4 pb-12">
      <div className="flex items-center justify-between">
        <Link
          to="/profile"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Profile
        </Link>

        <button
          type="button"
          onClick={handleRunAutoDebit}
          disabled={runningCron}
          className="inline-flex items-center gap-1.5 bg-[#2E7D32] text-white text-xs font-bold px-3 py-1.5 rounded-xl active:scale-95 transition-transform disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${runningCron ? 'animate-spin' : ''}`} />
          {runningCron ? 'Running...' : 'Run Auto-Debit Now'}
        </button>
      </div>

      <div>
        <h1 className="uk-title text-lg">Stock-Up Plans (Pay Small-Small)</h1>
        <p className="text-xs text-muted-foreground">
          Monitor customer installment plans, collected funds, and upcoming deliveries.
        </p>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-3 gap-2">
        <div className="uk-card p-3">
          <p className="text-[10px] font-bold uppercase text-muted-foreground">Active</p>
          <p className="text-lg font-extrabold text-foreground mt-0.5">{activePlans.length}</p>
        </div>
        <div className="uk-card p-3">
          <p className="text-[10px] font-bold uppercase text-muted-foreground">Completed</p>
          <p className="text-lg font-extrabold text-[#2E7D32] mt-0.5">{completedPlans.length}</p>
        </div>
        <div className="uk-card p-3">
          <p className="text-[10px] font-bold uppercase text-muted-foreground">Collected</p>
          <p className="text-sm font-extrabold text-[#2E7D32] mt-1">
            ₦{totalCollected.toLocaleString()}
          </p>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex gap-2">
        {[
          { key: 'active', label: `Active (${activePlans.length})` },
          { key: 'completed', label: `Completed (${completedPlans.length})` },
          { key: 'all', label: `All (${plans.length})` },
        ].map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setFilter(t.key)}
            className={`uk-chip ${filter === t.key ? 'uk-chip-active' : ''}`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Plan Cards */}
      {visiblePlans.length === 0 ? (
        <div className="uk-card p-8 text-center space-y-2">
          <PiggyBank className="w-8 h-8 text-[#2E7D32] mx-auto opacity-70" />
          <p className="text-sm font-bold text-foreground">No plans in this category</p>
        </div>
      ) : (
        <div className="space-y-3">
          {visiblePlans.map((plan) => {
            const target = Number(plan.total_target || 0);
            const paid = Number(plan.amount_paid || 0);
            const pct = target > 0 ? Math.min(100, Math.round((paid / target) * 100)) : 0;
            const isComplete =
              plan.status === 'completed' || plan.status === 'rounded_up' || pct >= 100;

            return (
              <div key={plan.id} className="uk-card p-4 space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs font-extrabold text-foreground truncate">
                      {plan.customer_name || plan.customer_email}
                    </p>
                    <p className="text-[11px] font-semibold text-[#2E7D32] flex items-center gap-1 mt-0.5">
                      <Package className="w-3 h-3 shrink-0" /> {plan.package_name}
                    </p>
                  </div>
                  <span
                    className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full uppercase shrink-0 ${
                      isComplete
                        ? 'bg-green-100 text-[#2E7D32]'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {plan.status === 'rounded_up'
                      ? 'Rounded Up'
                      : isComplete
                      ? 'Completed'
                      : `${pct}%`}
                  </span>
                </div>

                {/* Progress Bar */}
                <div className="space-y-1">
                  <div className="h-2 rounded-full bg-muted overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#2E7D32]"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <div className="flex justify-between text-[11px]">
                    <span className="font-bold text-[#2E7D32]">
                      ₦{paid.toLocaleString()} paid
                    </span>
                    <span className="text-muted-foreground">
                      Target: ₦{target.toLocaleString()} (₦{Number(plan.daily_debit_amount || 0).toLocaleString()}/day)
                    </span>
                  </div>
                </div>

                {/* Delivery & Contact Details */}
                <div className="pt-2 border-t border-border space-y-1 text-[11px] text-muted-foreground">
                  <p className="flex items-center gap-1.5">
                    <Calendar className="w-3 h-3 shrink-0 text-foreground" />
                    <span>
                      Est. Delivery: <strong className="text-foreground">{plan.estimated_delivery_date}</strong> ({plan.delivery_zone === 'mainland' ? 'Mainland' : 'Island'})
                    </span>
                  </p>
                  <p className="flex items-center gap-1.5">
                    <MapPin className="w-3 h-3 shrink-0 text-foreground" />
                    <span className="truncate">
                      {plan.delivery_address} {plan.landmark ? `(${plan.landmark})` : ''}
                    </span>
                  </p>
                  {plan.customer_phone && (
                    <p className="flex items-center gap-1.5">
                      <Phone className="w-3 h-3 shrink-0 text-foreground" />
                      <a href={`tel:${plan.customer_phone}`} className="text-[#2E7D32] font-semibold">
                        {plan.customer_phone}
                      </a>
                    </p>
                  )}
                </div>

                {isComplete && plan.order_id && (
                  <Link
                    to="/admin/orders"
                    className="flex items-center justify-center gap-1.5 text-xs font-bold text-[#2E7D32] bg-[#E8F5E9] py-2 rounded-xl"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" /> View in Manage Orders
                  </Link>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
