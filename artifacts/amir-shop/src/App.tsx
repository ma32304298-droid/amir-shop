import { lazy, Suspense, useEffect } from 'react';
import { Route, Switch, Router as WouterRouter, useLocation } from 'wouter';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'sonner';

import { Shell } from '@/components/shell';
import Home from '@/pages/home';
const GameDetail = lazy(() => import('@/pages/game-detail'));
const GamesPage = lazy(() => import('@/pages/games'));
const OrderForm = lazy(() => import('@/pages/order-form'));
const CatalogPage = lazy(() => import('@/pages/catalog'));
const CatalogOrderForm = lazy(() => import('@/pages/catalog-order-form'));
const MyOrders = lazy(() => import('@/pages/my-orders'));
const OrderDetails = lazy(() => import('@/pages/order-details'));
const AdminLogin = lazy(() => import('@/pages/admin/login'));
const AdminDashboard = lazy(() => import('@/pages/admin/dashboard'));
const AdminGames = lazy(() => import('@/pages/admin/games'));
const AdminPackages = lazy(() => import('@/pages/admin/packages'));
const AdminCatalog = lazy(() => import('@/pages/admin/catalog'));
const AdminPriceDraftReview = lazy(() => import('@/pages/admin/price-draft-review'));
const AdminOrders = lazy(() => import('@/pages/admin/orders'));
const NotFound = lazy(() => import('@/pages/not-found'));
const AccountPage = lazy(() => import('@/pages/account'));
const AccountSettingsPage = lazy(() => import('@/pages/account-settings'));
const AdminPayments = lazy(() => import('@/pages/admin/payments'));
const AdminPaymentAudit = lazy(() => import('@/pages/admin/payment-audit'));
const AdminOps = lazy(() => import('@/pages/admin/ops'));
const AdminCustomers = lazy(() => import('@/pages/admin/customers'));
const AdminCoupons = lazy(() => import('@/pages/admin/coupons'));
const AdminInventory = lazy(() => import('@/pages/admin/inventory'));
const DigitalLibrary = lazy(() => import('@/pages/digital-library'));
const WalletPage = lazy(() => import('@/pages/wallet'));
const AppsPage = lazy(() => import('@/pages/storefront-extra').then(m => ({ default: m.AppsPage })));
const OffersPage = lazy(() => import('@/pages/storefront-extra').then(m => ({ default: m.OffersPage })));
const SupportPage = lazy(() => import('@/pages/storefront-extra').then(m => ({ default: m.SupportPage })));
const TrackPage = lazy(() => import('@/pages/storefront-extra').then(m => ({ default: m.TrackPage })));
const AdminWallet = lazy(() => import('@/pages/admin/wallet'));
const AdminBootstrap = lazy(() => import('@/pages/admin/bootstrap'));
import '@/lib/i18n';
import { isSupabaseConfigured } from '@/lib/supabase';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // Modest freshness window: fewer refetches on flaky mobile data,
      // order statuses still refresh promptly; one retry, not three.
      staleTime: 45_000,
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

function MainRouter() {
  const [location] = useLocation();

  // Every route change starts at the top of the new page instead of
  // keeping the previous page's scroll position.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location]);

  return (
    <Shell>
      <Suspense fallback={<div className="flex min-h-[50vh] items-center justify-center text-muted-foreground">جارٍ التحميل…</div>}>
      <Switch>
        <Route path="/" component={Home} />
        <Route path="/catalog" component={CatalogPage} />
        <Route path="/apps" component={AppsPage} />
        <Route path="/offers" component={OffersPage} />
        <Route path="/track" component={TrackPage} />
        <Route path="/support" component={SupportPage} />
        <Route path="/catalog/:id/order" component={CatalogOrderForm} />
        <Route path="/orders/:id" component={OrderDetails} />
        <Route path="/orders" component={MyOrders} />
        <Route path="/library" component={DigitalLibrary} />
        <Route path="/wallet" component={WalletPage} />
        <Route path="/account/settings" component={AccountSettingsPage} />
        <Route path="/account" component={AccountPage} />
        <Route path="/games" component={GamesPage} />
        <Route path="/games/:id" component={GameDetail} />
        <Route path="/order/:gameId/:packageId" component={OrderForm} />
        
        {/* Admin Routes - should be in an admin shell but we'll use the main one or standard pages */}
        <Route path="/admin" component={AdminLogin} />
        <Route path="/admin/bootstrap" component={AdminBootstrap} />
        <Route path="/admin/dashboard" component={AdminDashboard} />
        <Route path="/admin/games" component={AdminGames} />
        <Route path="/admin/packages" component={AdminPackages} />
        <Route path="/admin/catalog" component={AdminCatalog} />
        <Route path="/admin/inventory" component={AdminInventory} />
        <Route path="/admin/wallet" component={AdminWallet} />
        <Route path="/admin/price-drafts" component={AdminPriceDraftReview} />
        <Route path="/admin/orders" component={AdminOrders} />
        <Route path="/admin/payments" component={AdminPayments} />
        <Route path="/admin/payment-audit" component={AdminPaymentAudit} />
        <Route path="/admin/ops" component={AdminOps} />
        <Route path="/admin/customers" component={AdminCustomers} />
        <Route path="/admin/coupons" component={AdminCoupons} />
        
        <Route component={NotFound} />
      </Switch>
      </Suspense>
    </Shell>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      {!isSupabaseConfigured && (
        <div
          dir="rtl"
          role="alert"
          style={{
            background: '#7c2d12',
            color: '#fff7ed',
            textAlign: 'center',
            padding: '0.6rem 1rem',
            fontSize: '0.9rem',
          }}
        >
          إعدادات قاعدة البيانات غير مكتملة في هذه النسخة، قد لا تظهر المنتجات
          والطلبات. تواصل مع الدعم إن استمرت الرسالة.
        </div>
      )}
      <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, '')}>
        <MainRouter />
      </WouterRouter>
      <Toaster theme="dark" position="top-center" />
    </QueryClientProvider>
  );
}

export default App;
