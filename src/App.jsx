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
        window.location.reload();
      }
      throw error;
    }
  });
}

const Admin = lazy(() => import('@/pages/Admin'));
import { AnimatePresence } from 'framer-motion';
import { ThemeProvider } from 'next-themes';
const Home = lazy(() => import('@/pages/Home'));
const PackageDetail = lazy(() => import('@/pages/PackageDetail'));
const Packages = lazy(() => import('@/pages/Packages'));
const Categories = lazy(() => import('@/pages/Categories'));
const CategoryProducts = lazy(() => import('@/pages/CategoryProducts'));
const Cart = lazy(() => import('@/pages/Cart'));
const Checkout = lazy(() => import('@/pages/Checkout'));
const Orders = lazy(() => import('@/pages/Orders'));
const OrderDetail = lazy(() => import('@/pages/OrderDetail'));
const PaymentSuccess = lazy(() => import('@/pages/PaymentSuccess'));
const PaymentCallback = lazy(() => import('@/pages/PaymentCallback'));
const Profile = lazy(() => import('@/pages/Profile'));
const Search = lazy(() => import('@/pages/Search'));
const Offers = lazy(() => import('@/pages/Offers'));
const Support = lazy(() => import('@/pages/Support'));
const About = lazy(() => import('@/pages/About'));
const Terms = lazy(() => import('@/pages/Terms'));
const Privacy = lazy(() => import('@/pages/Privacy'));
const Wishlist = lazy(() => import('@/pages/Wishlist'));
const BudgetShop = lazy(() => import('@/pages/BudgetShop'));
const Account = lazy(() => import('@/pages/Account'));
const Notifications = lazy(() => import('@/pages/Notifications'));
const Settings = lazy(() => import('@/pages/Settings'));
const Track = lazy(() => import('@/pages/Track'));
const TrackOrder = lazy(() => import('@/pages/TrackOrder'));
const PaymentMethods = lazy(() => import('@/pages/PaymentMethods'));
const AdminOrders = lazy(() => import('@/pages/AdminOrders'));
const AdminTickets = lazy(() => import('@/pages/AdminTickets'));
const AdminNotificationSettings = lazy(() => import('@/pages/AdminNotificationSettings'));
const AdminStockUp = lazy(() => import('@/pages/AdminStockUp'));
const StockUpDashboard = lazy(() => import('@/pages/StockUpDashboard'));
const StockUpNew = lazy(() => import('@/pages/StockUpNew'));
const TicketChat = lazy(() => import('@/pages/TicketChat'));
const MyTickets = lazy(() => import('@/pages/MyTickets'));
const Login = lazy(() => import('@/pages/Login'));
const Register = lazy(() => import('@/pages/Register'));
const ResetPassword = lazy(() => import('@/pages/ResetPassword'));
const AuthCallback = lazy(() => import('@/pages/AuthCallback'));
const RiderApp = lazy(() => import('@/RiderApp'));
const StaffApp = lazy(() => import('@/StaffApp'));
const StaffLogin = lazy(() => import('@/pages/StaffLogin'));

const isRiderHost =
  typeof window !== 'undefined' &&
  (window.location.hostname === 'https://ukartapp.com' ||
    window.location.hostname.startsWith('rider.'));

const isStaffHost =
  typeof window !== 'undefined' &&
  (window.location.hostname === 'https://ukartapp.com' ||
    window.location.hostname.startsWith('staff.'));

const Fallback = (
  <div className="flex justify-center py-20">
    <div className="w-7 h-7 border-[3px] border-muted border-t-retail rounded-full animate-spin" />
  </div>
);

function RedirectToLogin() {
  const { pathname, search } = useLocation();
  const returnTo = encodeURIComponent(pathname + search);
  return <Navigate to={`/login?return_to=${returnTo}`} replace />;
}

const AuthenticatedApp = () => {
  const { isLoadingAuth, isLoadingPublicSettings, authError } = useAuth();

  if (isLoadingPublicSettings || isLoadingAuth) {
    return (
      <div className="fixed inset-0 flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin"></div>
      </div>
    );
  }

  if (authError) {
    if (authError.type === 'user_not_registered') {
      return <UserNotRegisteredError />;
    } else if (authError.type === 'auth_required') {
      return <RedirectToLogin />;
    }
  }

  return (
    <Suspense fallback={Fallback}>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route path="/auth/callback" element={<AuthCallback />} />
        <Route path="/payment/callback" element={<PaymentCallback />} />
        <Route path="/staff/login" element={<StaffThemeProvider><StaffLogin /></StaffThemeProvider>} />
        <Route path="/staff/*" element={<StaffThemeProvider><StaffApp /></StaffThemeProvider>} />
        <Route path="/rider/*" element={<RiderApp />} />
        <Route path="/admin" element={<ProtectedRoute requireAdmin><Admin /></ProtectedRoute>} />
        <Route path="/admin/orders" element={<ProtectedRoute requireAdmin><AdminOrders /></ProtectedRoute>} />
        <Route path="/admin/tickets" element={<ProtectedRoute requireAdmin><AdminTickets /></ProtectedRoute>} />
        <Route path="/admin/settings" element={<ProtectedRoute requireAdmin><AdminNotificationSettings /></ProtectedRoute>} />
        <Route path="/admin/stock-up" element={<ProtectedRoute requireAdmin><AdminStockUp /></ProtectedRoute>} />
        <Route element={<Layout />}>
          <Route path="/" element={<Home />} />
          <Route path="/package/:id" element={<PackageDetail />} />
          <Route path="/packages" element={<Packages />} />
          <Route path="/stock-up" element={<StockUpDashboard />} />
          <Route path="/stock-up/new/:id" element={<StockUpNew />} />
          <Route path="/categories" element={<Categories />} />
          <Route path="/category/:slug" element={<CategoryProducts />} />
          <Route path="/shop/:slug" element={<CategoryProducts />} />
          <Route path="/cart" element={<Cart />} />
          <Route path="/checkout" element={<Checkout />} />
          <Route path="/order" element={<Orders />} />
          <Route path="/orders" element={<Orders />} />
          <Route path="/orders/:id" element={<OrderDetail />} />
          <Route path="/orders/:id/payment-success" element={<PaymentSuccess />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/search" element={<Search />} />
          <Route path="/offers" element={<Offers />} />
          <Route path="/support" element={<Support />} />
          <Route path="/tickets" element={<MyTickets />} />
          <Route path="/tickets/:id" element={<TicketChat />} />
          <Route path="/about" element={<About />} />
          <Route path="/terms" element={<Terms />} />
          <Route path="/privacy" element={<Privacy />} />
          <Route path="/wishlist" element={<Wishlist />} />
          <Route path="/budget/:slug" element={<BudgetShop />} />
          <Route path="/account" element={<Account />} />
          <Route path="/notifications" element={<Notifications />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="/track" element={<Track />} />
          <Route path="/track-order/:id" element={<TrackOrder />} />
          <Route path="/payment-methods" element={<PaymentMethods />} />
        </Route>
        <Route path="*" element={<PageNotFound />} />
      </Routes>
    </Suspense>
  );
};
function App() {
  const [showSplash, setShowSplash] = useState(
    () => !isStaffHost && !sessionStorage.getItem('ukart_splash_seen')
  );
  const handleSplashFinish = () => {
    sessionStorage.setItem('ukart_splash_seen', '1');
    setShowSplash(false);
  };

  if (isStaffHost) {
    return (
      <ThemeProvider attribute="class" defaultTheme="system" enableSystem storageKey="ukart_theme">
        <AuthProvider>
          <QueryClientProvider client={queryClientInstance}>
            <StaffThemeProvider>
              <Router>
                <ScrollToTop />
                <Suspense fallback={Fallback}>
                  <Routes>
                    <Route path="/login" element={<StaffLogin />} />
                    <Route path="*" element={<StaffApp />} />
                  </Routes>
                </Suspense>
              </Router>
            </StaffThemeProvider>
            <Toaster />
          </QueryClientProvider>
        </AuthProvider>
      </ThemeProvider>
    );
  }

  return (
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem storageKey="ukart_theme">
      <AuthProvider>
        <QueryClientProvider client={queryClientInstance}>
          <LocationProvider>
            <CartProvider>
              <WishlistProvider>
                <MealKitProvider>
                  <Router>
                    <ScrollToTop />
                    <GuestGate>
                      {isRiderHost ? (
                        <Suspense fallback={Fallback}>
                          <Routes>
                            <Route path="*" element={<RiderApp />} />
                          </Routes>
                        </Suspense>
                      ) : (
                        <AuthenticatedApp />
                      )}
                    </GuestGate>
                    <AnimatePresence>
                      {showSplash &&
                        (isRiderHost ? (
                          <RiderSplash key="rider-splash" onFinish={handleSplashFinish} />
                        ) : (
                          <Splash key="splash" onFinish={handleSplashFinish} />
                        ))}
                    </AnimatePresence>
                  </Router>
                </MealKitProvider>
              </WishlistProvider>
            </CartProvider>
          </LocationProvider>
          <Toaster />
        </QueryClientProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
