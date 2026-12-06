import { useEffect, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useLocation } from 'wouter';
import {
  BadgePercent, BookOpen, CalendarDays, CircleHelp, CreditCard, Gamepad2, Gift, Globe2, LayoutDashboard,
  Menu, Search, ShieldCheck, ShoppingBag, Smartphone, Sparkles, Wallet, X, UserRound,
} from 'lucide-react';
import { NotificationsCenter } from '@/components/notifications-center';
import { motion, AnimatePresence } from 'framer-motion';

const languages = ['ar', 'en', 'fr'] as const;
const languageLabels: Record<string, string> = { ar: 'العربية', en: 'English', fr: 'Français' };

const categoryItems = [
  { key: 'games', href: '/', icon: Gamepad2, ar: 'شحن الألعاب', en: 'Game top-ups', fr: 'Recharge de jeux', available: true },
  { key: 'game_subscription', href: '/catalog?category=game_subscription', icon: ShoppingBag, ar: 'اشتراكات الألعاب', en: 'Game subscriptions', fr: 'Abonnements jeux', available: false },
  { key: 'app_subscription', href: '/catalog?category=app_subscription', icon: Smartphone, ar: 'اشتراكات التطبيقات', en: 'App subscriptions', fr: 'Abonnements apps', available: false },
  { key: 'ai_subscription', href: '/catalog?category=ai_subscription', icon: Sparkles, ar: 'اشتراكات الذكاء الاصطناعي', en: 'AI subscriptions', fr: 'Abonnements IA', available: false },
  { key: 'gift_card', href: '/catalog?category=gift_card', icon: Gift, ar: 'بطاقات الهدايا والأكواد', en: 'Gift cards & codes', fr: 'Cartes cadeaux & codes', available: false },
  { key: 'vpn_security', href: '/catalog?category=vpn_security', icon: ShieldCheck, ar: 'VPN والأمان', en: 'VPN & security', fr: 'VPN & sécurité', available: false },
  { key: 'smm_panel', href: '/catalog?category=smm_panel', icon: BadgePercent, ar: 'خدمات SMM', en: 'SMM services', fr: 'Services SMM', available: false },
  { key: 'sms_otp', href: '/catalog?category=sms_otp', icon: Smartphone, ar: 'رسائل SMS و OTP', en: 'SMS & OTP', fr: 'SMS & OTP', available: false },
  { key: 'creative_suite', href: '/catalog?category=creative_suite', icon: Sparkles, ar: 'أدوات التصميم والإبداع', en: 'Creative suite', fr: 'Outils créatifs', available: false },
  { key: 'software_tools', href: '/catalog?category=software_tools', icon: LayoutDashboard, ar: 'البرامج والأدوات', en: 'Software & tools', fr: 'Logiciels & outils', available: false },
  { key: 'courses_learning', href: '/catalog?category=courses_learning', icon: CircleHelp, ar: 'التعليم والدورات', en: 'Courses & learning', fr: 'Cours & formation', available: false },
  { key: 'events', href: '/catalog?category=events', icon: CalendarDays, ar: 'الفعاليات والخدمات', en: 'Events & services', fr: 'Événements & services', available: false },

  { key: 'social_topup', href: '/catalog?category=social_topup', icon: BadgePercent, ar: 'خدمات التواصل الاجتماعي', en: 'Social services', fr: 'Services sociaux', available: false },
];

export function Shell({ children }: { children: React.ReactNode }) {
  const { i18n } = useTranslation();
  const [location, navigate] = useLocation();
  const isAdmin = location.startsWith('/admin');
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [search, setSearch] = useState('');
  const language = (i18n.resolvedLanguage || i18n.language || 'ar').split('-')[0];
  const isRTL = language === 'ar';
  const labels = language === 'en'
    ? { categories: 'Browse categories', account: 'My account', orders: 'My orders', admin: 'Administration', support: 'Customer support', library: 'Digital library', wallet: 'Wallet', soon: 'Coming soon', home: 'Home', search: 'Search games, subscriptions, gift cards…', searchButton: 'Search' }
    : language === 'fr'
      ? { categories: 'Parcourir les catégories', account: 'Mon compte', orders: 'Mes commandes', admin: 'Administration', support: 'Assistance client', library: 'Bibliothèque numérique', wallet: 'Portefeuille', soon: 'Bientôt', home: 'Accueil', search: 'Rechercher jeux, abonnements, cartes…', searchButton: 'Rechercher' }
      : { categories: 'تصفح الأقسام', account: 'حسابي', orders: 'طلباتي', admin: 'الإدارة', support: 'خدمة العملاء', library: 'مكتبتي الرقمية', wallet: 'المحفظة', soon: 'قريبًا', home: 'الرئيسية', search: 'ابحث عن لعبة أو اشتراك أو بطاقة…', searchButton: 'بحث' };

  useEffect(() => {
    document.documentElement.dir = isRTL ? 'rtl' : 'ltr';
    document.documentElement.lang = language;
    document.documentElement.classList.add('dark');
  }, [language, isRTL]);

  const cycleLanguage = () => {
    const index = languages.indexOf((language as typeof languages[number]) || 'ar');
    void i18n.changeLanguage(languages[(index + 1) % languages.length]);
  };

  const submitSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const query = search.trim();
    if (query) navigate(`/catalog?search=${encodeURIComponent(query)}`);
  };

  const sidebar = (
    <div className="flex h-full flex-col">
      <div className="border-b border-[#c6a15b]/15 px-5 py-6">
        <Link href="/" onClick={() => setIsMobileMenuOpen(false)} className="group flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl border border-[#c6a15b]/40 bg-[#c6a15b]/10 text-[#e5c477] shadow-[0_0_28px_rgba(198,161,91,.13)]">
            <ShoppingBag className="h-5 w-5" />
          </span>
          <span className="min-w-0">
            <span className="block text-[17px] font-black tracking-[.12em] text-[#f8f2e6]">AMIR<span className="text-[#d7b56d]"> SHOP</span></span>
            <span className="mt-1 block text-[9px] tracking-[.18em] text-[#9b8a68]">DIGITAL MARKETPLACE</span>
          </span>
        </Link>
      </div>

      <nav className="flex-1 space-y-7 overflow-y-auto px-4 py-6" aria-label={labels.categories}>
        <section>
          <p className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[.2em] text-[#a99b7e]">{labels.categories}</p>
          <div className="space-y-1.5">
            {categoryItems.map(({ key, href, icon: Icon, ar, en, fr, available }) => {
              const label = language === 'en' ? en : language === 'fr' ? fr : ar;
              const active = key === 'games' && location === '/';
              return (
                <Link key={key} href={href} onClick={() => setIsMobileMenuOpen(false)} className={`group flex items-center gap-3 rounded-xl px-3 py-3 text-[13px] font-semibold transition ${active ? 'border border-[#c6a15b]/25 bg-[#c6a15b]/10 text-[#f1d28c]' : 'text-[#b7ad9b] hover:bg-white/[.04] hover:text-[#f4e9d1]'}`}>
                  <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-[#dfbd73]' : 'text-[#a99b7e] group-hover:text-[#d5b36b]'}`} />
                  <span className="min-w-0 flex-1">{label}</span>
                  {!available && <span className="rounded-full border border-white/[.07] px-1.5 py-0.5 text-[9px] text-[#a99a7d]">{labels.soon}</span>}
                  {active && <span className="h-1.5 w-1.5 rounded-full bg-[#d9b96e] shadow-[0_0_9px_#d9b96e]" />}
                </Link>
              );
            })}
          </div>
        </section>

        <section>
          <p className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[.2em] text-[#a99b7e]">{language === 'en' ? 'Your space' : language === 'fr' ? 'Votre espace' : 'مساحتك'}</p>
          <div className="space-y-1.5">
            <Link href="/" onClick={() => setIsMobileMenuOpen(false)} className="flex items-center gap-3 rounded-xl px-3 py-3 text-[13px] font-semibold text-[#b7ad9b] transition hover:bg-white/[.04] hover:text-[#f4e9d1]"><ShoppingBag className="h-4 w-4 text-[#a99b7e]" />{labels.home}</Link>
            <Link href="/orders" onClick={() => setIsMobileMenuOpen(false)} className="flex items-center gap-3 rounded-xl px-3 py-3 text-[13px] font-semibold text-[#b7ad9b] transition hover:bg-white/[.04] hover:text-[#f4e9d1]"><CreditCard className="h-4 w-4 text-[#a99b7e]" />{labels.orders}</Link>
            <Link href="/library" onClick={() => setIsMobileMenuOpen(false)} className="flex items-center gap-3 rounded-xl px-3 py-3 text-[13px] font-semibold text-[#b7ad9b] transition hover:bg-white/[.04] hover:text-[#f4e9d1]"><BookOpen className="h-4 w-4 text-[#a99b7e]" />{labels.library}</Link>
            <div className="flex items-center gap-3 rounded-xl px-3 py-3 text-[13px] text-[#a99b7e]" aria-disabled="true"><Wallet className="h-4 w-4 text-[#a99b7e]" /><span className="min-w-0 flex-1">{labels.wallet}</span><span className="rounded-full border border-white/[.07] px-1.5 py-0.5 text-[9px]">{labels.soon}</span></div>
            <div className="flex items-center gap-3 rounded-xl px-3 py-3 text-[13px] text-[#a99b7e]" aria-disabled="true"><CircleHelp className="h-4 w-4 text-[#a99b7e]" /><span className="min-w-0 flex-1">{labels.support}</span><span className="rounded-full border border-white/[.07] px-1.5 py-0.5 text-[9px]">{labels.soon}</span></div>
            <Link href="/account" onClick={() => setIsMobileMenuOpen(false)} className="flex items-center gap-3 rounded-xl px-3 py-3 text-[13px] font-semibold text-[#b7ad9b] transition hover:bg-white/[.04] hover:text-[#f4e9d1]"><UserRound className="h-4 w-4 text-[#a99b7e]" />{labels.account}</Link>
            <Link href="/admin" onClick={() => setIsMobileMenuOpen(false)} className="flex items-center gap-3 rounded-xl px-3 py-3 text-[13px] font-semibold text-[#b7ad9b] transition hover:bg-white/[.04] hover:text-[#f4e9d1]"><LayoutDashboard className="h-4 w-4 text-[#a99b7e]" />{labels.admin}</Link>
          </div>
        </section>
      </nav>

      <div className="border-t border-[#c6a15b]/10 p-4">
        <div className="rounded-2xl border border-[#c6a15b]/15 bg-gradient-to-br from-[#c6a15b]/[.10] to-transparent p-4">
          <div className="flex items-center gap-2 text-[#e3c57f]"><ShieldCheck className="h-4 w-4" /><span className="text-xs font-bold">{language === 'en' ? 'Local & secure' : language === 'fr' ? 'Local & sécurisé' : 'محلي وآمن'}</span></div>
          <p className="mt-2 text-[11px] leading-5 text-[#a99c82]">{language === 'en' ? 'Prices in MRU. Payment methods appear only when available.' : language === 'fr' ? 'Prix en MRU. Les moyens de paiement actifs uniquement.' : 'الأسعار بالأوقية الجديدة، ووسائل الدفع تظهر عند توفرها.'}</p>
        </div>
        <div className="mt-4 flex items-center justify-between px-1 text-[10px] text-[#8f836c]"><span>🇲🇷 Mauritania</span><span>© {new Date().getFullYear()} Amir Shop</span></div>
      </div>
    </div>
  );

  return (
    <div className="min-h-[100dvh] bg-[#080807] text-[#f5f0e5]">
      <header className="sticky top-0 z-40 border-b border-[#c6a15b]/15 bg-[#090908]/95 backdrop-blur-xl">
        <div className="mx-auto flex h-[76px] max-w-[1600px] items-center gap-3 px-4 md:px-6">
          {!isAdmin && <button className="rounded-xl border border-white/10 p-2.5 text-[#d6c9ad] lg:hidden" aria-label={language === 'ar' ? 'فتح القائمة' : 'Open menu'} onClick={() => setIsMobileMenuOpen(true)}><Menu className="h-5 w-5" /></button>}
          <Link href="/" className="shrink-0 text-sm font-black tracking-[.1em] text-[#f6eddc] lg:hidden">AMIR<span className="text-[#d7b56d]">SHOP</span></Link>
          {!isAdmin && <form onSubmit={submitSearch} className="hidden min-w-0 max-w-[540px] flex-1 items-center gap-3 rounded-xl border border-white/[.09] bg-white/[.035] px-4 py-3 md:flex">
            <Search className="h-4 w-4 shrink-0 text-[#b69a5e]" />
            <input value={search} onChange={event => setSearch(event.target.value)} placeholder={labels.search} aria-label={labels.search} className="min-w-0 flex-1 bg-transparent text-xs text-[#eee5d2] outline-none placeholder:text-[#94876e]" />
            <button type="submit" className="text-[11px] font-bold text-[#d9b96e] hover:text-[#f1d99f]">{labels.searchButton}</button>
          </form>}
          {isAdmin && <div className="hidden flex-1 text-xs font-bold tracking-[.18em] text-[#c6a15b] md:block">ADMIN CONTROL CENTER</div>}
          <div className="ms-auto flex items-center gap-2.5">
            <span className="hidden rounded-full border border-[#c6a15b]/20 bg-[#c6a15b]/[.07] px-3 py-2 text-[10px] font-bold tracking-wide text-[#d8bd82] sm:inline-flex">MRU · MURITANIA</span>
            <NotificationsCenter />
            <button onClick={cycleLanguage} aria-label={languageLabels[language] || 'العربية'} className="inline-flex items-center gap-2 rounded-xl border border-white/10 px-3 py-2.5 text-[11px] font-semibold text-[#cfc4ac] transition hover:border-[#c6a15b]/40 hover:text-[#f4d995]"><Globe2 className="h-4 w-4 text-[#c6a15b]" /><span>{languageLabels[language] || 'العربية'}</span></button>
            <Link href="/account" aria-label={labels.account} className="hidden rounded-xl border border-[#c6a15b]/20 bg-[#c6a15b]/[.08] p-2.5 text-[#d8bd82] transition hover:bg-[#c6a15b]/[.15] sm:inline-flex"><UserRound className="h-4 w-4" /></Link>
          </div>
        </div>
        {!isAdmin && <div className="border-t border-white/[.04] px-4 py-2.5 lg:hidden">
          <form onSubmit={submitSearch} className="flex items-center gap-2 rounded-xl border border-white/[.09] bg-white/[.035] px-3 py-2.5"><Search className="h-4 w-4 text-[#b69a5e]" /><input value={search} onChange={event => setSearch(event.target.value)} placeholder={labels.search} aria-label={labels.search} className="min-w-0 flex-1 bg-transparent text-xs text-white outline-none placeholder:text-[#94876e]" /><button type="submit" className="text-[11px] font-bold text-[#d9b96e]">{labels.searchButton}</button></form>
        </div>}
      </header>

      <div className="mx-auto flex max-w-[1600px]">
        {!isAdmin && <aside className="marketplace-sidebar sticky top-[76px] hidden h-[calc(100dvh-76px)] w-[258px] shrink-0 border-e border-[#c6a15b]/10 bg-[#0b0b09] lg:block">{sidebar}</aside>}
        <main className="min-w-0 flex-1">{children}</main>
      </div>

      {!isAdmin && <footer className="border-t border-[#c6a15b]/15 bg-[#090908] py-8">
        <div className="mx-auto flex max-w-[1400px] flex-col items-center justify-between gap-4 px-5 text-center sm:flex-row sm:text-start">
          <div><div className="font-black tracking-[.12em] text-[#f3e9d7]">AMIR<span className="text-[#d7b56d]"> SHOP</span></div><p className="mt-1 text-[11px] text-[#91846a]">متجر أمير الرقمي الموريتاني 🇲🇷</p></div>
          <div className="flex flex-wrap items-center justify-center gap-4 text-[11px] text-[#a69a81]"><Link href="/" className="hover:text-[#e5c477]">{labels.home}</Link><Link href="/orders" className="hover:text-[#e5c477]">{labels.orders}</Link><Link href="/library" className="hover:text-[#e5c477]">{labels.library}</Link><Link href="/account" className="hover:text-[#e5c477]">{labels.account}</Link><span className="inline-flex items-center gap-1"><CircleHelp className="h-3.5 w-3.5" />{labels.support}</span></div>
          <span className="text-[10px] text-[#8f836c]">© {new Date().getFullYear()} Amir Shop</span>
        </div>
      </footer>}

      <AnimatePresence>
        {!isAdmin && isMobileMenuOpen && <motion.div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm lg:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setIsMobileMenuOpen(false)}>
          <motion.aside className="absolute inset-y-0 start-0 w-[min(86vw,320px)] border-e border-[#c6a15b]/20 bg-[#0b0b09] shadow-2xl" initial={{ x: isRTL ? 340 : -340 }} animate={{ x: 0 }} exit={{ x: isRTL ? 340 : -340 }} transition={{ type: 'spring', damping: 28, stiffness: 260 }} onClick={event => event.stopPropagation()}>
            <div className="absolute end-3 top-3 z-10"><button onClick={() => setIsMobileMenuOpen(false)} aria-label={language === 'ar' ? 'إغلاق القائمة' : 'Close menu'} className="rounded-lg border border-white/10 p-2 text-[#d9cba9]"><X className="h-4 w-4" /></button></div>
            {sidebar}
          </motion.aside>
        </motion.div>}
      </AnimatePresence>
    </div>
  );
}
