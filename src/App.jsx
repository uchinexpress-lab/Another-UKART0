import React, { useState, useEffect, Suspense } from 'react';
import { Toaster } from "@/components/ui/toaster";
import { QueryClientProvider } from '@tanstack/react-query';
import { queryClientInstance } from '@/lib/query-client';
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
import { AnimatePresence } from 'framer-motion';
import { ThemeProvider } from 'next-themes';
import RiderApp from '@/RiderApp';
import StaffApp from '@/StaffApp';
import RateOrderPrompt from '@/components/reviews/RateOrderPrompt';

function lazy(componentImport) {
  return React.lazy(async () => {
    const alreadyRefreshed = JSON.parse(
      window.sessionStorage.getItem('ukart-page-refreshed') || 'false'
    );
    try {
      const component = await componentImport();
      window.sessionStorage.setItem('ukart-page-refreshed', 'false');
      return component;
    } catch (error) {
      if (!alreadyRefreshed) {
        window.sessionStorage.setItem('ukart-page-refreshed', 'true');
        if ('serviceWorker' in navigator) {
          const regs = await navigator.serviceWorker.getRegistrations();
          await Promise.all(regs.map((r) => r.unregister()));
        }
        if ('caches' in window) {
          const keys = await caches.keys();
          await Promise.all(keys.map((k) => caches.delete(k)));
        }
        window.location.reload();
      }
      throw error;
    }
  });
}

const Admin = lazy(() => import('@/pages/Admin'));
const AdminWalletCredit = lazy(() => import('@/pages/AdminWalletCredit'));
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
const StockUpDashboard = lazy(() => import('@/pages/StockUpDashboard'));
const StockUpNew = lazy(() => import('@/pages/StockUpNew'));
const DeleteAccount = lazy(() => import('@/pages/DeleteAccount'));
const SettingsPage = lazy(() => import('@/pages/Settings'));
const Account = lazy(() => import('@/pages/Account'));
const LiveOrderTracking = lazy(() => import('@/pages/LiveOrderTracking'));
const AdminSetup = lazy(() => import('@/pages/staff/AdminSetup'));

const AuthenticatedApp = () => {
  const { isLoadingAuth, isLoadingPublicSettings, authError, user } = useAuth();
  const location = useLocation();
  const isRiderPath = location.pathname.startsWith('/rider');
  const isStaffPath =
    location.pathname.startsWith('/admin') || location.pathname.startsWith('/staff');

  const [hasLoadedOnce, setHasLoadedOnce] = useState(false);

  useEffect(() => {
    if (!isLoadingPublicSettings && !isLoadingAuth) {
      setHasLoadedOnce(true);
    }
  }, [isLoadingPublicSettings, isLoadingAuth]);

  if (!hasLoadedOnce && (isLoadingPublicSettings || isLoadingAuth)) {
    return (
      <div className="fixed inset-0 flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin"></div>
      </div>
    );
  }

  if (isRiderPath) return <RiderApp />;
  if (isStaffPath) {
    return (
      <StaffThemeProvider>
        <Suspense
          fallback={
            <div className="min-h-screen flex items-center justify-center text-muted-foreground">
              Loading Admin...
            </div>
          }
        >
          <Routes>
            <Route path="/admin/login" element={<StaffApp />} />
            <Route path="/admin/setup" element={<AdminSetup />} />
            <Route
              element={
                <ProtectedRoute
                  unauthenticatedElement={
                    <Navigate
                      to={`/admin/login?returnTo=${encodeURIComponent(
                        location.pathname + location.search
                      )}`}
                      replace
                    />
                  }
                />
              }
            >
              <Route path="/admin" element={<Admin />} />
              <Route path="/admin/wallet-1845" element={<AdminWalletCredit />} />
              <Route path="/admin/*" element={<StaffApp />} />
              <Route path="/staff/*" element={<StaffApp />} />
            </Route>
          </Routes>
        </Suspense>
      </StaffThemeProvider>
    );
  }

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
            <Suspense
              fallback={
                <div className="fixed inset-0 flex items-center justify-center">
                  <div className="w-8 h-8 border-4 border-gray-200 border-t-[#2E7D32] rounded-full animate-spin" />
                </div>
              }
            >
              <Routes>
                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<Register />} />
                <Route path="/auth/callback" element={<OAuthCallback />} />
                <Route path="/forgot-password" element={<ForgotPassword />} />
                <Route path="/reset-password" element={<ResetPassword />} />

                <Route element={<Layout />}>
                  <Route path="/" element={<Home />} />
                  <Route path="/package/:id" element={<PackageDetail />} />
                  <Route path="/packages" element={<Packages />} />
                  <Route path="/stock-up" element={<StockUpDashboard />} />
                  <Route path="/stock-up/new/:id" element={<StockUpNew />} />
                  <Route path="/shop/:slug" element={<Shop />} />
                  <Route path="/categories" element={<Categories />} />
                  <Route path="/category/:id" element={<CategoryProducts />} />
                  <Route path="/search" element={<SearchResults />} />
                  <Route path="/offers" element={<Offers />} />
                  <Route path="/cart" element={<Cart />} />
                  <Route path="/order" element={<Order />} />
                  <Route
                    path="/checkout"
                    element={
                      <GuestGate>
                        <Checkout />
                      </GuestGate>
                    }
                  />
                  <Route path="/payment/callback" element={<PaymentCallback />} />
                  <Route
                    path="/orders/:id/payment-success"
                    element={
                      <GuestGate>
                        <PaymentSuccess />
                      </GuestGate>
                    }
                  />
                  <Route path="/wishlist" element={<Wishlist />} />
                  <Route
                    path="/profile"
                    element={
                      <GuestGate>
                        <Profile />
                      </GuestGate>
                    }
                  />
                  <Route path="/budget/:range" element={<BudgetShop />} />
                  <Route path="/track" element={<OrderTracking />} />
                  <Route path="/track-order/:id" element={<LiveOrderTracking />} />
                  <Route
                    path="/orders"
                    element={
                      <GuestGate>
                        <Orders />
                      </GuestGate>
                    }
                  />
                  <Route
                    path="/orders/:id"
                    element={
                      <GuestGate>
                        <OrderDetail />
                      </GuestGate>
                    }
                  />
                  <Route
                    path="/payment-methods"
                    element={
                      <GuestGate>
                        <PaymentMethods />
                      </GuestGate>
                    }
                  />
                  <Route
                    path="/notifications"
                    element={
                      <GuestGate>
                        <Notifications />
                      </GuestGate>
                    }
                  />
                  <Route path="/support" element={<HelpSupport />} />
                  <Route
                    path="/tickets"
                    element={
                      <GuestGate>
                        <SupportTickets />
                      </GuestGate>
                    }
                  />
                  <Route path="/about" element={<About />} />
                  <Route path="/privacy" element={<Privacy />} />
                  <Route path="/terms" element={<Terms />} />
                  <Route path="/delete-account" element={<DeleteAccount />} />
                  <Route
                    path="/settings"
                    element={
                      <GuestGate>
                        <SettingsPage />
                      </GuestGate>
                    }
                  />
                  <Route
                    path="/account"
                    element={
                      <GuestGate>
                        <Account />
                      </GuestGate>
                    }
                  />
                </Route>
                <Route path="*" element={<PageNotFound />} />
              </Routes>
              <RateOrderPrompt />
            </Suspense>
          </LocationProvider>
        </MealKitProvider>
      </WishlistProvider>
    </CartProvider>
  );
};

function AppShell() {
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
  const isStaffPath =
    location.pathname.startsWith('/admin') || location.pathname.startsWith('/staff');

  useEffect(() => {
    const ref = new URLSearchParams(window.location.search).get('ref');
    if (ref) {
      localStorage.setItem('ukart_ref', ref);
      const url = new URL(window.location.href);
      url.searchParams.delete('ref');
      window.history.replaceState({}, '', url.pathname + url.search);
    }
  }, []);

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
          isRiderPath ? (
            <RiderSplash onDone={finishSplash} />
          ) : (
            <Splash onDone={finishSplash} />
          )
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
  );
}

export default App;
