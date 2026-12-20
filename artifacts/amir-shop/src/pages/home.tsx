import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Link } from 'wouter';
import { supabase } from '@/lib/supabase';
import type { Database } from '@/lib/database.types';
import {
  ArrowLeft, BadgePercent, Bot, CheckCircle2, Clapperboard, Clock3, Gamepad2,
  Headphones, Music2, PlayCircle, Search, ShieldCheck, Sparkles, Tag, Wallet, Zap,
} from 'lucide-react';
import { AutoTopupBanner } from '@/pages/storefront-extra';
import { storeConfig } from '@/lib/store-config';

type Game = Database['public']['Tables']['games']['Row'];

const gameArtwork: Record<string, string> = {
  'pubg mobile': 'catalog/pubg-mobile.svg',
  'free fire': 'catalog/free-fire.svg',
  efootball: 'catalog/efootball.svg',
  'fc mobile': 'catalog/fc-mobile.svg',
  'ea fc mobile': 'catalog/fc-mobile.svg',
};

/** Shown only when the catalog is still empty: names/artwork, no prices, marked coming soon. */
const showcaseGames = [
  { name: 'PUBG Mobile', ar: 'ببجي موبايل', image: 'catalog/pubg-mobile.svg' },
  { name: 'Free Fire', ar: 'فري فاير', image: 'catalog/free-fire.svg' },
  { name: 'eFootball', ar: 'إي فوتبول', image: 'catalog/efootball.svg' },
  { name: 'FC Mobile', ar: 'إف سي موبايل', image: 'catalog/fc-mobile.svg' },
];

const subscriptions = [
  { name: 'Netflix', ar: 'نتفليكس', desc: 'اشتراكات مشاهدة بجودة عالية', icon: Clapperboard, accent: 'from-[#3a0d12] to-[#160608]', ring: 'border-red-500/25' },
  { name: 'Shahid VIP', ar: 'شاهد VIP', desc: 'أفلام ومسلسلات عربية وعالمية', icon: Clapperboard, accent: 'from-[#241243] to-[#0d0722]', ring: 'border-violet-500/30' },
  { name: 'AI Subscriptions', ar: 'اشتراكات الذكاء الاصطناعي', desc: 'أدوات إنتاجية واشتراكات معتمدة', icon: Bot, accent: 'from-[#0d2b33] to-[#061418]', ring: 'border-cyan-500/25' },
  { name: 'Spotify', ar: 'سبوتيفاي', desc: 'موسيقى وبودكاست بلا إعلانات', icon: Music2, accent: 'from-[#0c2b18] to-[#05140b]', ring: 'border-emerald-500/25' },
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
        if (alive) setLoadError('تعذر تحميل الكتالوج الآن. حاول مرة أخرى لاحقاً.');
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
    <div className="marketplace-gold min-w-0 flex-1 overflow-hidden">
      {/* ===== Hero — matches the approved storefront image ===== */}
      <section className="mx-auto max-w-[1400px] px-4 pt-6 sm:px-6">
        <div className="relative isolate overflow-hidden rounded-[2rem] border border-[#c6a15b]/25 shadow-[0_30px_90px_rgba(0,0,0,.55)]">
          <img src={asset('catalog/pubg-mobile.svg')} alt="" aria-hidden="true"
            className="absolute inset-0 h-full w-full object-cover object-[20%_center] opacity-45" />
          <div className="absolute inset-0 bg-gradient-to-l from-[#0a0812]/95 via-[#0d0a18]/80 to-[#1a0f2e]/35" />
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_85%_20%,rgba(124,92,255,.28),transparent_45%),radial-gradient(ellipse_at_15%_90%,rgba(198,161,91,.18),transparent_45%)]" />
          <div className="relative grid items-center gap-8 px-6 py-12 sm:px-10 md:py-16 lg:grid-cols-[1.1fr_.9fr] lg:px-14">
            <motion.div initial={{ opacity: 0, y: 22 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .65 }}>
              <span className="inline-flex items-center gap-2 rounded-full border border-[#d4b56e]/35 bg-black/40 px-4 py-1.5 text-[11px] font-bold text-[#ecd28f]">
                <Sparkles className="h-3.5 w-3.5" />متجرك الموثوق في موريتانيا
              </span>
              <h1 className="mt-5 max-w-2xl text-4xl font-black leading-[1.3] text-white sm:text-5xl lg:text-[3.4rem]">
                وجهتك الأولى لشحن{' '}
                <span className="bg-gradient-to-l from-[#f0d99c] via-[#d9b96e] to-[#b78b43] bg-clip-text text-transparent">الألعاب</span>
                <br />والخدمات{' '}
                <span className="bg-gradient-to-l from-[#f0d99c] via-[#d9b96e] to-[#b78b43] bg-clip-text text-transparent">الرقمية</span>
              </h1>
              <p className="mt-5 max-w-xl text-sm leading-8 text-white/70 sm:text-base">
                اشحن حسابك واشترك في منصاتك المفضلة، وادفع بسهولة بالمحفظة المحلية — بأسعار بالأوقية وتتبع واضح لطلبك.
              </p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <a href="#games" className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#e9cd85] to-[#b78b43] px-8 py-4 text-sm font-black text-[#17130b] shadow-[0_14px_44px_rgba(198,161,91,.35)] transition hover:-translate-y-0.5 hover:brightness-110">
                  تسوّق الآن<ArrowLeft className="h-4 w-4" />
                </a>
                <Link href="/offers" className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/20 bg-black/35 px-8 py-4 text-sm font-bold text-white backdrop-blur transition hover:border-[#d9b96e]/60">
                  <PlayCircle className="h-4 w-4 text-[#e6ca83]" />استكشف العروض
                </Link>
              </div>
              <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3 text-[11px] font-semibold text-white/65">
                <span className="inline-flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-[#e6ca83]" />دفع آمن ومراجعة دقيقة</span>
                <span className="inline-flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-[#e6ca83]" />تتبع واضح للطلب</span>
                <span className="inline-flex items-center gap-2"><BadgePercent className="h-4 w-4 text-[#e6ca83]" />أسعار بالأوقية MRU</span>
              </div>
            </motion.div>

            <motion.div initial={{ opacity: 0, scale: .95 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: .8, delay: .12 }}
              className="relative mx-auto hidden w-full max-w-[440px] lg:block" aria-hidden="true">
              <div className="absolute inset-10 rounded-full bg-violet-500/20 blur-[90px]" />
              <div className="relative grid grid-cols-2 gap-4">
                {showcaseGames.map((game, i) => (
                  <div key={game.name} className={`overflow-hidden rounded-3xl border border-[#d2b46e]/30 shadow-2xl ${i % 2 ? 'translate-y-6' : ''}`}>
                    <img src={asset(game.image)} alt="" className="aspect-[4/5] w-full object-cover" />
                  </div>
                ))}
              </div>
              <div className="absolute -bottom-2 start-1/2 flex -translate-x-1/2 rtl:translate-x-1/2 items-center gap-2 whitespace-nowrap rounded-full border border-[#d2b46e]/35 bg-[#0d0b14]/90 px-4 py-2 text-[10px] font-black tracking-[.14em] text-[#ecd28f] shadow-xl">
                <Zap className="h-3.5 w-3.5" />{storeConfig.features.autoTopup.enabled ? 'شحن آلي فوري' : 'شحن آلي — ستتوفر قريباً'}
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* ===== Feature strip ===== */}
      <section className="mx-auto grid max-w-[1400px] grid-cols-1 gap-3 px-4 py-6 sm:grid-cols-2 sm:px-6 xl:grid-cols-4" aria-label="مزايا المتجر">
        {features.map(({ icon: Icon, title, desc }) => (
          <div key={title} className="flex items-center gap-4 rounded-2xl border border-[#c6a15b]/18 bg-gradient-to-br from-[#14101f] to-[#0d0c10] px-5 py-4 shadow-[0_12px_34px_rgba(0,0,0,.3)]">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-[#c6a15b]/30 bg-[#c6a15b]/[.09] text-[#e6ca83] shadow-[0_0_24px_rgba(198,161,91,.18)]"><Icon className="h-6 w-6" /></span>
            <span className="min-w-0">
              <span className="block text-sm font-black text-[#f3e9d7]">{title}</span>
              <span className="mt-0.5 block text-[11px] leading-5 text-[#a99b7e]">{desc}</span>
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
          <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">{[1, 2, 3, 4].map(n => <div key={n} className="aspect-[4/5] animate-pulse rounded-3xl border border-[#c6a15b]/10 bg-[#11100c]" />)}</div>
        ) : loadError ? (
          <div role="alert" className="rounded-3xl border border-amber-500/20 bg-amber-500/[.07] py-12 text-center text-sm text-amber-200">{loadError}</div>
        ) : filteredGames.length === 0 && games.length > 0 ? (
          <div className="rounded-3xl border border-dashed border-[#c6a15b]/20 bg-[#11100c]/70 py-14 text-center text-sm text-[#a99b7e]">لم نعثر على لعبة مطابقة.</div>
        ) : (
          <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
            {(filteredGames.length ? filteredGames : []).map((game, index) => {
              const art = game.image || gameArtwork[game.name.toLowerCase()] || 'catalog/game-memberships.svg';
              const imageSrc = art.startsWith('http') ? art : asset(art);
              const available = availableGameIds.has(game.id);
              return (
                <motion.article key={game.id} initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: index * .04 }}
                  className="group overflow-hidden rounded-3xl border border-[#c6a15b]/18 bg-[#100e14] shadow-[0_18px_45px_rgba(0,0,0,.35)] transition hover:-translate-y-1 hover:border-[#d7b86f]/50">
                  <div className="relative aspect-[4/3.4] overflow-hidden">
                    <img src={imageSrc} alt={game.name} loading="lazy" decoding="async" className="h-full w-full object-cover transition duration-700 group-hover:scale-105"
                      onError={event => { event.currentTarget.src = asset('catalog/game-memberships.svg'); }} />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#0a0910] via-transparent to-transparent" />
                    <span className="absolute end-3 top-3 rounded-full border border-[#d7b86f]/35 bg-black/55 px-2.5 py-1 text-[9px] font-black text-[#ecd28f]">{available ? 'الأكثر مبيعاً' : 'قريباً'}</span>
                  </div>
                  <div className="p-4">
                    <h3 className="text-sm font-black text-white" dir="auto">{game.name}</h3>
                    <p className="mt-1 text-[11px] text-[#a99b7e]">{available ? 'باقات متاحة ومعتمدة' : 'التحقق من التوفر جارٍ'}</p>
                    {available
                      ? <Link href={`/games/${game.id}`} className="mt-4 flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#e9cd85] to-[#b78b43] py-3 text-xs font-black text-[#17130b] transition hover:brightness-110">اشحن الآن<ArrowLeft className="h-3.5 w-3.5" /></Link>
                      : <span aria-disabled="true" className="mt-4 flex items-center justify-center gap-2 rounded-xl border border-white/[.08] bg-white/[.025] py-3 text-xs font-bold text-[#857a65]">ستتوفر قريباً<Clock3 className="h-3.5 w-3.5" /></span>}
                  </div>
                </motion.article>
              );
            })}
            {games.length === 0 && showcaseGames
              .filter(game => game.name.toLowerCase().includes(search.trim().toLowerCase()) || game.ar.includes(search.trim()))
              .map((game, index) => (
                <motion.article key={game.name} initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: index * .04 }}
                  className="group overflow-hidden rounded-3xl border border-[#c6a15b]/18 bg-[#100e14] shadow-[0_18px_45px_rgba(0,0,0,.35)] transition hover:-translate-y-1 hover:border-[#d7b86f]/50">
                  <div className="relative aspect-[4/3.4] overflow-hidden">
                    <img src={asset(game.image)} alt={game.name} loading="lazy" decoding="async" className="h-full w-full object-cover transition duration-700 group-hover:scale-105" />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#0a0910] via-transparent to-transparent" />
                    <span className="absolute end-3 top-3 rounded-full border border-[#d7b86f]/35 bg-black/55 px-2.5 py-1 text-[9px] font-black text-[#ecd28f]">الأكثر مبيعاً</span>
                  </div>
                  <div className="p-4">
                    <h3 className="text-sm font-black text-white">{game.ar} <span className="text-[11px] font-semibold text-white/45" dir="ltr">{game.name}</span></h3>
                    <p className="mt-1 text-[11px] text-[#a99b7e]">الباقات المعتمدة تظهر عند توفرها</p>
                    <span aria-disabled="true" className="mt-4 flex items-center justify-center gap-2 rounded-xl border border-[#d7b86f]/30 bg-[#d7b86f]/[.07] py-3 text-xs font-black text-[#ecd28f]">ستتوفر قريباً<Clock3 className="h-3.5 w-3.5" /></span>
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
          {subscriptions.map(({ name, ar, desc, icon: Icon, accent, ring }, index) => (
            <motion.article key={name} initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: index * .04 }}
              className={`group overflow-hidden rounded-3xl border ${ring} bg-gradient-to-br ${accent} p-6 shadow-[0_18px_45px_rgba(0,0,0,.35)] transition hover:-translate-y-1`}>
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl border border-white/10 bg-white/[.06] text-[#e9d9ae]"><Icon className="h-6 w-6" /></span>
              <h3 className="mt-5 text-lg font-black text-white">{ar}</h3>
              <p className="mt-1 text-xs font-semibold tracking-wide text-white/50" dir="ltr">{name}</p>
              <p className="mt-3 min-h-10 text-xs leading-6 text-white/65">{desc}</p>
              <Link href="/apps" className="mt-5 flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#e9cd85] to-[#b78b43] py-3 text-xs font-black text-[#17130b] transition hover:brightness-110">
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
