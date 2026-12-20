import { Route, Switch, Router as WouterRouter } from 'wouter';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'sonner';

import { Shell } from '@/components/shell';
import Home from '@/pages/home';
import GameDetail from '@/pages/game-detail';
import OrderForm from '@/pages/order-form';
import CatalogPage from '@/pages/catalog';
import CatalogOrderForm from '@/pages/catalog-order-form';
import MyOrders from '@/pages/my-orders';
import OrderDetails from '@/pages/order-details';
import AdminLogin from '@/pages/admin/login';
import AdminDashboard from '@/pages/admin/dashboard';
import AdminGames from '@/pages/admin/games';
import AdminPackages from '@/pages/admin/packages';
import AdminCatalog from '@/pages/admin/catalog';
import AdminPriceDraftReview from '@/pages/admin/price-draft-review';
import AdminOrders from '@/pages/admin/orders';
import NotFound from '@/pages/not-found';
import AccountPage from '@/pages/account';
import AdminPayments from '@/pages/admin/payments';
import AdminPaymentAudit from '@/pages/admin/payment-audit';
import AdminOps from '@/pages/admin/ops';
import AdminCustomers from '@/pages/admin/customers';
import AdminInventory from '@/pages/admin/inventory';
import DigitalLibrary from '@/pages/digital-library';
import WalletPage from '@/pages/wallet';
import { AppsPage, OffersPage, SupportPage, TrackPage } from '@/pages/storefront-extra';
import AdminWallet from '@/pages/admin/wallet';
import AdminBootstrap from '@/pages/admin/bootstrap';
import '@/lib/i18n';

const queryClient = new QueryClient();

function MainRouter() {
  return (
    <Shell>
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
        <Route path="/account" component={AccountPage} />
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
        
        <Route component={NotFound} />
      </Switch>
    </Shell>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, '')}>
        <MainRouter />
      </WouterRouter>
      <Toaster theme="dark" position="top-center" />
    </QueryClientProvider>
  );
}

export default App;
