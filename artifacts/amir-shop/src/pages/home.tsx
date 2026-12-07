import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import { Link } from 'wouter';
import { supabase } from '@/lib/supabase';
import { Database } from '@/lib/database.types';
import {
  ArrowLeft, ArrowUpLeft, BookOpen, CalendarDays, CheckCircle2, Clock3, Crown, Gamepad2, Gift,
  Headphones, Layers3, Search, ShieldCheck, Smartphone, Sparkles, Zap,
} from 'lucide-react';

type Game = Database['public']['Tables']['games']['Row'];

const categoryCards = [
  { title: 'شحن الألعاب', en: 'Game top-ups', fr: 'Recharge de jeux', subtitle: 'PUBG Mobile • Free Fire • eFootball • FC Mobile', image: 'catalog/game-memberships.svg', icon: Gamepad2, status: 'تصفح الألعاب', href: '#games', available: true },
  { title: 'اشتراكات الألعاب', en: 'Game subscriptions', fr: 'Abonnements jeux', subtitle: 'عضويات ومزايا الألعاب', image: 'catalog/game-memberships.svg', icon: Layers3, status: 'قريبًا', href: '/catalog?category=game_subscription', available: false },
  { title: 'اشتراكات التطبيقات', en: 'App subscriptions', fr: 'Abonnements apps', subtitle: 'خدمات وتطبيقات رقمية مختارة', image: 'catalog/app-subscriptions.svg', icon: Smartphone, status: 'قريبًا', href: '/catalog?category=app_subscription', available: false },
  { title: 'اشتراكات الذكاء الاصطناعي', en: 'AI subscriptions', fr: 'Abonnements IA', subtitle: 'أدوات إنتاجية واشتراكات معتمدة', image: 'catalog/app-subscriptions.svg', icon: Sparkles, status: 'قريبًا', href: '/catalog?category=ai_subscription', available: false },
  { title: 'بطاقات الهدايا والأكواد', en: 'Gift cards & codes', fr: 'Cartes cadeaux & codes', subtitle: 'أكواد رقمية حسب المنطقة', image: 'catalog/gift-cards.svg', icon: Gift, status: 'قريبًا', href: '/catalog?category=gift_card', available: false },
  { title: 'VPN والأمان', en: 'VPN & security', fr: 'VPN & sécurité', subtitle: 'حماية وخصوصية رقمية', image: 'catalog/app-subscriptions.svg', icon: ShieldCheck, status: 'قريبًا', href: '/catalog?category=vpn_security', available: false },
  { title: 'خدمات SMM', en: 'SMM services', fr: 'Services SMM', subtitle: 'خدمات رقمية للحسابات الاجتماعية', image: 'catalog/app-subscriptions.svg', icon: Layers3, status: 'قريبًا', href: '/catalog?category=smm_panel', available: false },
  { title: 'رسائل SMS و OTP', en: 'SMS & OTP', fr: 'SMS & OTP', subtitle: 'خدمات تحقق ورسائل رقمية', image: 'catalog/app-subscriptions.svg', icon: Smartphone, status: 'قريبًا', href: '/catalog?category=sms_otp', available: false },
  { title: 'أدوات التصميم والإبداع', en: 'Creative suite', fr: 'Outils créatifs', subtitle: 'اشتراكات التصميم والإنتاج', image: 'catalog/app-subscriptions.svg', icon: Sparkles, status: 'قريبًا', href: '/catalog?category=creative_suite', available: false },
  { title: 'البرامج والأدوات', en: 'Software & tools', fr: 'Logiciels & outils', subtitle: 'أدوات وبرامج رقمية', image: 'catalog/app-subscriptions.svg', icon: Layers3, status: 'قريبًا', href: '/catalog?category=software_tools', available: false },
  { title: 'التعليم والدورات', en: 'Courses & learning', fr: 'Cours & formation', subtitle: 'تعلم وخدمات تعليمية رقمية', image: 'catalog/app-subscriptions.svg', icon: BookOpen, status: 'قريبًا', href: '/catalog?category=courses_learning', available: false },
  { title: 'الفعاليات والخدمات', en: 'Events & services', fr: 'Événements & services', subtitle: 'خدمات رقمية إضافية', image: 'catalog/app-subscriptions.svg', icon: CalendarDays, status: 'قريبًا', href: '/catalog?category=events', available: false },

  { title: 'خدمات رقمية أخرى', en: 'More digital services', fr: 'Autres services numériques', subtitle: 'خدمات رقمية يتم التحقق منها', image: 'catalog/app-subscriptions.svg', icon: Zap, status: 'قريبًا', href: '/catalog?category=other', available: false },
];

const gameArtwork: Record<string, string> = {
  'pubg mobile': 'catalog/pubg-mobile.svg',
  'free fire': 'catalog/free-fire.svg',
  'efootball': 'catalog/efootball.svg',
  'fc mobile': 'catalog/fc-mobile.svg',\n  'ea fc mobile': 'catalog/fc-mobile.svg',
  'mobile legends': 'catalog/mobile-legends.svg',
  'mobile legends: bang bang': 'catalog/mobile-legends.svg',
  roblox: 'catalog/roblox.svg',
  'clash of clans': 'catalog/clash-of-clans.svg',
  'brawl stars': 'catalog/brawl-stars.svg',
  'clash royale': 'catalog/clash-royale.svg',
};

function asset(path: string) {
  return `${import.meta.env.BASE_URL}${path.replace(/^\//, '')}`;
}

export default function Home() {
  const { i18n } = useTranslation();
  const [games, setGames] = useState<Game[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [availableGameIds, setAvailableGameIds] = useState<Set<number>>(new Set());
  const [search, setSearch] = useState('');
  const language = (i18n.resolvedLanguage || i18n.language || 'ar').split('-')[0];
  const isArabic = language === 'ar';

  const copy = language === 'en'
    ? {
        eyebrow: 'THE PREMIUM DIGITAL MARKETPLACE',
        title: 'Your digital world,', titleAccent: 'beautifully delivered.',
        description: 'A curated destination for game top-ups and verified digital products. Clear MRU pricing, careful payment review, and a better way to shop.',
        browse: 'Explore the marketplace', account: 'My account',
        assurance: ['Verified offers', 'Transparent MRU prices', 'Human support'],
        categories: 'Explore by category', categoriesSub: 'A growing collection of digital essentials',
        games: 'Popular game top-ups', gamesSub: 'Only packages approved for availability and local pricing appear here.',
        search: 'Search games…', noResults: 'No matching games found.',
        preparing: 'Our digital catalog is being prepared. Verified products will appear here.',
        available: 'Verified packages available', soon: 'Availability being verified',
        viewPackages: 'View packages', coming: 'Coming soon',
        trust: ['Carefully reviewed payments', 'Clear order tracking', 'Local customer support'],
        next: 'More digital products are on the way',
        nextDesc: 'Subscriptions, gift cards, and digital codes will appear after regional availability, supplier rights, and delivery are verified.',
        mru: 'Prices in MRU',
      }
    : language === 'fr'
      ? {
          eyebrow: 'LE MARKETPLACE NUMÉRIQUE PREMIUM',
          title: 'Votre univers numérique,', titleAccent: 'livré avec élégance.',
          description: 'Une destination sélectionnée pour les recharges de jeux et les produits numériques vérifiés. Prix clairs en MRU, contrôle des paiements et achat simplifié.',
          browse: 'Explorer la boutique', account: 'Mon compte',
          assurance: ['Offres vérifiées', 'Prix transparents en MRU', 'Assistance humaine'],
          categories: 'Explorer par catégorie', categoriesSub: 'Une collection numérique en expansion',
          games: 'Recharges de jeux populaires', gamesSub: 'Seuls les forfaits vérifiés et tarifés localement sont affichés.',
          search: 'Rechercher un jeu…', noResults: 'Aucun jeu correspondant.',
          preparing: 'Notre catalogue numérique est en préparation.',
          available: 'Forfaits vérifiés disponibles', soon: 'Disponibilité en vérification',
          viewPackages: 'Voir les forfaits', coming: 'Bientôt',
          trust: ['Paiements contrôlés', 'Suivi clair des commandes', 'Assistance locale'],
          next: 'D’autres produits numériques arrivent',
          nextDesc: 'Les abonnements, cartes cadeaux et codes apparaîtront après vérification de leur disponibilité régionale et de leur livraison.',
          mru: 'Prix en MRU',
        }
      : {
          eyebrow: 'السوق الرقمي الفاخر',
          title: 'عالمك الرقمي،', titleAccent: 'بتجربة تليق بك.',
          description: 'وجهتك الموريتانية لشحن الألعاب والمنتجات الرقمية المعتمدة. أسعار واضحة بالأوقية الجديدة، مراجعة دقيقة للدفع، وتجربة شراء راقية.',
          browse: 'اكتشف المتجر', account: 'حسابي وطلباتي',
          assurance: ['عروض يتم التحقق منها', 'أسعار واضحة بالأوقية', 'دعم بشري محلي'],
          categories: 'تسوق حسب الفئة', categoriesSub: 'كل احتياجاتك الرقمية في مكان واحد',
          games: 'أشهر شحنات الألعاب', gamesSub: 'نعرض فقط الباقات التي تم اعتماد توفرها وسعرها محليًا.',
          search: 'ابحث عن لعبة…', noResults: 'لم نعثر على لعبة مطابقة.',
          preparing: 'نعمل على تجهيز كتالوج الألعاب. ستظهر هنا المنتجات المعتمدة فقط.',
          available: 'باقات متاحة ومعتمدة', soon: 'التحقق من التوفر جارٍ',
          viewPackages: 'عرض الباقات', coming: 'قريبًا',
          trust: ['مراجعة دقيقة للمدفوعات', 'متابعة واضحة للطلبات', 'دعم محلي للعملاء'],
          next: 'المزيد من المنتجات الرقمية قادم',
          nextDesc: 'ستظهر الاشتراكات وبطاقات الهدايا والأكواد بعد التحقق من توفرها في موريتانيا ومصدرها وطريقة تسليمها.',
          mru: 'الأسعار بالأوقية الجديدة',
        };

  useEffect(() => {
    let alive = true;
    async function loadGames() {
      try {
        const [gameResult, packageResult] = await Promise.all([
          supabase.from('games').select('*').eq('active', true).order('name'),
          supabase.from('packages').select('game_id').eq('active', true).eq('currency', 'MRU').gt('price', 0),
        ]);
        if (gameResult.error) throw gameResult.error;
        if (packageResult.error) throw packageResult.error;
        if (alive) {
          setGames(gameResult.data || []);
          setAvailableGameIds(new Set((packageResult.data || []).map(row => row.game_id).filter((id): id is number => typeof id === 'number')));
          setLoadError('');
        }
      } catch (error) {
        console.error('Could not load storefront catalog:', error);
        if (alive) setLoadError(isArabic ? 'تعذر تحميل الكتالوج الآن. حاول مرة أخرى لاحقًا.' : 'The catalog could not be loaded. Please try again later.');
      } finally {
        if (alive) setLoading(false);
      }
    }
    void loadGames();
    return () => { alive = false; };
  }, [isArabic]);

  const filteredGames = useMemo(
    () => games.filter(game => game.name.toLowerCase().includes(search.trim().toLowerCase())),
    [games, search],
  );

  return (
    <div className="marketplace-gold min-w-0 flex-1 overflow-hidden">
      <section className="relative isolate overflow-hidden border-b border-[#c6a15b]/15">
        <div className="marketplace-hero-glow pointer-events-none absolute inset-0" />
        <div className="pointer-events-none absolute inset-0 opacity-[.08]" style={{ backgroundImage: 'linear-gradient(rgba(218,190,126,.35) 1px, transparent 1px), linear-gradient(90deg, rgba(218,190,126,.35) 1px, transparent 1px)', backgroundSize: '54px 54px', maskImage: 'linear-gradient(to bottom, black, transparent 88%)' }} />
        <div className="relative mx-auto grid max-w-[1320px] items-center gap-10 px-5 py-14 sm:px-8 md:py-20 lg:grid-cols-[1.05fr_.95fr] lg:gap-8 lg:px-12">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .65 }} className="relative z-10 text-center lg:text-start">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-[#d4b56e]/30 bg-[#d4b56e]/[.08] px-4 py-2 text-[10px] font-bold tracking-[.16em] text-[#e4c77f] sm:text-xs">
              <span className="h-1.5 w-1.5 rounded-full bg-[#e7c978] shadow-[0_0_12px_#e7c978]" />
              {copy.eyebrow}
            </div>
            <p className="mb-2 text-xs font-semibold tracking-[.18em] text-[#bba16a]">AMIR SHOP · 🇲🇷 MAURITANIA</p>
            <h1 className="mx-auto max-w-3xl text-4xl font-black leading-[1.25] tracking-tight text-[#f6efdf] sm:text-5xl md:text-6xl lg:mx-0">
              {copy.title}<br />
              <span className="bg-gradient-to-l from-[#f0d99c] via-[#c6a15b] to-[#8e6b2f] bg-clip-text text-transparent">{copy.titleAccent}</span>
            </h1>
            <p className="mx-auto mt-6 max-w-xl text-sm leading-8 text-[#b9ad96] sm:text-base lg:mx-0">{copy.description}</p>
            <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row lg:justify-start">
              <a href="#games" className="inline-flex items-center justify-center gap-3 rounded-xl bg-gradient-to-r from-[#e4c77f] to-[#b78b43] px-7 py-4 text-sm font-black text-[#17130b] shadow-[0_12px_42px_rgba(198,161,91,.18)] transition hover:-translate-y-1 hover:brightness-110">
                {copy.browse}<ArrowLeft className="h-4 w-4" />
              </a>
              <Link href="/account" className="inline-flex items-center justify-center rounded-xl border border-[#c6a15b]/30 bg-white/[.025] px-7 py-4 text-sm font-bold text-[#e5d6b5] transition hover:border-[#d9b96e]/60 hover:bg-[#c6a15b]/[.07]">{copy.account}</Link>
            </div>
            <div className="mt-9 flex flex-wrap justify-center gap-x-5 gap-y-3 text-[11px] text-[#b7aa8e] lg:justify-start">
              {copy.assurance.map((item, index) => <span key={item} className="inline-flex items-center gap-2"><ShieldCheck className="h-3.5 w-3.5 text-[#d3b46b]" />{item}</span>)}
            </div>
          </motion.div>

          <motion.div initial={{ opacity: 0, scale: .94, x: -12 }} animate={{ opacity: 1, scale: 1, x: 0 }} transition={{ duration: .8, delay: .1 }} className="relative mx-auto w-full max-w-[520px]">
            <div className="absolute inset-8 rounded-full bg-[#c6a15b]/15 blur-[90px]" />
            <div className="relative mx-auto flex aspect-square max-h-[460px] items-center justify-center">
              <div className="absolute h-[82%] w-[82%] rounded-full border border-[#d2b46e]/20 shadow-[0_0_100px_rgba(198,161,91,.10),inset_0_0_70px_rgba(198,161,91,.06)]" />
              <div className="absolute h-[66%] w-[66%] rotate-45 rounded-[2.5rem] border border-[#d2b46e]/20 bg-gradient-to-br from-[#d6b66c]/[.12] via-[#17140e]/80 to-[#8b642a]/[.08] shadow-[0_0_70px_rgba(198,161,91,.12)]" />
              <div className="relative z-10 flex h-36 w-36 items-center justify-center rounded-[2.4rem] border border-[#e6cb87]/50 bg-gradient-to-br from-[#e1c47a]/25 via-[#17130b] to-[#8b642a]/25 shadow-[0_0_65px_rgba(198,161,91,.22)] sm:h-44 sm:w-44">
                <Crown className="h-20 w-20 text-[#e6ca83] drop-shadow-[0_0_24px_rgba(230,202,131,.5)] sm:h-24 sm:w-24" strokeWidth={1.15} />
              </div>
              <div className="absolute left-[8%] top-[18%] w-[29%] rotate-[-8deg] overflow-hidden rounded-2xl border border-[#d2b46e]/30 bg-[#100f0b] shadow-2xl"><img src={asset('catalog/pubg-mobile.svg')} alt="PUBG Mobile" className="aspect-[4/5] w-full object-cover opacity-90" /></div>
              <div className="absolute right-[5%] top-[20%] w-[27%] rotate-[9deg] overflow-hidden rounded-2xl border border-[#d2b46e]/30 bg-[#100f0b] shadow-2xl"><img src={asset('catalog/free-fire.svg')} alt="Free Fire" className="aspect-[4/5] w-full object-cover opacity-90" /></div>
              <div className="absolute bottom-[12%] left-[15%] w-[25%] rotate-[7deg] overflow-hidden rounded-2xl border border-[#d2b46e]/30 bg-[#100f0b] shadow-2xl"><img src={asset('catalog/efootball.svg')} alt="eFootball" className="aspect-[4/5] w-full object-cover opacity-90" /></div>
              <div className="absolute bottom-[10%] right-[13%] w-[24%] rotate-[-7deg] overflow-hidden rounded-2xl border border-[#d2b46e]/30 bg-[#100f0b] shadow-2xl"><img src={asset('catalog/fc-mobile.svg')} alt="FC Mobile" className="aspect-[4/5] w-full object-cover opacity-90" /></div>
              <div className="absolute bottom-[2%] left-1/2 -translate-x-1/2 rounded-full border border-[#d2b46e]/25 bg-[#0d0c09]/90 px-4 py-2 text-[10px] font-bold tracking-[.18em] text-[#d9bf7e] shadow-xl">DIGITAL · PREMIUM · LOCAL</div>
            </div>
          </motion.div>
        </div>
      </section>

      <section className="mx-auto grid max-w-[1320px] grid-cols-1 gap-3 px-5 py-7 sm:grid-cols-3 sm:px-8 lg:px-12">
        {copy.trust.map((item, index) => {
          const Icon = [CheckCircle2, Clock3, Headphones][index];
          return <div key={item} className="flex items-center gap-3 rounded-xl border border-[#c6a15b]/15 bg-[#11100c] px-4 py-4"><span className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#c6a15b]/20 bg-[#c6a15b]/[.08] text-[#d7b86f]"><Icon className="h-5 w-5" /></span><span className="text-xs font-semibold text-[#c6b99e]">{item}</span></div>;
        })}
      </section>

      <section className="mx-auto max-w-[1320px] px-5 py-12 sm:px-8 lg:px-12">
        <div className="mb-7 flex items-end justify-between gap-4">
          <div><p className="mb-2 text-[10px] font-bold tracking-[.22em] text-[#b99b5d]">DISCOVER AMIR SHOP</p><h2 className="text-2xl font-black text-[#f1e7d3] sm:text-3xl">{copy.categories}</h2><p className="mt-2 text-xs text-[#93866c]">{copy.categoriesSub}</p></div>
          <span className="hidden rounded-full border border-[#c6a15b]/20 px-3 py-2 text-[10px] text-[#bda775] sm:inline-flex">{copy.mru}</span>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
          {categoryCards.map(({ title, en, fr, subtitle, image, icon: Icon, status, href, available }, index) => {
            const label = language === 'en' ? en : language === 'fr' ? fr : title;
            const card = <motion.div initial={{ opacity: 0, y: 15 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: index * .045 }} className={`group relative min-h-[190px] overflow-hidden rounded-2xl border border-[#c6a15b]/15 bg-[#11100c] p-4 transition ${available ? 'hover:-translate-y-1 hover:border-[#d7b86f]/50' : 'opacity-75'}`}>
              <div className="absolute -end-8 -top-10 h-32 w-32 rounded-full bg-[#c6a15b]/[.08] blur-2xl transition group-hover:bg-[#c6a15b]/[.16]" />
              <img src={asset(image)} alt="" loading="lazy" decoding="async" className="absolute bottom-0 end-0 h-28 w-28 object-cover opacity-[.13] transition duration-700 group-hover:scale-110 group-hover:opacity-[.22]" />
              <div className="relative flex h-full flex-col">
                <span className="mb-5 flex h-10 w-10 items-center justify-center rounded-xl border border-[#c6a15b]/25 bg-[#c6a15b]/[.08] text-[#d7b86f]"><Icon className="h-5 w-5" /></span>
                <h3 className="text-sm font-extrabold leading-6 text-[#eee3cd]">{label}</h3>
                <p className="mt-1 text-[10px] leading-5 text-[#8f836c]">{subtitle}</p>
                <span className="mt-auto inline-flex items-center gap-1.5 pt-4 text-[10px] font-bold text-[#c8aa68]">{available ? status : copy.coming}<ArrowUpLeft className="h-3 w-3" /></span>
              </div>
            </motion.div>;
            return available ? <a href={href} key={title}>{card}</a> : <Link href={href} key={title} aria-label={label + ' — ' + copy.coming}>{card}</Link>;
          })}
        </div>
      </section>

      <section id="games" className="mx-auto max-w-[1320px] scroll-mt-28 px-5 py-12 sm:px-8 lg:px-12">
        <div className="mb-8 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div><p className="mb-2 text-[10px] font-bold tracking-[.22em] text-[#b99b5d]">GAME TOP-UPS</p><h2 className="text-2xl font-black text-[#f1e7d3] sm:text-3xl">{copy.games}</h2><p className="mt-2 max-w-xl text-xs leading-6 text-[#93866c]">{copy.gamesSub}</p></div>
          <label className="flex w-full items-center gap-2 rounded-xl border border-[#c6a15b]/20 bg-[#11100c] px-4 py-3 sm:w-64"><Search className="h-4 w-4 text-[#b99b5d]" /><input value={search} onChange={event => setSearch(event.target.value)} placeholder={copy.search} aria-label={copy.search} className="w-full bg-transparent text-xs text-[#eee3cd] outline-none placeholder:text-[#94876e]" /></label>
        </div>
        {loading ? <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-4">{[1,2,3,4].map(n => <div key={n} className="aspect-[4/5] animate-pulse rounded-2xl border border-[#c6a15b]/10 bg-[#11100c]" />)}</div> :
          loadError ? <div role="alert" className="rounded-2xl border border-amber-500/20 bg-amber-500/[.07] py-10 text-center text-sm text-amber-200">{loadError}</div> :
          filteredGames.length === 0 ? <div className="rounded-2xl border border-dashed border-[#c6a15b]/20 bg-[#11100c]/70 py-14 text-center text-sm text-[#a99b7e]">{games.length ? copy.noResults : copy.preparing}</div> :
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-4">
            {filteredGames.map((game, index) => {
              const art = game.image || gameArtwork[game.name.toLowerCase()] || 'catalog/game-memberships.svg';
              const imageSrc = art.startsWith('http') ? art : asset(art);
              const available = availableGameIds.has(game.id);
              return <motion.article key={game.id} initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: index * .04 }} className="group overflow-hidden rounded-2xl border border-[#c6a15b]/15 bg-[#11100c] shadow-[0_16px_40px_rgba(0,0,0,.2)] transition hover:-translate-y-1 hover:border-[#d7b86f]/45">
                <div className="relative aspect-[4/4.5] overflow-hidden bg-[#18150f]"><img src={imageSrc} alt={game.name} loading="lazy" decoding="async" className="h-full w-full object-cover transition duration-700 group-hover:scale-105" onError={event => { event.currentTarget.src = asset('catalog/game-memberships.svg'); }} /><div className="absolute inset-0 bg-gradient-to-t from-[#080807] via-transparent to-transparent" /><span className="absolute end-3 top-3 rounded-full border border-[#d7b86f]/25 bg-[#090908]/75 px-2.5 py-1 text-[9px] font-bold tracking-[.1em] text-[#e0c37e]">GAME TOP-UP</span></div>
                <div className="p-4"><h3 className="text-sm font-extrabold text-[#eee3cd]">{game.name}</h3><p className="mt-1 text-[10px] text-[#95886e]">{available ? copy.available : copy.soon}</p>{available ? <Link href={`/games/${game.id}`} className="mt-4 flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#e4c77f] to-[#b78b43] py-3 text-xs font-black text-[#17130b] transition hover:brightness-110">{copy.viewPackages}<ArrowLeft className="h-3.5 w-3.5" /></Link> : <span aria-disabled="true" className="mt-4 flex items-center justify-center gap-2 rounded-xl border border-white/[.08] bg-white/[.025] py-3 text-xs font-bold text-[#857a65]">{copy.coming}<Clock3 className="h-3.5 w-3.5" /></span>}</div>
              </motion.article>;
            })}
          </div>}
      </section>

      <section className="mx-auto mb-14 max-w-[1320px] px-5 sm:px-8 lg:px-12">
        <div className="relative overflow-hidden rounded-3xl border border-[#c6a15b]/20 bg-gradient-to-br from-[#19150d] via-[#100f0b] to-[#0b0b09] px-6 py-10 text-center sm:px-10">
          <div className="absolute -end-16 -top-20 h-64 w-64 rounded-full bg-[#c6a15b]/10 blur-[80px]" />
          <div className="relative mx-auto max-w-2xl"><span className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl border border-[#c6a15b]/25 bg-[#c6a15b]/[.08] text-[#d7b86f]"><Sparkles className="h-6 w-6" /></span><h2 className="text-xl font-black text-[#f0e5ce] sm:text-2xl">{copy.next}</h2><p className="mt-3 text-xs leading-7 text-[#a99b7e] sm:text-sm">{copy.nextDesc}</p></div>
        </div>
      </section>
    </div>
  );
}
