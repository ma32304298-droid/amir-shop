import { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Link } from 'wouter';
import { supabase } from '@/lib/supabase';
import type { Database } from '@/lib/database.types';
import {
  ArrowLeft, BadgePercent, CheckCircle2, Clock3, Gamepad2,
  Headphones, PlayCircle, Search, ShieldCheck, Sparkles, Tag, Wallet, Zap,
} from 'lucide-react';
import { AutoTopupBanner } from '@/pages/storefront-extra';
import { storeConfig } from '@/lib/store-config';
import { initHomeMotion } from '@/lib/motion-fx';
import { officialGameArtwork, officialAppIcons } from '@/lib/official-art';

type Game = Database['public']['Tables']['games']['Row'];

const gameArtwork = officialGameArtwork;
const gameBadges: Record<string, string> = {
  'pubg mobile': 'الأكثر مبيعاً', 'free fire': 'جديد', efootball: 'خصم', 'fc mobile': 'الأكثر مبيعاً', 'ea fc mobile': 'الأكثر مبيعاً',
};

/** Shown only when the catalog is still empty: names/artwork, no prices, marked coming soon. */
const showcaseGames = [
  { name: 'PUBG Mobile', ar: 'ببجي موبايل', image: 'official/pubg-mobile.webp', badge: 'الأكثر مبيعاً', pos: 'object-center' },
  { name: 'Free Fire', ar: 'فري فاير', image: 'official/free-fire.webp', badge: 'جديد', pos: 'object-center' },
  { name: 'eFootball', ar: 'إي فوتبول', image: 'official/efootball.webp', badge: 'قريباً', pos: 'object-center' },
  { name: 'FC Mobile', ar: 'إف سي موبايل', image: 'official/fc-mobile.webp', badge: 'الأكثر مبيعاً', pos: 'object-center' },
  { name: 'Mobile Legends', ar: 'موبايل ليجندز', image: 'official/mobile-legends.webp', badge: 'قريباً', pos: 'object-center' },
  { name: 'Roblox', ar: 'روبلوكس', image: 'official/roblox.webp', badge: 'قريباً', pos: 'object-[center_30%]' },
  { name: 'Clash of Clans', ar: 'كلاش أوف كلانس', image: 'official/clash-of-clans.webp', badge: 'قريباً', pos: 'object-center' },
  { name: 'Clash Royale', ar: 'كلاش رويال', image: 'official/clash-royale.webp', badge: 'قريباً', pos: 'object-[center_25%]' },
  { name: 'Brawl Stars', ar: 'براول ستارز', image: 'official/brawl-stars.webp', badge: 'قريباً', pos: 'object-center' },
];

const subscriptions = [
  { name: 'Netflix', ar: 'نتفليكس', desc: 'اشتراكات مشاهدة بجودة عالية', mark: 'NETFLIX', markClass: 'text-[#e50914]', accent: 'from-[#2b060a] via-[#160608] to-[#0a0507]', ring: 'border-red-500/30', btn: 'bg-[#e50914] text-white hover:brightness-110' },
  { name: 'Shahid VIP', ar: 'شاهد VIP', desc: 'أفلام ومسلسلات عربية وعالمية', mark: 'shahid', markClass: 'text-white', accent: 'from-[#2a1454] via-[#170b38] to-[#0a0520]', ring: 'border-violet-400/35', btn: 'bg-gradient-to-r from-violet-500 to-fuchsia-600 text-white hover:brightness-110' },
  { name: 'Spotify', ar: 'سبوتيفاي', desc: 'موسيقى وبودكاست بلا إعلانات', mark: 'Spotify', markClass: 'text-[#1ed760]', accent: 'from-[#0a2e18] via-[#071a0f] to-[#040d07]', ring: 'border-emerald-400/30', btn: 'bg-[#1db954] text-black hover:brightness-110' },
  { name: 'AI Subscriptions', ar: 'اشتراكات الذكاء الاصطناعي', desc: 'أدوات إنتاجية واشتراكات معتمدة', mark: 'AI', markClass: 'text-cyan-300', accent: 'from-[#0a2a36] via-[#07161d] to-[#040b0f]', ring: 'border-cyan-400/30', btn: 'bg-gradient-to-r from-cyan-400 to-sky-600 text-black hover:brightness-110' },
];

function asset(path: string) {
  return `${import.meta.env.BASE_URL}${path.replace(/^\//, '')}`;
}

export default function Home() {
  const [games, setGames] = useState<Game[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [availableGameIds, setAvailableGameIds] = useState<Set<number>>(new Set());
  const [search, setSearch] = useState('');
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!rootRef.current) return;
    return initHomeMotion(rootRef.current);
  }, [loading]);

  useEffect(() => {
    let alive = true;
    async function loadGames() {
      try {
        const timeout = new Promise<never>((_, reject) => setTimeout(() => reject(new Error('catalog timeout')), 8000));
        const [gameResult, packageResult] = await Promise.race([Promise.all([
          supabase.from('games').select('*').eq('active', true).order('name'),
          supabase.from('packages').select('game_id').eq('active', true).eq('currency', 'MRU').gt('price', 0),
        ]), timeout]);
        if (gameResult.error) throw gameResult.error;
        if (packageResult.error) throw packageResult.error;
        if (alive) {
          setGames(gameResult.data || []);
          setAvailableGameIds(new Set((packageResult.data || []).map(row => row.game_id).filter((id): id is number => typeof id === 'number')));
          setLoadError('');
        }
      } catch (error) {
        console.error('Could not load storefront catalog:', error);
        if (alive) { setGames([]); setLoadError(''); }
      } finally {
        if (alive) setLoading(false);
      }
    }
    void loadGames();
    return () => { alive = false; };
  }, []);

  const filteredGames = useMemo(
    () => games.filter(game => game.name.toLowerCase().includes(search.trim().toLowerCase())),
    [games, search],
  );
  const deliveryNote = storeConfig.promises.deliveryNote;

  const features = [
    { icon: Zap, title: 'تسليم سريع', desc: deliveryNote || 'تنفيذ الطلب بعد التحقق من الدفع' },
    { icon: Wallet, title: 'دفع محلي', desc: 'بنكيلي • مصرفي • السداد • Binance' },
    { icon: Headphones, title: 'دعم متواصل', desc: 'واتساب • تيليجرام • بريد' },
    { icon: Tag, title: 'أسعار بالأوقية MRU', desc: 'أسعار واضحة دون رسوم خفية' },
  ];

  return (
    <div ref={rootRef} className="marketplace-gold t-page-enter min-w-0 flex-1 overflow-hidden">
      {/* ===== Hero — cinematic artwork matching the approved image ===== */}
      <section className="mx-auto max-w-[1400px] px-4 pt-5 sm:px-6">
        <div className="relative isolate overflow-hidden rounded-[1.6rem] border border-[#c6a15b]/30 shadow-[0_30px_90px_rgba(0,0,0,.6),0_0_60px_rgba(124,92,255,.12)]">
          <img data-gsap="hero-art" src={asset('art/hero.svg')} alt="" aria-hidden="true" fetchPriority="high"
            className="absolute inset-0 h-full w-full object-cover object-[18%_center] sm:object-center" />
          <div className="absolute inset-0 bg-gradient-to-l from-[#07050f]/92 via-[#0a0618]/55 to-transparent" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#07050f]/85 via-transparent to-[#07050f]/25" />
          <div className="relative flex min-h-[430px] flex-col justify-center px-6 py-12 sm:min-h-[460px] sm:px-10 lg:px-14">
            <motion.div initial={{ opacity: 0, y: 22 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .65 }} className="max-w-[620px]">
              <span className="inline-flex items-center gap-2 rounded-full border border-[#d4b56e]/40 bg-black/50 px-4 py-1.5 text-[11px] font-bold text-[#ecd28f] backdrop-blur">
                <Sparkles className="h-3.5 w-3.5" />متجرك الموثوق في موريتانيا
              </span>
              <h1 className="mt-5 text-[2.35rem] font-black leading-[1.25] text-white drop-shadow-[0_4px_24px_rgba(0,0,0,.8)] sm:text-5xl lg:text-[3.6rem]">
                وجهتك الأولى لشحن{' '}
                <span className="bg-gradient-to-l from-[#f6e2a8] via-[#e3c176] to-[#b78b43] bg-clip-text text-transparent">الألعاب</span>
                <br />والخدمات{' '}
                <span className="bg-gradient-to-l from-[#f6e2a8] via-[#e3c176] to-[#b78b43] bg-clip-text text-transparent">الرقمية</span>
              </h1>
              <p className="mt-5 max-w-xl text-sm leading-8 text-white/80 sm:text-base">
                اشحن حسابك واشترك في منصاتك المفضلة، وادفع بسهولة بالمحفظة المحلية — بأسعار بالأوقية وتتبع واضح لطلبك.
              </p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <a href="#games" className="inline-flex items-center justify-center gap-2 t-btn rounded-xl bg-gradient-to-r from-[#f0d48c] to-[#b78b43] px-9 py-4 text-sm font-black text-[#17130b] shadow-[0_14px_44px_rgba(198,161,91,.45)] transition hover:-translate-y-0.5 hover:brightness-110">
                  تسوّق الآن<ArrowLeft className="h-4 w-4" />
                </a>
                <Link href="/offers" className="inline-flex items-center justify-center gap-2 t-btn rounded-xl border border-white/25 bg-black/45 px-8 py-4 text-sm font-bold text-white backdrop-blur transition hover:border-[#d9b96e]/70">
                  <PlayCircle className="h-4 w-4 text-[#e6ca83]" />استكشف العروض
                </Link>
              </div>
              <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3 text-[11px] font-semibold text-white/75">
                <span className="inline-flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-[#e6ca83]" />دفع آمن ومراجعة دقيقة</span>
                <span className="inline-flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-[#e6ca83]" />تتبع واضح للطلب</span>
                <span className="inline-flex items-center gap-2"><BadgePercent className="h-4 w-4 text-[#e6ca83]" />أسعار بالأوقية MRU</span>
              </div>
            </motion.div>
            <div data-gsap="hero-badge" className="pointer-events-none absolute bottom-6 end-6 hidden items-center gap-2 rounded-2xl border border-violet-300/30 bg-[#120a2a]/80 px-4 py-3 shadow-[0_0_34px_rgba(124,92,255,.4)] backdrop-blur lg:flex" aria-hidden="true">
              <Zap className="h-5 w-5 text-[#e9cd85]" />
              <span className="text-[11px] font-black leading-5 text-white">{storeConfig.features.autoTopup.enabled ? 'شحن آلي فوري' : 'الشحن الآلي'}<span className="block text-[10px] font-semibold text-violet-200/80">{storeConfig.features.autoTopup.enabled ? 'متاح الآن' : 'ستتوفر قريباً'}</span></span>
            </div>
          </div>
        </div>
      </section>

      {/* ===== Feature strip ===== */}
      <section className="mx-auto grid max-w-[1400px] grid-cols-1 gap-3 px-4 py-6 sm:grid-cols-2 sm:px-6 xl:grid-cols-4" aria-label="مزايا المتجر">
        {features.map(({ icon: Icon, title, desc }) => (
          <div key={title} data-gsap="feature" className="t-card flex items-center gap-4 rounded-2xl border border-[#c6a15b]/18 bg-gradient-to-br from-[#14101f] to-[#0d0c10] px-5 py-4 shadow-[0_12px_34px_rgba(0,0,0,.3)]">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-[#c6a15b]/30 bg-[#c6a15b]/[.09] text-[#e6ca83] shadow-[0_0_30px_rgba(198,161,91,.35)]"><Icon className="h-6 w-6" /></span>
            <span className="min-w-0">
              <span className="block text-sm font-black text-[#f3e9d7]">{title}</span>
              <span className="mt-0.5 block text-[11px] leading-5 text-[#a99b7e]">{desc}</span>
              {title === 'دفع محلي' && (
                <span className="mt-2 flex flex-wrap gap-1.5">
                  {['Bankily بنكيلي', 'Masrivi مصرفي', 'Sedad السداد'].map(b => (
                    <span key={b} className="rounded-md border border-white/12 bg-white/[.05] px-2 py-0.5 text-[9px] font-bold text-white/75">{b}</span>
                  ))}
                </span>
              )}
            </span>
          </div>
        ))}
      </section>

      {/* ===== Games ===== */}
      <section id="games" className="mx-auto max-w-[1400px] scroll-mt-36 px-4 py-10 sm:px-6">
        <div className="mb-7 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="flex items-center gap-2.5 text-2xl font-black text-[#f6efdf] sm:text-3xl"><Gamepad2 className="h-7 w-7 text-[#d7b86f]" />شحن الألعاب</h2>
            <p className="mt-2 text-xs text-[#93866c]">اختر لعبتك واشحن فوراً — نعرض فقط الباقات المعتمدة بأسعار محلية.</p>
          </div>
          <label className="flex w-full items-center gap-2 rounded-full border border-[#c6a15b]/25 bg-[#11100c] px-4 py-3 sm:w-72">
            <Search className="h-4 w-4 shrink-0 text-[#b99b5d]" />
            <input value={search} onChange={event => setSearch(event.target.value)} placeholder="ابحث عن لعبة…" aria-label="ابحث عن لعبة"
              className="min-w-0 flex-1 bg-transparent text-xs text-[#eee3cd] outline-none placeholder:text-[#94876e]" />
          </label>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 gap-4 min-[520px]:grid-cols-2 xl:grid-cols-4">{[1, 2, 3, 4].map(n => <div key={n} className="t-shimmer aspect-[4/5] animate-pulse rounded-3xl border border-[#c6a15b]/10 bg-[#11100c]" />)}</div>
        ) : loadError ? (
          <div role="alert" className="rounded-3xl border border-amber-500/20 bg-amber-500/[.07] py-12 text-center text-sm text-amber-200">{loadError}</div>
        ) : filteredGames.length === 0 && games.length > 0 ? (
          <div className="rounded-3xl border border-dashed border-[#c6a15b]/20 bg-[#11100c]/70 py-14 text-center text-sm text-[#a99b7e]">لم نعثر على لعبة مطابقة.</div>
        ) : (
          <div className="grid grid-cols-1 gap-4 min-[520px]:grid-cols-2 xl:grid-cols-4">
            {(filteredGames.length ? filteredGames : []).map((game, index) => {
              const art = game.image || gameArtwork[game.name.toLowerCase()] || 'catalog/game-memberships.svg';
              const imageSrc = art.startsWith('http') ? art : asset(art);
              const available = availableGameIds.has(game.id);
              return (
                <motion.article key={game.id} initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: index * .04 }}
                  className="t-card group relative overflow-hidden rounded-3xl border border-[#c6a15b]/25 shadow-[0_18px_45px_rgba(0,0,0,.45)] transition hover:-translate-y-1 hover:border-[#d7b86f]/60 hover:shadow-[0_24px_55px_rgba(124,92,255,.25)]">
                  <div className="relative aspect-[4/3.6] overflow-hidden sm:aspect-[4/3.2]">
                    <img src={imageSrc} alt={game.name} loading="lazy" decoding="async" className="h-full w-full object-cover transition duration-700 group-hover:scale-105"
                      onError={event => { event.currentTarget.src = asset('catalog/game-memberships.svg'); }} />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/92 via-black/35 to-transparent" />
                    <span className="absolute end-3 top-3 rounded-full bg-gradient-to-r from-[#f0d48c] to-[#b78b43] px-2.5 py-1 text-[9px] font-black text-[#17130b] shadow-lg">{available ? (gameBadges[game.name.toLowerCase()] || 'الأكثر مبيعاً') : 'قريباً'}</span>
                    <div className="absolute inset-x-0 bottom-0 p-4">
                    <h3 className="text-base font-black text-white drop-shadow" dir="auto">{game.name}</h3>
                    <p className="mt-1 text-[11px] text-white/70">{available ? 'باقات متاحة ومعتمدة' : 'التحقق من التوفر جارٍ'}</p>
                    {available
                      ? <Link href={`/games/${game.id}`} className="mt-3 flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#f0d48c] to-[#b78b43] py-3 text-xs font-black text-[#17130b] shadow-[0_10px_30px_rgba(198,161,91,.4)] transition hover:brightness-110">اشحن الآن<ArrowLeft className="h-3.5 w-3.5" /></Link>
                      : <span aria-disabled="true" className="mt-3 flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-black/45 py-3 text-xs font-bold text-white/70 backdrop-blur">ستتوفر قريباً<Clock3 className="h-3.5 w-3.5" /></span>}
                    </div>
                  </div>
                </motion.article>
              );
            })}
            {games.length === 0 && showcaseGames
              .filter(game => game.name.toLowerCase().includes(search.trim().toLowerCase()) || game.ar.includes(search.trim()))
              .map((game, index) => (
                <motion.article key={game.name} initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: index * .04 }}
                  className="t-card group relative overflow-hidden rounded-3xl border border-[#c6a15b]/25 shadow-[0_18px_45px_rgba(0,0,0,.45)] transition hover:-translate-y-1 hover:border-[#d7b86f]/60 hover:shadow-[0_24px_55px_rgba(124,92,255,.25)]">
                  <div className="relative aspect-[4/3.6] overflow-hidden sm:aspect-[4/3.2]">
                    <img src={asset(game.image)} alt={game.name} loading="lazy" decoding="async" className={`h-full w-full object-cover ${game.pos} transition duration-700 group-hover:scale-105`} />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/92 via-black/35 to-transparent" />
                    <span className="absolute end-3 top-3 rounded-full bg-gradient-to-r from-[#f0d48c] to-[#b78b43] px-2.5 py-1 text-[9px] font-black text-[#17130b] shadow-lg">{game.badge}</span>
                    <div className="absolute inset-x-0 bottom-0 p-4">
                      <h3 className="text-base font-black text-white drop-shadow">{game.ar} <span className="text-[11px] font-semibold text-white/55" dir="ltr">{game.name}</span></h3>
                      <p className="mt-1 text-[11px] text-white/70">الباقات المعتمدة تظهر عند توفرها</p>
                      <span aria-disabled="true" className="mt-3 flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#f0d48c] to-[#b78b43] py-3 text-xs font-black text-[#17130b] shadow-[0_10px_30px_rgba(198,161,91,.4)]">اشحن الآن — ستتوفر قريباً<Clock3 className="h-3.5 w-3.5" /></span>
                    </div>
                  </div>
                </motion.article>
              ))}
          </div>
        )}
      </section>

      {/* ===== Subscriptions ===== */}
      <section className="mx-auto max-w-[1400px] px-4 py-6 sm:px-6" aria-label="التطبيقات والاشتراكات">
        <div className="mb-7 flex items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-black text-[#f6efdf] sm:text-3xl">التطبيقات والاشتراكات</h2>
            <p className="mt-2 text-xs text-[#93866c]">اشتراكات رسمية بجودة عالية، بأسعار بالأوقية.</p>
          </div>
          <Link href="/apps" className="inline-flex shrink-0 items-center gap-1.5 text-xs font-black text-[#e0c37e] hover:underline">عرض الكل<ArrowLeft className="h-3.5 w-3.5" /></Link>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {subscriptions.map(({ name, ar, desc, mark, markClass, accent, ring, btn }, index) => (
            <motion.article key={name} initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: index * .04 }}
              className={`t-card group relative overflow-hidden rounded-3xl border ${ring} bg-gradient-to-br ${accent} p-6 shadow-[0_18px_45px_rgba(0,0,0,.45)] transition hover:-translate-y-1`}>
              <div className="pointer-events-none absolute -end-10 -top-10 h-36 w-36 rounded-full bg-white/[.07] blur-2xl" aria-hidden="true" />
              <div className="flex items-center gap-3">
                <img src={asset(officialAppIcons[name.toLowerCase()] || 'catalog/app-subscriptions.svg')} alt={name} loading="lazy" decoding="async" className="h-12 w-12 rounded-2xl border border-white/15 object-cover shadow-lg" />
                <p className={`text-2xl font-black tracking-wide ${markClass}`} dir="ltr">{mark}</p>
              </div>
              <h3 className="mt-4 text-lg font-black text-white">{ar}</h3>
              <p className="mt-2 min-h-10 text-xs leading-6 text-white/65">{desc}</p>
              <Link href="/apps" className={`mt-5 flex items-center justify-center gap-2 rounded-xl py-3 text-xs font-black transition ${btn}`}>
                اشترك الآن<ArrowLeft className="h-3.5 w-3.5" />
              </Link>
            </motion.article>
          ))}
        </div>
      </section>

      {/* ===== Auto top-up + support CTA ===== */}
      <section className="mx-auto max-w-[1400px] px-4 pb-14 sm:px-6">
        <AutoTopupBanner />
        <div className="mt-4 flex flex-col items-start gap-4 rounded-3xl border border-[#c6a15b]/18 bg-[#100e14] px-6 py-7 sm:flex-row sm:items-center sm:px-8">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-[#c6a15b]/30 bg-[#c6a15b]/[.09] text-[#e6ca83]"><Headphones className="h-6 w-6" /></span>
          <div className="min-w-0 flex-1">
            <h2 className="text-base font-black text-[#f3e9d7]">تحتاج مساعدة في طلبك؟</h2>
            <p className="mt-1 text-xs leading-6 text-[#a99b7e]">دعم عبر واتساب وتيليجرام والبريد — اختر قناتك من صفحة الدعم.</p>
          </div>
          <Link href="/support" className="shrink-0 rounded-xl border border-[#d7b86f]/40 bg-[#d7b86f]/[.08] px-6 py-3 text-xs font-black text-[#ecd28f] transition hover:bg-[#d7b86f]/[.16]">تواصل مع الدعم</Link>
        </div>
      </section>
    </div>
  );
}
