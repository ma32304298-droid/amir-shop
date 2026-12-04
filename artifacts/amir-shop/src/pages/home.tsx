import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import { Link } from 'wouter';
import { supabase } from '@/lib/supabase';
import { Database } from '@/lib/database.types';
import { ArrowLeft, ArrowUpLeft, CheckCircle2, Clock3, Gamepad2, Gift, Headphones, Layers3, Search, ShieldCheck, Smartphone, Sparkles, Zap } from 'lucide-react';

type Game = Database['public']['Tables']['games']['Row'];

const categoryCards = [
  { title: 'شحن الألعاب', subtitle: 'PUBG Mobile • Free Fire • eFootball • FC Mobile', image: 'catalog/game-memberships.svg', icon: Gamepad2, status: 'تجهيز الباقات', href: '#games', tone: 'from-violet-500/25 to-cyan-500/10' },
  { title: 'اشتراكات الألعاب', subtitle: 'عضويات ومزايا الألعاب', image: 'catalog/game-memberships.svg', icon: Layers3, status: 'تصفح الكتالوج', href: '/catalog?category=game_subscription', tone: 'from-fuchsia-500/25 to-violet-500/10' },
  { title: 'اشتراكات التطبيقات', subtitle: 'خدمات وتطبيقات رقمية مختارة', image: 'catalog/app-subscriptions.svg', icon: Smartphone, status: 'تصفح الكتالوج', href: '/catalog?category=app_subscription', tone: 'from-cyan-500/25 to-blue-500/10' },
  { title: 'اشتراكات الذكاء الاصطناعي', subtitle: 'مساعدات وأدوات ذكاء اصطناعي', image: 'catalog/app-subscriptions.svg', icon: Sparkles, status: 'تصفح الكتالوج', href: '/catalog?category=ai_subscription', tone: 'from-indigo-500/25 to-cyan-500/10' },
  { title: 'خدمات التواصل الاجتماعي', subtitle: 'خدمات رقمية وحسابات مميزة', image: 'catalog/app-subscriptions.svg', icon: Smartphone, status: 'تصفح الكتالوج', href: '/catalog?category=social_topup', tone: 'from-sky-500/25 to-violet-500/10' },
  { title: 'بطاقات الهدايا والأكواد', subtitle: 'أكواد رقمية حسب المنطقة', image: 'catalog/gift-cards.svg', icon: Gift, status: 'تصفح الكتالوج', href: '/catalog?category=gift_card', tone: 'from-emerald-500/25 to-lime-500/10' },
];

const gameArtwork: Record<string, string> = {
  'pubg mobile': 'catalog/pubg-mobile.svg',
  'free fire': 'catalog/free-fire.svg',
  'efootball': 'catalog/efootball.svg',
  'fc mobile': 'catalog/fc-mobile.svg',
  'mobile legends': 'catalog/mobile-legends.svg',
  'mobile legends: bang bang': 'catalog/mobile-legends.svg',
  'roblox': 'catalog/roblox.svg',
  'clash of clans': 'catalog/clash-of-clans.svg',
  'brawl stars': 'catalog/brawl-stars.svg',
  'clash royale': 'catalog/clash-royale.svg',
};

function asset(path: string) {
  return `${import.meta.env.BASE_URL}${path.replace(/^\//, '')}`;
}

function Particles() {
  const particles = useMemo(() => Array.from({ length: 22 }, (_, i) => ({
    id: i, left: (i * 37 + 13) % 100, duration: 6 + ((i * 11) % 40) / 10, delay: ((i * 7) % 40) / 10,
  })), []);
  return <div className="neon-particles" aria-hidden="true">{particles.map(p => <span key={p.id} className="particle" style={{ left: `${p.left}%`, animationDuration: `${p.duration}s`, animationDelay: `${p.delay}s` }} />)}</div>;
}

export default function Home() {
  const { t } = useTranslation();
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
        if (alive) setLoadError('تعذر تحميل الكتالوج الآن. تحقق من الاتصال ثم أعد المحاولة.');
      } finally {
        if (alive) setLoading(false);
      }
    }
    void loadGames();
    return () => { alive = false; };
  }, []);

  const filteredGames = games.filter(game => game.name.toLowerCase().includes(search.trim().toLowerCase()));

  return (
    <div className="flex-1 w-full overflow-hidden">
      <section className="relative isolate min-h-[590px] md:min-h-[660px] flex items-center overflow-hidden border-b border-white/[0.07]">
        <Particles />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_18%_35%,rgba(124,58,237,.24),transparent_45%),radial-gradient(ellipse_at_85%_75%,rgba(6,182,212,.16),transparent_42%)]" />
        <div className="absolute -top-40 -left-32 w-[520px] h-[520px] rounded-full border border-violet-400/10 shadow-[0_0_140px_rgba(124,58,237,.12)]" />
        <div className="container mx-auto px-4 py-20 relative z-10 grid lg:grid-cols-[1.1fr_.9fr] gap-12 items-center">
          <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .65 }} className="max-w-2xl text-center lg:text-right">
            <div className="inline-flex items-center gap-2 rounded-full border border-cyan-300/20 bg-cyan-300/[0.07] px-4 py-2 text-sm text-cyan-100 mb-7">
              <span className="w-2 h-2 rounded-full bg-cyan-300 shadow-[0_0_12px_#67e8f9]" />
              🇲🇷 متجر أمير الرقمي الموريتاني
            </div>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black leading-[1.2] tracking-tight text-white mb-6">
              اشحن عالمك<br /><span className="bg-gradient-to-l from-cyan-300 via-violet-300 to-fuchsia-400 bg-clip-text text-transparent">بلمسة واحدة</span>
            </h1>
            <p className="text-base sm:text-lg leading-8 text-slate-300/80 max-w-xl mx-auto lg:mx-0 mb-9">
              وجهتك الموريتانية للألعاب والمنتجات الرقمية. تجربة واضحة، أسعار بالأوقية الجديدة، ومراجعة آمنة لطلبات الدفع.
            </p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center lg:justify-start">
              <a href="#games" className="inline-flex items-center justify-center gap-3 rounded-xl bg-gradient-to-l from-violet-600 to-violet-500 px-7 py-4 font-bold text-white shadow-[0_12px_45px_rgba(124,58,237,.28)] transition hover:-translate-y-1 hover:shadow-[0_16px_50px_rgba(124,58,237,.4)]">
                تصفح الألعاب <ArrowLeft className="w-5 h-5" />
              </a>
              <Link href="/account" className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/[0.04] px-7 py-4 font-semibold text-white transition hover:bg-white/[0.08]">
                حسابي والطلبات
              </Link>
            </div>
            <div className="mt-10 flex flex-wrap justify-center lg:justify-start gap-x-6 gap-y-3 text-xs sm:text-sm text-slate-300">
              <span className="inline-flex items-center gap-2"><ShieldCheck className="w-4 h-4 text-emerald-300" /> دفع بمراجعة يدوية</span>
              <span className="inline-flex items-center gap-2"><Zap className="w-4 h-4 text-cyan-300" /> طلب إلكتروني سهل</span>
              <span className="inline-flex items-center gap-2"><Headphones className="w-4 h-4 text-violet-300" /> دعم ومتابعة</span>
            </div>
          </motion.div>

          <motion.div initial={{ opacity: 0, scale: .94, x: -18 }} animate={{ opacity: 1, scale: 1, x: 0 }} transition={{ duration: .8, delay: .12 }} className="relative max-w-lg mx-auto w-full">
            <div className="absolute -inset-5 rounded-[2.5rem] bg-gradient-to-br from-violet-600/20 via-transparent to-cyan-400/20 blur-2xl" />
            <div className="relative grid grid-cols-2 gap-3 rotate-[-2deg]">
              {['catalog/pubg-mobile.svg','catalog/free-fire.svg','catalog/efootball.svg','catalog/fc-mobile.svg'].map((src, i) => (
                <div key={src} className={`relative overflow-hidden rounded-2xl border border-white/10 shadow-2xl ${i % 2 ? 'translate-y-6' : ''}`}>
                  <img src={asset(src)} alt={['PUBG Mobile','Free Fire','eFootball','FC Mobile'][i]} className="aspect-[4/5] w-full object-cover" />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" />
                </div>
              ))}
            </div>
            <div className="absolute -bottom-3 -right-4 rounded-2xl border border-white/15 bg-[#10101b]/90 backdrop-blur-xl px-4 py-3 shadow-xl">
              <div className="flex items-center gap-2 text-sm font-bold text-white"><Sparkles className="w-4 h-4 text-cyan-300" /> متجر رقمي محلي</div>
              <div className="text-xs text-slate-300 mt-1">مصمم لموريتانيا 🇲🇷</div>
            </div>
          </motion.div>
        </div>
      </section>

      <section className="container mx-auto px-4 -mt-1 py-12 relative z-10">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
          {[
            { icon: ShieldCheck, title: 'شراء أوضح', desc: 'السعر النهائي بالأوقية' },
            { icon: CheckCircle2, title: 'مراجعة الدفع', desc: 'كل إثبات يراجعه المتجر' },
            { icon: Clock3, title: 'متابعة الطلب', desc: 'تابع حالة طلبك من حسابك' },
            { icon: Headphones, title: 'مساعدة مباشرة', desc: 'قنوات دعم للعميل' },
          ].map(({ icon: Icon, title, desc }) => <div key={title} className="rounded-2xl border border-white/[0.08] bg-white/[0.025] p-4 md:p-5 flex items-center gap-3"><div className="rounded-xl bg-violet-500/10 p-3 text-violet-300"><Icon className="w-5 h-5" /></div><div><div className="font-bold text-sm text-white">{title}</div><div className="text-xs text-slate-300 mt-1">{desc}</div></div></div>)}
        </div>
      </section>

      <section className="container mx-auto px-4 py-14">
        <div className="flex items-end justify-between gap-4 mb-7">
          <div><div className="text-xs tracking-[.25em] text-cyan-300 uppercase mb-2">Explore categories</div><h2 className="text-2xl md:text-3xl font-black text-white">تسوق حسب الفئة</h2><p className="text-sm text-slate-300 mt-2">كل خدمات أمير شوب في مكان واحد</p></div>
          <span className="hidden sm:inline-flex rounded-full border border-white/10 px-3 py-1.5 text-xs text-slate-300">MRU • موريتانيا</span>
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-5">
          {categoryCards.map(({ title, subtitle, image, icon: Icon, status, href, tone }, i) => (
            <motion.a href={href} key={title} initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * .06 }} className="group relative min-h-[230px] md:min-h-[300px] overflow-hidden rounded-2xl border border-white/10 bg-[#10101a]">
              <img src={asset(image)} alt="" loading="lazy" decoding="async" className="absolute inset-0 w-full h-full object-cover opacity-65 transition duration-700 group-hover:scale-105 group-hover:opacity-85" />
              <div className={`absolute inset-0 bg-gradient-to-t ${tone} via-black/15 to-black/10`} />
              <div className="absolute inset-x-0 bottom-0 p-4 md:p-5">
                <div className="mb-3 inline-flex rounded-xl border border-white/15 bg-black/25 p-2 text-white backdrop-blur"><Icon className="w-5 h-5" /></div>
                <h3 className="font-extrabold text-white text-base md:text-lg">{title}</h3>
                <p className="text-[11px] md:text-xs text-white/65 mt-1 leading-5">{subtitle}</p>
                <div className="mt-3 flex items-center justify-between"><span className="text-[10px] rounded-full bg-black/35 border border-white/15 px-2.5 py-1 text-white/80">{status}</span><ArrowUpLeft className="w-4 h-4 text-white/80 transition group-hover:-translate-y-1 group-hover:translate-x-1" /></div>
              </div>
            </motion.a>
          ))}
        </div>
      </section>

      <section id="games" className="container mx-auto px-4 py-16 scroll-mt-24">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-5 mb-8">
          <div><div className="text-xs tracking-[.25em] text-violet-300 uppercase mb-2">Game top ups</div><h2 className="text-2xl md:text-3xl font-black text-white">الألعاب</h2><p className="text-sm text-slate-300 mt-2">تظهر الباقات فور اعتماد توفرها وأسعارها بالأوقية</p></div>
          <label className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 w-full sm:w-64"><Search className="w-4 h-4 text-slate-300" /><input value={search} onChange={e => setSearch(e.target.value)} placeholder="ابحث عن لعبة..." className="bg-transparent outline-none text-sm text-white placeholder:text-slate-600 w-full" /></label>
        </div>
        {loading ? <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">{[1,2,3,4].map(n => <div key={n} className="aspect-[4/5] rounded-2xl bg-white/[0.04] animate-pulse" />)}</div> :
          loadError ? <div role="alert" className="rounded-2xl border border-amber-500/20 bg-amber-500/10 py-10 text-center text-amber-200">{loadError}</div> :
          filteredGames.length === 0 ? <div className="rounded-2xl border border-dashed border-white/15 bg-white/[0.02] py-14 text-center text-slate-300">{games.length ? 'لا توجد نتائج مطابقة.' : 'نعمل على تجهيز كتالوج الألعاب. ستظهر الباقات هنا بعد اعتمادها.'}</div> :
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 md:gap-5">
            {filteredGames.map((game, i) => {
              const art = game.image || gameArtwork[game.name.toLowerCase()] || 'catalog/game-memberships.svg';
              const imageSrc = art.startsWith('http') ? art : asset(art);
              return <motion.article key={game.id} initial={{ opacity: 0, y: 18 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * .05 }} className="group relative overflow-hidden rounded-2xl border border-white/10 bg-[#11111b] shadow-xl transition hover:-translate-y-1 hover:border-violet-400/40">
                <div className="relative aspect-[4/5] overflow-hidden"><img src={imageSrc} alt={game.name} loading="lazy" decoding="async" className="w-full h-full object-cover transition duration-700 group-hover:scale-105" onError={e => { e.currentTarget.src = asset('catalog/game-memberships.svg'); }} /><div className="absolute inset-0 bg-gradient-to-t from-[#080810] via-transparent to-transparent" /><span className="absolute top-3 right-3 rounded-full border border-white/15 bg-black/40 px-2.5 py-1 text-[10px] text-white/80 backdrop-blur">GAME TOP-UP</span></div>
                <div className="p-4 md:p-5"><h3 className="font-extrabold text-white text-base md:text-lg">{game.name}</h3><p className="text-xs text-slate-300 mt-1">{availableGameIds.has(game.id) ? 'باقات معتمدة ومتاحة' : 'الباقات قيد التجهيز والتحقق'}</p>{availableGameIds.has(game.id) ? <Link href={`/games/${game.id}`} className="mt-4 flex items-center justify-center gap-2 rounded-xl bg-violet-600/90 hover:bg-violet-500 py-3 text-sm font-bold text-white transition">عرض الباقات <ArrowLeft className="w-4 h-4" /></Link> : <span aria-disabled="true" className="mt-4 flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] py-3 text-sm font-bold text-slate-300">قريبًا <Clock3 className="w-4 h-4" /></span>}</div>
              </motion.article>;
            })}
          </div>}
      </section>

      <section id="coming-soon" className="border-y border-white/[0.07] bg-white/[0.015] py-16">
        <div className="container mx-auto px-4 text-center max-w-3xl">
          <div className="mx-auto mb-4 w-12 h-12 rounded-2xl bg-cyan-400/10 text-cyan-300 flex items-center justify-center"><Sparkles className="w-6 h-6" /></div>
          <h2 className="text-2xl md:text-3xl font-black text-white">المزيد من المنتجات الرقمية قريبًا</h2>
          <p className="text-sm md:text-base leading-7 text-slate-300 mt-3">نجهّز اشتراكات التطبيقات، عضويات الألعاب، وبطاقات الهدايا. لن نعرض أي منتج للبيع قبل التأكد من توفره في المنطقة وسعره ومصدره، حتى لا تدفع مقابل باقة غير متاحة.</p>
          <div className="mt-6 flex flex-wrap justify-center gap-2 text-xs text-slate-300"><span className="rounded-full border border-white/10 px-3 py-2">اشتراكات التطبيقات</span><span className="rounded-full border border-white/10 px-3 py-2">عضويات الألعاب</span><span className="rounded-full border border-white/10 px-3 py-2">بطاقات الهدايا</span><span className="rounded-full border border-white/10 px-3 py-2">أكواد رقمية</span></div>
        </div>
      </section>
    </div>
  );
}
