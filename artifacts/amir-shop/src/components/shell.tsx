import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useLocation } from 'wouter';
import {
  BadgePercent, ChevronDown, Crown, Gamepad2, Globe2, Headphones, Home, LayoutDashboard,
  Library, LogOut, Menu, Settings2, PackageSearch, Search, ShieldCheck, ShoppingCart, Smartphone, UserRound, Wallet, X, Zap,
} from 'lucide-react';
import { NotificationsCenter } from '@/components/notifications-center';
import { StoreAssistant } from '@/components/store-assistant';
import { motion, AnimatePresence } from 'framer-motion';
import { storeConfig } from '@/lib/store-config';
import { useSession } from '@/hooks/use-session';
import { supabase } from '@/lib/supabase';

const languages = ['ar', 'en', 'fr'] as const;
const languageLabels: Record<string, string> = { ar: 'العربية', en: 'English', fr: 'Français' };

export function Shell({ children }: { children: React.ReactNode }) {
  const { i18n } = useTranslation();
  const [location, navigate] = useLocation();
  const isAdmin = location.startsWith('/admin');
  // Admin-panel link is shown only to a signed-in admin (profile
  // is_admin check in useSession); guests and customers never see it.
  const { user, isAdmin: isAdminUser, loading: sessionLoading } = useSession();
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const accountMenuRef = useRef<HTMLDivElement>(null);
  const accountButtonRef = useRef<HTMLButtonElement>(null);

  // Close the account menu on outside click / Escape, and whenever the
  // session ends so a signed-out header never keeps a stale menu open.
  useEffect(() => {
    if (!user) setAccountMenuOpen(false);
  }, [user]);
  useEffect(() => {
    if (!accountMenuOpen) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!accountMenuRef.current?.contains(event.target as Node)) setAccountMenuOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setAccountMenuOpen(false);
        accountButtonRef.current?.focus();
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [accountMenuOpen]);
  const pathname = location.split(/[?#]/)[0].replace(/\/+$/, '') || '/';
  const isNavActive = (href: string) =>
    href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(`${href}/`);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [search, setSearch] = useState('');
  const language = (i18n.resolvedLanguage || i18n.language || 'ar').split('-')[0];
  const isRTL = language === 'ar';

  const t = language === 'en'
    ? { home: 'Home', games: 'Games', apps: 'Apps & subscriptions', offers: 'Offers', track: 'Track order', support: 'Support', account: 'My account', settings: 'Account settings', login: 'Sign in', logout: 'Sign out', cart: 'Cart', orders: 'My orders', wallet: 'My wallet', library: 'Digital library', admin: 'Admin panel', search: 'Search for a game, subscription, or service…', searchButton: 'Search', allCategories: 'All categories', secure: 'Secure payment via Bankily, Masrivi & Sedad', local: 'Mauritania · Prices in MRU', autoSoon: 'Instant auto top-up — coming soon', rights: 'All rights reserved', tagline: 'Game top-ups & digital subscriptions' }
    : language === 'fr'
      ? { home: 'Accueil', games: 'Jeux', apps: 'Apps & abonnements', offers: 'Offres', track: 'Suivi', support: 'Assistance', account: 'Mon compte', settings: 'Paramètres du compte', login: 'Se connecter', logout: 'Se déconnecter', cart: 'Panier', orders: 'Mes commandes', wallet: 'Mon portefeuille', library: 'Bibliothèque numérique', admin: "Panneau d'administration", search: 'Rechercher un jeu, un abonnement…', searchButton: 'Rechercher', allCategories: 'Catégories', secure: 'Paiement sécurisé via Bankily, Masrivi & Sedad', local: 'Mauritanie · Prix en MRU', autoSoon: 'Recharge automatique — bientôt', rights: 'Tous droits réservés', tagline: 'Recharges de jeux & abonnements numériques' }
      : { home: 'الرئيسية', games: 'الألعاب', apps: 'التطبيقات والاشتراكات', offers: 'العروض', track: 'تتبع الطلب', support: 'الدعم', account: 'حسابي', settings: 'إعدادات الحساب', login: 'تسجيل الدخول', logout: 'تسجيل الخروج', cart: 'السلة', orders: 'طلباتي', wallet: 'محفظتي', library: 'مكتبتي الرقمية', admin: 'لوحة الإدارة', search: 'ابحث عن لعبة، اشتراك، أو خدمة…', searchButton: 'بحث', allCategories: 'كل الفئات', secure: 'دفع آمن عبر بنكيلي ومصرفي والسداد', local: 'موريتانيا · الأسعار بالأوقية MRU', autoSoon: 'الشحن الآلي الفوري — ستتوفر قريباً', rights: 'جميع الحقوق محفوظة', tagline: 'شحن ألعاب • اشتراكات رقمية' };

  const navItems = [
    { href: '/', label: t.home, icon: Home },
    { href: '/games', label: t.games, icon: Gamepad2 },
    { href: '/apps', label: t.apps, icon: Smartphone },
    { href: '/offers', label: t.offers, icon: BadgePercent },
    { href: '/track', label: t.track, icon: PackageSearch },
    { href: '/support', label: t.support, icon: Headphones },
  ];

  useEffect(() => {
    document.documentElement.dir = isRTL ? 'rtl' : 'ltr';
    document.documentElement.lang = language;
    document.documentElement.classList.add('dark');
  }, [language, isRTL]);

  const cycleLanguage = () => {
    const index = languages.indexOf((language as typeof languages[number]) || 'ar');
    void i18n.changeLanguage(languages[(index + 1) % languages.length]);
  };

  const displayName = user?.name || user?.email?.split('@')[0] || t.account;
  const avatarInitial = (displayName.trim().charAt(0) || 'A').toUpperCase();

  const signOut = async () => {
    setAccountMenuOpen(false);
    await supabase.auth.signOut();
    navigate('/');
  };

  const submitSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const query = search.trim();
    if (query) navigate(`/catalog?search=${encodeURIComponent(query)}`);
  };

  const logo = (
    <Link href="/" className="flex shrink-0 items-center gap-3" aria-label="Amir Shop">
      <span className="relative flex h-12 w-12 items-center justify-center rounded-2xl border border-[#e6cb87]/50 bg-gradient-to-br from-[#e1c47a]/25 via-[#17130b] to-[#7c5cff]/20 shadow-[0_0_32px_rgba(198,161,91,.25)]">
        <Crown className="h-6 w-6 text-[#e6ca83]" strokeWidth={1.4} />
      </span>
      <span className="leading-tight">
        <span className="block text-lg font-black tracking-wide text-[#f8f2e6]">Amir <span className="bg-gradient-to-l from-[#f0d99c] to-[#b78b43] bg-clip-text text-transparent">Shop</span></span>
        <span className="block text-[9px] font-semibold tracking-[.14em] text-[#9b8a68]">{t.tagline}</span>
      </span>
    </Link>
  );

  return (
    <div className="min-h-[100dvh] bg-[#07060a] text-[#f5f0e5]">
      {/* Utility bar */}
      {!isAdmin && (
        <div className="border-b border-[#c6a15b]/15 bg-gradient-to-l from-[#171106] via-[#0d0a14] to-[#171106]">
          <div className="mx-auto flex max-w-[1400px] flex-wrap items-center justify-center gap-x-6 gap-y-1 px-4 py-2 text-[11px] font-semibold text-[#d8c9a3] sm:justify-between sm:px-6">
            <span className="inline-flex items-center gap-2"><Zap className="h-3.5 w-3.5 text-[#e6ca83]" />{storeConfig.features.autoTopup.enabled ? t.secure : t.autoSoon}</span>
            <span className="hidden items-center gap-2 md:inline-flex"><ShieldCheck className="h-3.5 w-3.5 text-[#e6ca83]" />{t.secure}</span>
            <span className="hidden sm:inline">{t.local}</span>
          </div>
        </div>
      )}

      <header className="sticky top-0 z-40 border-b border-[#c6a15b]/15 bg-[#09080d]/95 backdrop-blur-xl">
        <div className="mx-auto flex max-w-[1400px] items-center gap-3 px-4 py-3 sm:px-6">
          {!isAdmin && <button className="rounded-xl border border-white/10 p-2.5 text-[#d6c9ad] lg:hidden" aria-label={isRTL ? 'فتح القائمة' : 'Open menu'} onClick={() => setIsMobileMenuOpen(true)}><Menu className="h-5 w-5" /></button>}
          {logo}
          {!isAdmin && (
            <form onSubmit={submitSearch} className="mx-auto hidden min-w-0 max-w-[560px] flex-1 items-center gap-2 rounded-full border border-[#c6a15b]/25 bg-white/[.035] py-1.5 pe-1.5 ps-4 md:flex">
              <input value={search} onChange={event => setSearch(event.target.value)} placeholder={t.search} aria-label={t.search}
                className="min-w-0 flex-1 bg-transparent text-xs text-[#eee5d2] outline-none placeholder:text-[#94876e]" />
              <span className="hidden shrink-0 rounded-full border border-white/10 px-3 py-1.5 text-[10px] font-bold text-[#cbbd9c] xl:inline">{t.allCategories}</span>
              <button type="submit" aria-label={t.searchButton} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-r from-[#e4c77f] to-[#b78b43] text-[#17130b] transition hover:brightness-110"><Search className="h-4 w-4" /></button>
            </form>
          )}
          {isAdmin && <div className="hidden flex-1 text-center text-xs font-bold tracking-[.18em] text-[#c6a15b] md:block">ADMIN CONTROL CENTER</div>}
          <div className="ms-auto flex items-center gap-2">
            <NotificationsCenter />
            <button onClick={cycleLanguage} aria-label={languageLabels[language] || 'العربية'} className="hidden items-center gap-1.5 rounded-xl border border-white/10 px-3 py-2.5 text-[11px] font-semibold text-[#cfc4ac] transition hover:border-[#c6a15b]/40 hover:text-[#f4d995] sm:inline-flex">
              <Globe2 className="h-4 w-4 text-[#c6a15b]" /><span>{languageLabels[language] || 'العربية'}</span>
            </button>
            {sessionLoading ? (
              <span aria-hidden="true" className="inline-flex h-10 w-10 animate-pulse items-center justify-center rounded-full border border-white/10 bg-white/[.04]" />
            ) : user ? (
              <div ref={accountMenuRef} className="relative">
                <button ref={accountButtonRef} type="button" onClick={() => setAccountMenuOpen(open => !open)}
                  aria-haspopup="menu" aria-expanded={accountMenuOpen} aria-label={t.account}
                  className="inline-flex items-center gap-2 rounded-full border border-[#c6a15b]/40 bg-[#c6a15b]/10 py-1 pe-2.5 ps-1 text-[11px] font-black text-[#f1d28c] transition hover:border-[#c6a15b]/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e4c77f]">
                  {user.avatarUrl ? (
                    <img src={user.avatarUrl} alt="" referrerPolicy="no-referrer" className="h-8 w-8 rounded-full object-cover" />
                  ) : (
                    <span aria-hidden="true" className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-[#e4c77f] to-[#b78b43] text-sm font-black text-[#17130b]">{avatarInitial}</span>
                  )}
                  <span className="hidden max-w-[120px] truncate md:inline">{displayName}</span>
                  <ChevronDown className={`h-3.5 w-3.5 transition ${accountMenuOpen ? 'rotate-180' : ''}`} />
                </button>
                {accountMenuOpen && (
                  <div role="menu" aria-label={t.account} className="absolute end-0 top-[calc(100%+8px)] z-50 w-60 overflow-hidden rounded-2xl border border-[#c6a15b]/25 bg-[#0d0b12] shadow-2xl">
                    <div className="border-b border-white/[.06] px-4 py-3">
                      <p className="truncate text-sm font-black text-[#f8f2e6]">{displayName}</p>
                      {user.email && <p dir="ltr" className="truncate text-start text-[11px] text-[#a99b7e]">{user.email}</p>}
                    </div>
                    <nav className="py-1.5 text-[13px] font-bold text-[#e8dcc0]">
                      {[
                        { href: '/account', label: t.account, icon: UserRound },
                        { href: '/account/settings', label: t.settings, icon: Settings2 },
                        { href: '/orders', label: t.orders, icon: ShoppingCart },
                        { href: '/wallet', label: t.wallet, icon: Wallet },
                        { href: '/library', label: t.library, icon: Library },
                        ...(isAdminUser ? [{ href: '/admin/dashboard', label: t.admin, icon: LayoutDashboard }] : []),
                      ].map(({ href, label, icon: Icon }) => (
                        <Link key={href} href={href} role="menuitem" onClick={() => setAccountMenuOpen(false)}
                          className="flex items-center gap-3 px-4 py-2.5 transition hover:bg-white/[.04] focus-visible:bg-white/[.04] focus-visible:outline-none">
                          <Icon className="h-4 w-4 text-[#d7b86f]" />{label}
                        </Link>
                      ))}
                      <button type="button" role="menuitem" onClick={() => void signOut()}
                        className="flex w-full items-center gap-3 border-t border-white/[.06] px-4 py-2.5 text-start font-bold text-red-300 transition hover:bg-red-400/10 focus-visible:bg-red-400/10 focus-visible:outline-none">
                        <LogOut className="h-4 w-4" />{t.logout}
                      </button>
                    </nav>
                  </div>
                )}
              </div>
            ) : (
              <>
                <Link href="/account" className="hidden items-center gap-2 rounded-xl bg-gradient-to-r from-[#e4c77f] to-[#b78b43] px-4 py-2.5 text-xs font-black text-[#17130b] transition hover:brightness-110 sm:inline-flex">{t.login}</Link>
                <Link href="/account" aria-label={t.account} className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 px-3 py-2.5 text-[11px] font-semibold text-[#d6c9ad] transition hover:border-[#c6a15b]/40"><UserRound className="h-4 w-4 text-[#c6a15b]" /><span className="hidden xl:inline">{t.account}</span></Link>
              </>
            )}
            <Link href="/orders" aria-label={t.orders} className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 px-3 py-2.5 text-[11px] font-semibold text-[#d6c9ad] transition hover:border-[#c6a15b]/40"><ShoppingCart className="h-4 w-4 text-[#c6a15b]" /><span className="hidden xl:inline">{t.orders}</span></Link>
            {isAdminUser && !isAdmin && (
              <Link href="/admin/dashboard" className="hidden items-center gap-1.5 rounded-xl border border-[#c6a15b]/40 bg-[#c6a15b]/10 px-3 py-2.5 text-[11px] font-black text-[#f1d28c] transition hover:border-[#c6a15b]/70 lg:inline-flex"><LayoutDashboard className="h-4 w-4" />{t.admin}</Link>
            )}
          </div>
        </div>

        {!isAdmin && (
          <>
            <div className="border-t border-white/[.04] px-4 py-2.5 md:hidden">
              <form onSubmit={submitSearch} className="flex items-center gap-2 rounded-full border border-[#c6a15b]/25 bg-white/[.035] py-1 pe-1 ps-4">
                <input value={search} onChange={event => setSearch(event.target.value)} placeholder={t.search} aria-label={t.search} className="min-w-0 flex-1 bg-transparent text-xs text-white outline-none placeholder:text-[#94876e]" />
                <button type="submit" aria-label={t.searchButton} className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-r from-[#e4c77f] to-[#b78b43] text-[#17130b]"><Search className="h-4 w-4" /></button>
              </form>
            </div>
            <nav aria-label={t.home} className="hidden border-t border-white/[.04] lg:block">
              <div className="mx-auto flex max-w-[1400px] items-center gap-1 px-6">
                {navItems.map(({ href, label, icon: Icon }) => {
                  const active = isNavActive(href);
                  return (
                    <Link key={href} href={href} aria-current={active ? 'page' : undefined} className={`relative inline-flex items-center gap-2 px-4 py-3 text-[13px] font-bold transition ${active ? 'text-[#f1d28c]' : 'text-[#cfc4ac] hover:text-[#f4e9d1]'}`}>
                      <Icon className="h-4 w-4" />{label}
                      {href === '/offers' && <span className="rounded-full bg-[#b78b43] px-1.5 py-0.5 text-[8px] font-black text-[#17130b]">{isRTL ? 'جديد' : 'NEW'}</span>}
                      {active && <span className="absolute inset-x-3 bottom-0 h-0.5 rounded-full bg-gradient-to-l from-[#e4c77f] to-[#7c5cff]" />}
                    </Link>
                  );
                })}
                <span className="ms-auto inline-flex items-center gap-2 py-3 text-[11px] font-semibold text-[#a99b7e]">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_9px_#34d399]" />{t.local}
                </span>
              </div>
            </nav>
          </>
        )}
      </header>

      <main className="min-w-0">{children}</main>
      {!isAdmin && <StoreAssistant />}

      {!isAdmin && (
        <footer className="border-t border-[#c6a15b]/15 bg-[#08070c] py-10">
          <div className="mx-auto grid max-w-[1400px] gap-8 px-5 sm:px-6 md:grid-cols-[1.2fr_1fr_1fr]">
            <div>
              {logo}
              <p className="mt-4 max-w-sm text-xs leading-7 text-[#a69a81]">{t.secure}. {t.local}.</p>
              <div className="mt-4 flex flex-wrap gap-2">
                {['Bankily بنكيلي', 'Masrivi مصرفي', 'Sedad السداد', 'Binance'].map(name => (
                  <span key={name} className="rounded-full border border-white/10 bg-white/[.03] px-3 py-1.5 text-[10px] font-bold text-[#cfc4ac]">{name}</span>
                ))}
              </div>
            </div>
            <nav aria-label={t.home} className="grid content-start gap-2.5 text-xs font-semibold text-[#b7aa8e]">
              {navItems.map(({ href, label }) => <Link key={href} href={href} className="hover:text-[#e5c477]">{label}</Link>)}
            </nav>
            <div className="grid content-start gap-2.5 text-xs font-semibold text-[#b7aa8e]">
              <Link href="/orders" className="hover:text-[#e5c477]">{t.orders}</Link>
              <Link href="/wallet" className="hover:text-[#e5c477]">{t.wallet}</Link>
              <Link href="/library" className="hover:text-[#e5c477]">{t.library}</Link>
              <Link href="/account" className="hover:text-[#e5c477]">{t.account}</Link>
              <Link href="/support" className="hover:text-[#e5c477]">{t.support}</Link>
            </div>
          </div>
          <div className="mx-auto mt-8 flex max-w-[1400px] flex-wrap items-center justify-between gap-3 border-t border-white/[.05] px-5 pt-5 text-[10px] text-[#8f836c] sm:px-6">
            <span>© {new Date().getFullYear()} Amir Shop — {t.rights}</span>
            <span>{t.local}</span>
          </div>
        </footer>
      )}

      <AnimatePresence>
        {!isAdmin && isMobileMenuOpen && (
          <motion.div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm lg:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setIsMobileMenuOpen(false)}>
            <motion.aside className="absolute inset-y-0 start-0 flex w-[min(86vw,320px)] flex-col border-e border-[#c6a15b]/20 bg-[#0b0a10] shadow-2xl"
              initial={{ x: isRTL ? 340 : -340 }} animate={{ x: 0 }} exit={{ x: isRTL ? 340 : -340 }}
              transition={{ type: 'spring', damping: 28, stiffness: 260 }} onClick={event => event.stopPropagation()}>
              <div className="flex items-center justify-between border-b border-[#c6a15b]/15 px-5 py-5">
                {logo}
                <button onClick={() => setIsMobileMenuOpen(false)} aria-label={isRTL ? 'إغلاق القائمة' : 'Close menu'} className="rounded-lg border border-white/10 p-2 text-[#d9cba9]"><X className="h-4 w-4" /></button>
              </div>
              <nav className="flex-1 space-y-1.5 overflow-y-auto px-4 py-5">
                {navItems.map(({ href, label, icon: Icon }) => (
                  <Link key={href} href={href} onClick={() => setIsMobileMenuOpen(false)} aria-current={isNavActive(href) ? 'page' : undefined} className={`flex items-center gap-3 rounded-xl px-3 py-3.5 text-sm font-bold transition hover:bg-white/[.04] ${isNavActive(href) ? 'bg-[#c6a15b]/10 text-[#f1d28c]' : 'text-[#e8dcc0]'}`}>
                    <Icon className="h-4 w-4 text-[#d7b86f]" />{label}
                  </Link>
                ))}
                <Link href="/orders" onClick={() => setIsMobileMenuOpen(false)} className="flex items-center gap-3 rounded-xl px-3 py-3.5 text-sm font-bold text-[#e8dcc0] hover:bg-white/[.04]"><ShoppingCart className="h-4 w-4 text-[#d7b86f]" />{t.orders}</Link>
                <Link href="/wallet" onClick={() => setIsMobileMenuOpen(false)} className="flex items-center gap-3 rounded-xl px-3 py-3.5 text-sm font-bold text-[#e8dcc0] hover:bg-white/[.04]"><Wallet className="h-4 w-4 text-[#d7b86f]" />{t.wallet}</Link>
                <Link href="/library" onClick={() => setIsMobileMenuOpen(false)} className="flex items-center gap-3 rounded-xl px-3 py-3.5 text-sm font-bold text-[#e8dcc0] hover:bg-white/[.04]"><Library className="h-4 w-4 text-[#d7b86f]" />{t.library}</Link>
                <Link href="/account" onClick={() => setIsMobileMenuOpen(false)} className="flex items-center gap-3 rounded-xl px-3 py-3.5 text-sm font-bold text-[#e8dcc0] hover:bg-white/[.04]"><UserRound className="h-4 w-4 text-[#d7b86f]" />{t.account}</Link>
                {user && <Link href="/account/settings" onClick={() => setIsMobileMenuOpen(false)} className="flex items-center gap-3 rounded-xl px-3 py-3.5 text-sm font-bold text-[#e8dcc0] hover:bg-white/[.04]"><Settings2 className="h-4 w-4 text-[#d7b86f]" />{t.settings}</Link>}
                {isAdminUser && (
                  <Link href="/admin/dashboard" onClick={() => setIsMobileMenuOpen(false)} className="flex items-center gap-3 rounded-xl border border-[#c6a15b]/30 bg-[#c6a15b]/10 px-3 py-3.5 text-sm font-black text-[#f1d28c] hover:bg-[#c6a15b]/15"><LayoutDashboard className="h-4 w-4" />{t.admin}</Link>
                )}
                {user ? (
                  <button onClick={() => { setIsMobileMenuOpen(false); void signOut(); }} className="flex w-full items-center gap-3 rounded-xl px-3 py-3.5 text-start text-sm font-bold text-red-300 hover:bg-red-400/10"><LogOut className="h-4 w-4" />{t.logout}</button>
                ) : !sessionLoading && (
                  <Link href="/account" onClick={() => setIsMobileMenuOpen(false)} className="flex items-center gap-3 rounded-xl bg-gradient-to-r from-[#e4c77f] to-[#b78b43] px-3 py-3.5 text-sm font-black text-[#17130b]"><UserRound className="h-4 w-4" />{t.login}</Link>
                )}
                <button onClick={cycleLanguage} className="flex w-full items-center gap-3 rounded-xl px-3 py-3.5 text-start text-sm font-bold text-[#e8dcc0] hover:bg-white/[.04]"><Globe2 className="h-4 w-4 text-[#d7b86f]" />{languageLabels[language]}</button>
              </nav>
              <p className="border-t border-white/[.06] px-5 py-4 text-[10px] text-[#8f836c]">{t.local}</p>
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
