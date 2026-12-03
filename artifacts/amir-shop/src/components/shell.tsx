import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useLocation } from 'wouter';
import { Gamepad2, Menu, X, User, Globe2 } from 'lucide-react';
import { NotificationsCenter } from '@/components/notifications-center';
import { motion, AnimatePresence } from 'framer-motion';

const languages = ['ar', 'en', 'fr'] as const;
const languageLabels: Record<string, string> = { ar: 'العربية', en: 'English', fr: 'Français' };

export function Shell({ children }: { children: React.ReactNode }) {
  const { t, i18n } = useTranslation();
  const [location] = useLocation();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const isRTL = i18n.language === 'ar';

  useEffect(() => {
    document.documentElement.dir = isRTL ? 'rtl' : 'ltr';
    document.documentElement.lang = i18n.language;
    document.documentElement.classList.add('dark');
  }, [i18n.language, isRTL]);

  const cycleLanguage = () => {
    const index = languages.indexOf((i18n.language as typeof languages[number]) || 'ar');
    i18n.changeLanguage(languages[(index + 1) % languages.length]);
  };

  const navLinks = [
    { href: '/', label: t('nav.home') },
    { href: '/orders', label: t('nav.myOrders') },
    { href: '/account', label: t('nav.account') },
  ];

  return (
    <div className="min-h-[100dvh] flex flex-col bg-background text-foreground font-sans">
      <header className="sticky top-0 z-50 w-full border-b border-white/[0.08] bg-[#090910]/85 backdrop-blur-xl">
        <div className="container mx-auto px-4 h-[72px] flex items-center justify-between">
          <Link href="/" className="flex items-center gap-3 group">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-violet-400/30 bg-violet-500/10 text-violet-300 shadow-[0_0_25px_rgba(124,58,237,.15)]"><Gamepad2 className="w-6 h-6" /></span>
            <span className="font-black text-lg tracking-[.12em] text-white">AMIR<span className="text-violet-400">SHOP</span><small className="block text-[9px] tracking-normal font-medium text-slate-400 mt-0.5">DIGITAL STORE • MAURITANIA</small></span>
          </Link>
          <nav className="hidden md:flex items-center gap-4">
            {navLinks.map(link => <Link key={link.href} href={link.href} className={`text-sm font-semibold transition-colors hover:text-cyan-300 ${location === link.href ? 'text-cyan-300' : 'text-slate-400'}`}>{link.label}</Link>)}
            <NotificationsCenter />
            <button onClick={cycleLanguage} className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3 py-2 text-xs font-semibold text-slate-300 hover:border-cyan-300/30 hover:text-white"><Globe2 className="w-4 h-4" />{languageLabels[i18n.language] || 'العربية'}</button>
            <Link href="/account" className="rounded-xl bg-violet-500/10 p-2.5 text-violet-300 hover:bg-violet-500/20" title={t('nav.account')}><User className="w-5 h-5" /></Link>
          </nav>
          <button className="md:hidden p-2 text-white/80 hover:text-white" aria-label="فتح القائمة" onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}>{isMobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}</button>
        </div>
        <AnimatePresence>
          {isMobileMenuOpen && <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="md:hidden border-t border-white/10 bg-[#090910]/95 backdrop-blur-xl">
            <nav className="container mx-auto px-4 py-4 flex flex-col gap-2">
              {navLinks.map(link => <Link key={link.href} href={link.href} onClick={() => setIsMobileMenuOpen(false)} className={`py-3 text-base font-semibold ${location === link.href ? 'text-cyan-300' : 'text-slate-300'}`}>{link.label}</Link>)}
              <div className="flex items-center gap-3 border-t border-white/10 pt-3"><NotificationsCenter /><span className="text-sm text-slate-300">الإشعارات</span></div>
              <button onClick={() => { cycleLanguage(); setIsMobileMenuOpen(false); }} className="mt-2 flex items-center gap-2 border-t border-white/10 pt-4 text-sm text-slate-300"><Globe2 className="w-4 h-4" /> اللغة: {languageLabels[i18n.language] || 'العربية'} — تغيير اللغة</button>
            </nav>
          </motion.div>}
        </AnimatePresence>
      </header>
      <main className="flex-1 flex flex-col relative">{children}</main>
      <footer className="border-t border-white/[0.08] bg-[#08080e] py-10 mt-auto">
        <div className="container mx-auto px-4">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-5">
            <div className="flex items-center gap-3"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-500/10 text-violet-300"><Gamepad2 className="w-6 h-6" /></span><div><div className="font-black tracking-widest text-white">AMIR<span className="text-violet-400">SHOP</span></div><p className="text-xs text-slate-400 mt-1">متجر أمير الرقمي الموريتاني 🇲🇷</p></div></div>
            <div className="flex items-center gap-5 text-xs text-slate-400"><Link href="/" className="hover:text-white">الرئيسية</Link><Link href="/orders" className="hover:text-white">طلباتي</Link><Link href="/account" className="hover:text-white">حسابي</Link></div>
            <p className="text-xs text-slate-400">© {new Date().getFullYear()} Amir Shop. جميع الحقوق محفوظة.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
