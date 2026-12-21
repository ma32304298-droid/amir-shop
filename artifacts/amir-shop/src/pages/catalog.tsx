import { useEffect, useMemo, useState } from 'react';
import { Link, useSearch } from 'wouter';
import { supabase } from '@/lib/supabase';
import type { Database } from '@/lib/database.types';
import { ArrowLeft, Search, Loader2, PackageOpen, ShieldCheck } from 'lucide-react';
import { officialArtworkFor } from '@/lib/official-art';
import { useSession } from '@/hooks/use-session';
import { LoginGate } from '@/components/login-gate';

type Product = Database['public']['Tables']['catalog_products']['Row'];

const categories = [
  ['all', 'الكل'],
  ['game_topup', 'شحن الألعاب'],
  ['game_subscription', 'اشتراكات الألعاب'],
  ['app_subscription', 'اشتراكات التطبيقات'],
  ['ai_subscription', 'اشتراكات الذكاء الاصطناعي'],
  ['social_topup', 'خدمات التواصل'],
  ['streaming_subscription', 'اشتراكات البث والترفيه'],
  ['design_subscription', 'اشتراكات التصميم والإبداع'],
  ['gift_card', 'بطاقات الهدايا'],
  ['vpn_security', 'VPN والأمان'],
  ['smm_panel', 'خدمات SMM'],
  ['sms_otp', 'رسائل SMS و OTP'],
  ['creative_suite', 'أدوات التصميم والإبداع'],
  ['software_tools', 'البرامج والأدوات'],
  ['courses_learning', 'التعليم والدورات'],
  ['events', 'الفعاليات والخدمات'],
  ['digital_code', 'الأكواد الرقمية'],
] as const;

const categoryLabels: Record<string, string> = Object.fromEntries(categories.filter(([key]) => key !== 'all'));

const categoryArtwork: Record<string, string> = {
  game_topup: 'catalog/game-memberships.svg',
  game_subscription: 'catalog/game-memberships.svg',
  app_subscription: 'catalog/app-subscriptions.svg',
  ai_subscription: 'catalog/creative-tools.svg',
  social_topup: 'catalog/app-subscriptions.svg',
  streaming_subscription: 'catalog/streaming.svg',
  design_subscription: 'catalog/creative-tools.svg',
  gift_card: 'catalog/gift-cards.svg',
  digital_code: 'catalog/gift-cards.svg',
  vpn_security: 'catalog/app-subscriptions.svg',
  smm_panel: 'catalog/app-subscriptions.svg',
  sms_otp: 'catalog/app-subscriptions.svg',
  creative_suite: 'catalog/creative-tools.svg',
  software_tools: 'catalog/app-subscriptions.svg',
  courses_learning: 'catalog/app-subscriptions.svg',
  events: 'catalog/app-subscriptions.svg',
};

/** Guest view: sections/brands with official artwork only — no packages, no prices. */
const guestBrands = [
  { name: 'PUBG Mobile', ar: 'ببجي موبايل', image: 'official/pubg-mobile.webp' },
  { name: 'Free Fire', ar: 'فري فاير', image: 'official/free-fire.webp' },
  { name: 'eFootball', ar: 'إي فوتبول', image: 'official/efootball.webp' },
  { name: 'FC Mobile', ar: 'إف سي موبايل', image: 'official/fc-mobile.webp' },
  { name: 'Netflix', ar: 'نتفليكس', image: 'official/netflix.webp' },
  { name: 'Shahid VIP', ar: 'شاهد VIP', image: 'official/shahid.webp' },
  { name: 'Spotify', ar: 'سبوتيفاي', image: 'official/spotify.webp' },
  { name: 'ChatGPT', ar: 'شات جي بي تي', image: 'official/chatgpt.webp' },
  { name: 'Claude', ar: 'كلود', image: 'official/claude.webp' },
  { name: 'Google AI', ar: 'جوجل AI', image: 'official/google-gemini.webp' },
];

function asset(path: string) {
  return `${import.meta.env.BASE_URL}${path.replace(/^\//, '')}`;
}

function safeImage(value: string | null, fallback: string) {
  if (!value) return asset(fallback);
  try {
    const url = new URL(value);
    return url.protocol === 'https:' ? url.toString() : asset(fallback);
  } catch {
    return asset(fallback);
  }
}

export default function CatalogPage() {
  const { isMember, loading: sessionLoading } = useSession();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [category, setCategory] = useState<(typeof categories)[number][0]>(() => {
    const requested = new URLSearchParams(window.location.search).get('category');
    return categories.some(([key]) => key === requested)
      ? requested as (typeof categories)[number][0]
      : 'all';
  });
  const [search, setSearch] = useState(() => new URLSearchParams(window.location.search).get('search') ?? '');
  const urlSearch = useSearch();
  useEffect(() => {
    const params = new URLSearchParams(urlSearch);
    const requestedSearch = params.get('search');
    if (requestedSearch !== null) setSearch(requestedSearch);
    const requestedCategory = params.get('category');
    if (requestedCategory !== null && categories.some(([key]) => key === requestedCategory)) {
      setCategory(requestedCategory as (typeof categories)[number][0]);
    }
  }, [urlSearch]);

  useEffect(() => {
    if (sessionLoading) return;
    if (!isMember) { setLoading(false); return; }
    let alive = true;
    async function load() {
      try {
        const { data, error: queryError } = await supabase
          .from('catalog_products')
          .select('*')
          .eq('active', true)
          .not('source_verified_at', 'is', null)
          .gte('source_verified_at', new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString())
          .lte('source_verified_at', new Date().toISOString())
          .order('name', { ascending: true });
        if (queryError) throw queryError;
        if (alive) {
          setProducts(data || []);
          setError('');
        }
      } catch (cause) {
        console.error('Could not load digital catalog:', cause);
        if (alive) setError('تعذر تحميل الكتالوج الآن. حاول مرة أخرى بعد قليل.');
      } finally {
        if (alive) setLoading(false);
      }
    }
    void load();
    return () => { alive = false; };
  }, [isMember, sessionLoading]);

  const filtered = useMemo(() => products.filter(product => {
    const categoryMatches = category === 'all' || product.category === category;
    const term = search.trim().toLocaleLowerCase();
    const textMatches = !term || [product.name, product.brand || '', product.description || '', product.region || '']
      .some(value => value.toLocaleLowerCase().includes(term));
    return categoryMatches && textMatches;
  }), [products, category, search]);

  return (
    <main dir="rtl" className="mx-auto w-full max-w-7xl flex-1 px-4 py-10 sm:py-14">
      <header className="mb-8 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold tracking-[.22em] text-[#d7b86f]">AMIR SHOP • DIGITAL STORE</p>
          <h1 className="mt-2 text-3xl font-black text-white sm:text-4xl">الكتالوج الرقمي</h1>
          <p className="mt-3 max-w-2xl text-sm leading-7 text-[#c7baa0]">تصفح أقسام المتجر. الباقات والأسعار بالأوقية الجديدة تظهر بعد تسجيل الدخول.</p>
        </div>
        <Link href="/" className="inline-flex w-fit items-center gap-2 rounded-xl border border-white/10 px-4 py-2.5 text-sm font-semibold text-[#d4c6a9] hover:bg-white/5">
          <ArrowLeft className="h-4 w-4" /> العودة للمتجر
        </Link>
      </header>

      <div className="mb-6 flex flex-col gap-4 rounded-2xl border border-white/10 bg-white/[0.025] p-4">
        <label className="flex items-center gap-3 rounded-xl border border-white/10 bg-black/20 px-4 py-3">
          <Search className="h-4 w-4 text-[#a99b7e]" />
          <input value={search} onChange={event => setSearch(event.target.value)} placeholder="ابحث عن منتج أو خدمة..." className="w-full bg-transparent text-sm text-white outline-none placeholder:text-[#8f836c]" />
        </label>
        <div className="flex flex-wrap gap-2" aria-label="تصنيف المنتجات">
          {categories.map(([key, label]) => (
            <button key={key} type="button" onClick={() => setCategory(key)} aria-pressed={category === key}
              className={`rounded-full border px-3 py-2 text-xs font-semibold transition ${category === key ? 'border-[#c6a15b]/50 bg-[#c6a15b]/20 text-white' : 'border-white/10 text-[#c7baa0] hover:bg-white/5'}`}>
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="mb-5 flex items-center gap-2 text-xs text-[#a99b7e]"><ShieldCheck className="h-4 w-4 text-emerald-300" /> لا تظهر إلا المنتجات المفعّلة التي سُجّل لها تحقق من المصدر والسعر</div>

      {sessionLoading ? (
        <div className="flex justify-center py-20"><Loader2 className="h-8 w-8 animate-spin text-[#d7b86f]" /></div>
      ) : !isMember ? (
        <>
          <section className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-5" aria-label="أقسام ومنتجات المتجر">
            {guestBrands.map(brand => (
              <article key={brand.name} className="holo-card relative overflow-hidden rounded-2xl border border-white/10 bg-[#11111b] shadow-xl">
                <div className="relative aspect-[16/10] overflow-hidden bg-black/20">
                  <img src={asset(brand.image)} alt={brand.name} loading="eager" decoding="async" className="h-full w-full object-cover" />
                  <div className="holo-foil" aria-hidden="true" /><div className="absolute inset-0 bg-gradient-to-t from-black/85 via-transparent to-transparent" />
                  <h2 className="absolute inset-x-0 bottom-0 p-3 text-sm font-black text-white">{brand.ar} <span className="text-[10px] font-semibold text-white/55" dir="ltr">{brand.name}</span></h2>
                </div>
              </article>
            ))}
          </section>
          <LoginGate />
        </>
      ) : loading ? (
        <div className="flex justify-center py-20"><Loader2 className="h-8 w-8 animate-spin text-[#d7b86f]" /></div>
      ) : error ? (
        <div role="alert" className="rounded-2xl border border-amber-500/20 bg-amber-500/10 p-6 text-center text-amber-100">{error}</div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-white/15 bg-white/[0.02] px-5 py-16 text-center">
          <PackageOpen className="mx-auto mb-4 h-9 w-9 text-[#8f836c]" />
          <h2 className="font-bold text-white">لا توجد منتجات متاحة حاليًا</h2>
          <p className="mt-2 text-sm text-[#a99b7e]">نضيف المنتجات بعد التحقق من السعر والمنطقة وطريقة التسليم. لن نعرض أسعارًا تخمينية.</p>
        </div>
      ) : (
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map(product => (
            <article key={product.id} className="overflow-hidden rounded-2xl border border-white/10 bg-[#11111b] shadow-xl">
              <div className="relative aspect-[16/9] overflow-hidden bg-black/20">
                <img src={safeImage(product.image_url, officialArtworkFor(product.brand || product.name) || categoryArtwork[product.category] || 'catalog/app-subscriptions.svg')} alt="" loading="lazy" decoding="async" className="h-full w-full object-cover" />
                <span className="absolute right-3 top-3 rounded-full border border-white/15 bg-black/60 px-3 py-1 text-[11px] text-white">{categoryLabels[product.category] || product.category}</span>
              </div>
              <div className="p-5">
                <div className="text-xs text-[#d7b86f]">{product.brand || product.platform || 'منتج رقمي'}</div>
                <h2 className="mt-1 text-lg font-extrabold text-white">{product.name}</h2>
                {product.description && <p className="mt-2 line-clamp-2 text-sm leading-6 text-[#a99b7e]">{product.description}</p>}
                <div className="mt-4 flex flex-wrap gap-x-3 gap-y-1 text-xs text-[#a99b7e]">
                  {product.region && <span>المنطقة: {product.region}</span>}
                  {product.platform && <span>المنصة: {product.platform}</span>}
                </div>
                <div className="mt-5 flex items-center justify-between gap-3 border-t border-white/10 pt-4">
                  <div><div className="text-[11px] text-[#a99b7e]">السعر</div><div className="text-xl font-black text-[#e0c27b]">{Number(product.price_mru).toLocaleString('fr-FR')} MRU</div></div>
                  <Link href={`/catalog/${product.id}/order`} className="rounded-xl bg-[#c6a15b] px-4 py-3 text-sm font-bold text-white transition hover:bg-[#b78b43]">اطلب الآن</Link>
                </div>
              </div>
            </article>
          ))}
        </section>
      )}
    </main>
  );
}
