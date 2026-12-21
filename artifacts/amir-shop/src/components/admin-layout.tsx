import { useEffect, useRef } from 'react';
import { Link, useLocation } from 'wouter';
import { useTranslation } from 'react-i18next';
import { useAdminAuth } from '@/hooks/use-admin-auth';
import { LayoutDashboard, Gamepad2, PackageSearch, ShoppingCart, ClipboardCheck, LogOut, CreditCard, Users, Layers3, KeyRound, Wallet, ShieldCheck, ClipboardList, TicketPercent } from 'lucide-react';

export function AdminLayout({ children }: { children: React.ReactNode }) {
  const { t, i18n } = useTranslation();
  const { logout } = useAdminAuth();
  const [location] = useLocation();
  const navRef = useRef<HTMLElement>(null);
  // Match the indicator to the current path only: ignore any query/hash
  // and trailing slash, and let sub-paths light up their own section
  // (e.g. /admin/orders/… → الطلبات) instead of the dashboard.
  const pathname = location.split(/[?#]/)[0].replace(/\/+$/, '') || '/';

  const links = [
    { href: '/admin/dashboard', label: t('admin.nav.dashboard'), icon: LayoutDashboard },
    { href: '/admin/games', label: t('admin.nav.games'), icon: Gamepad2 },
    { href: '/admin/packages', label: t('admin.nav.packages'), icon: PackageSearch },
    { href: '/admin/catalog', label: 'الكتالوج الرقمي', icon: Layers3 },
    { href: '/admin/inventory', label: i18n.language.startsWith('en') ? 'Digital inventory' : i18n.language.startsWith('fr') ? 'Stock numérique' : 'مخزون الأكواد', icon: KeyRound },
    { href: '/admin/wallet', label: i18n.language.startsWith('en') ? 'Wallet' : i18n.language.startsWith('fr') ? 'Portefeuille' : 'المحفظة', icon: Wallet },
    { href: '/admin/price-drafts', label: 'مراجعة أسعار الباقات', icon: ClipboardCheck },
    { href: '/admin/orders', label: t('admin.nav.orders'), icon: ShoppingCart },
    { href: '/admin/payment-audit', label: 'تدقيق المدفوعات', icon: ShieldCheck },
    { href: '/admin/ops', label: 'مركز العمليات', icon: ClipboardList },
    { href: '/admin/payments', label: 'الدفع', icon: CreditCard },
    { href: '/admin/customers', label: 'العملاء', icon: Users },
    { href: '/admin/coupons', label: 'الكوبونات', icon: TicketPercent },
  ];

  const activeHref = links
    .filter((link) => pathname === link.href || pathname.startsWith(`${link.href}/`))
    .sort((a, b) => b.href.length - a.href.length)[0]?.href;

  // Keep the active section visible in the (mobile) scrolling nav.
  useEffect(() => {
    navRef.current
      ?.querySelector('[aria-current="page"]')
      ?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }, [activeHref]);

  return (
    <div className="flex-1 flex flex-col md:flex-row w-full bg-background min-h-screen">
      {/* Sidebar */}
      <aside className="w-full md:w-64 bg-sidebar border-e border-sidebar-border shrink-0 md:sticky md:top-[76px] md:h-[calc(100dvh-76px)] flex flex-col">
        <div className="p-6 border-b border-sidebar-border hidden md:block">
          <h2 className="font-black text-xl text-white tracking-widest text-glow uppercase">Admin Panel</h2>
        </div>
        
        <nav ref={navRef} className="flex-1 p-4 flex flex-row md:flex-col gap-2 overflow-x-auto md:overflow-y-auto">
          {links.map((link) => {
            const Icon = link.icon;
            const isActive = link.href === activeHref;

            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={isActive ? 'page' : undefined}
                className={`flex items-center gap-3 px-4 py-3 rounded-xl border transition-all whitespace-nowrap ${
                  isActive
                    ? 'bg-primary/20 text-primary border-primary/30 glow-primary'
                    : 'border-transparent text-sidebar-foreground/70 hover:bg-white/5 hover:text-white'
                }`}
              >
                <Icon className="w-5 h-5 shrink-0" />
                <span className="font-medium">{link.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-sidebar-border mt-auto hidden md:block">
          <button 
            onClick={logout}
            className="flex items-center gap-3 px-4 py-3 w-full rounded-xl text-red-400 hover:bg-red-500/10 hover:text-red-300 transition-colors"
          >
            <LogOut className="w-5 h-5 shrink-0" />
            <span className="font-medium">{t('admin.nav.logout')}</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-6 lg:p-10 min-w-0 overflow-hidden">
        {children}
      </main>
    </div>
  );
}
