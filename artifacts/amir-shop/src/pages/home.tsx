import { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Link } from 'wouter';
import {
  ArrowLeft, BadgePercent, CheckCircle2, Gamepad2, Headphones,
  PackageSearch, PlayCircle, ShieldCheck, Smartphone, Sparkles, Tag, Wallet, Zap,
} from 'lucide-react';
import { storeConfig } from '@/lib/store-config';
import { initHomeMotion } from '@/lib/motion-fx';

// Heavy luxury layer loads lazily after the page is interactive.
const HeroShader = lazy(() => import('@/components/heavy-fx').then(m => ({ default: m.HeroShader })));
const GlowSphere3D = lazy(() => import('@/components/heavy-fx').then(m => ({ default: m.GlowSphere3D })));
const ShowcaseCarousel = lazy(() => import('@/components/heavy-fx').then(m => ({ default: m.ShowcaseCarousel })));

function asset(path: string) {
  return `${import.meta.env.BASE_URL}${path.replace(/^\//, '')}`;
}

/**
 * Home is a short luxury front door (owner decision, 2026-12-21):
 * hero + section cards only. Games, apps and packages live inside
 * their sections and open only when the section is pressed.
 */
const sections = [
  {
    href: '/games', title: 'شحن الألعاب', desc: 'ببجي، فري فاير، إي فوتبول وأكثر — افتح القسم واختر لعبتك',
    image: 'official/pubg-mobile.webp', icon: Gamepad2, cta: 'فتح قسم الألعاب',
  },
  {
    href: '/apps', title: 'التطبيقات والاشتراكات', desc: 'نتفليكس، شاهد، سبوتيفاي واشتراكات الذكاء الاصطناعي',
    image: 'official/netflix.webp', icon: Smartphone, cta: 'فتح قسم التطبيقات',
  },
  {
    href: '/offers', title: 'العروض', desc: 'عروض وخصومات المتجر المعتمدة فور إطلاقها',
    image: 'catalog/offers.svg', icon: BadgePercent, cta: 'فتح قسم العروض',
  },
  {
    href: '/track', title: 'تتبع طلب', desc: 'تابع حالة طلبك برقمه أو من صفحة طلباتي',
    image: 'catalog/track-order.svg', icon: PackageSearch, cta: 'تتبع طلبك',
  },
  {
    href: '/support', title: 'الدعم', desc: 'واتساب وتيليجرام وبريد — اختر قناتك وتواصل معنا',
    image: 'catalog/support.svg', icon: Headphones, cta: 'فتح قسم الدعم',
  },
];

export default function Home() {
  const rootRef = useRef<HTMLDivElement>(null);
  // Heavy luxury layer (WebGL shader + carousel) waits for browser idle
  // so it never competes with first paint / taps on mid-range Android.
  const [idle, setIdle] = useState(false);
  useEffect(() => {
    const w = window as Window & { requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number; cancelIdleCallback?: (id: number) => void };
    if (w.requestIdleCallback) {
      const id = w.requestIdleCallback(() => setIdle(true), { timeout: 1500 });
      return () => w.cancelIdleCallback?.(id);
    }
    const timer = window.setTimeout(() => setIdle(true), 600);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!rootRef.current) return;
    return initHomeMotion(rootRef.current);
  }, []);

  const features = [
    { icon: Zap, title: 'تسليم سريع', desc: storeConfig.promises.deliveryNote || 'تنفيذ الطلب بعد التحقق من الدفع' },
    { icon: Wallet, title: 'دفع محلي', desc: 'بنكيلي • مصرفي • السداد • Binance' },
    { icon: Headphones, title: 'دعم متواصل', desc: 'واتساب • تيليجرام • بريد' },
    { icon: Tag, title: 'أسعار بالأوقية MRU', desc: 'تظهر للمسجلين دون رسوم خفية' },
  ];

  return (
    <div ref={rootRef} className="marketplace-gold t-page-enter min-w-0 flex-1 overflow-hidden">
      {/* ===== Hero ===== */}
      <section className="mx-auto max-w-[1400px] px-4 pt-5 sm:px-6">
        <div data-huly-hero className="huly-hero relative isolate overflow-hidden rounded-[1.6rem] border border-[#38bdf8]/30 shadow-[0_30px_90px_rgba(0,0,0,.65),0_0_70px_rgba(37,99,255,.22)]">
          <img data-gsap="hero-art" src={asset('art/hero.svg')} alt="" aria-hidden="true" fetchPriority="high"
            className="absolute inset-0 h-full w-full object-cover object-[18%_center] sm:object-center" />
          <div className="lux-grid absolute inset-0" aria-hidden="true" />
          <div className="hero-aurora" aria-hidden="true" />
          {idle && <Suspense fallback={null}><HeroShader /></Suspense>}
          {idle && <Suspense fallback={null}><GlowSphere3D /></Suspense>}
          <div className="hero-sparkles" aria-hidden="true" />
          <div className="hero-holo-ring" aria-hidden="true" />
          <div className="cube3d-wrap" aria-hidden="true"><div className="cube3d"><span className="cube-face f1"/><span className="cube-face f2"/><span className="cube-face f3"/><span className="cube-face f4"/><span className="cube-face f5"/><span className="cube-face f6"/></div></div><div className="huly-beam" data-huly-beam aria-hidden="true"><span className="huly-beam-core" /><span className="huly-beam-halo" /><span className="huly-horizon" /></div>
          <span className="depth-orb z-[1]" style={{width:14,height:14,left:"46%",top:"18%"}} aria-hidden="true" /><span className="depth-orb z-[1]" style={{width:9,height:9,left:"58%",top:"62%",animationDelay:"-2s"}} aria-hidden="true" /><span className="depth-orb z-[1]" style={{width:20,height:20,left:"30%",top:"74%",animationDelay:"-4s",opacity:.8}} aria-hidden="true" /><div className="huly-stage" data-huly-stage aria-hidden="true">
            <img src={asset('official/pubg-mobile.webp')} alt="" loading="lazy" decoding="async" className="huly-tile huly-tile-main" />
            <img src={asset('official/free-fire.webp')} alt="" loading="lazy" decoding="async" className="huly-tile huly-tile-side" />
            <img src={asset('official/netflix.webp')} alt="" loading="lazy" decoding="async" className="huly-tile huly-tile-top" />
          </div>
          <div className="absolute inset-0 bg-gradient-to-l from-[#04060d]/92 via-[#060a1c]/55 to-transparent" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#04060d]/85 via-transparent to-[#04060d]/25" />
          <div className="relative flex min-h-[430px] flex-col justify-center px-6 py-12 sm:min-h-[560px] lg:min-h-[640px] sm:px-10 lg:px-14">
            <motion.div initial={{ opacity: 0, y: 22 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .65 }} className="max-w-[620px]">
              <span className="inline-flex items-center gap-2 rounded-full border border-[#38bdf8]/40 bg-black/50 px-4 py-1.5 text-[11px] font-bold text-[#bae6fd] backdrop-blur">
                <Sparkles className="h-3.5 w-3.5" />متجرك الموثوق في موريتانيا
              </span>
              <h1 className="mt-5 text-[2.35rem] font-black leading-[1.25] text-white drop-shadow-[0_4px_24px_rgba(0,0,0,.8)] sm:text-5xl lg:text-[3.6rem]">
                وجهتك الأولى لشحن{' '}
                <span className="lux-gold-text">الألعاب</span>
                <br />والخدمات{' '}
                <span className="lux-gold-text">الرقمية</span>
              </h1>
              <p className="mt-5 max-w-xl text-sm leading-8 text-white/80 sm:text-base">
                اختر قسمك من الأسفل، وسجّل دخولك لعرض الباقات والأسعار بالأوقية والطلب بدفع محلي سهل.
              </p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <Link href="/games" className="lux-shine inline-flex items-center justify-center gap-2 t-btn rounded-xl bg-gradient-to-r from-[#38bdf8] via-[#2563eb] to-[#7c5cff] px-9 py-4 text-sm font-black text-white shadow-[0_14px_44px_rgba(37,99,255,.55)] transition hover:-translate-y-0.5 hover:brightness-110">
                  تسوّق الآن<ArrowLeft className="h-4 w-4" />
                </Link>
                <Link href="/offers" className="inline-flex items-center justify-center gap-2 t-btn rounded-xl border border-white/25 bg-black/45 px-8 py-4 text-sm font-bold text-white backdrop-blur transition hover:border-[#38bdf8]/70">
                  <PlayCircle className="h-4 w-4 text-[#7dd3fc]" />استكشف العروض
                </Link>
              </div>
              <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3 text-[11px] font-semibold text-white/75">
                <span className="inline-flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-[#7dd3fc]" />دفع آمن ومراجعة دقيقة</span>
                <span className="inline-flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-[#7dd3fc]" />تتبع واضح للطلب</span>
                <span className="inline-flex items-center gap-2"><BadgePercent className="h-4 w-4 text-[#7dd3fc]" />أسعار بالأوقية MRU</span>
              </div>
            </motion.div>
            <div data-gsap="hero-badge" className="pointer-events-none absolute bottom-6 end-6 hidden items-center gap-2 rounded-2xl border border-violet-300/30 bg-[#120a2a]/80 px-4 py-3 shadow-[0_0_34px_rgba(124,92,255,.4)] backdrop-blur lg:flex" aria-hidden="true">
              <Zap className="h-5 w-5 text-[#7dd3fc]" />
              <span className="text-[11px] font-black leading-5 text-white">{storeConfig.features.autoTopup.enabled ? 'شحن آلي فوري' : 'الشحن الآلي'}<span className="block text-[10px] font-semibold text-violet-200/80">{storeConfig.features.autoTopup.enabled ? 'متاح الآن' : 'ستتوفر قريباً'}</span></span>
            </div>
          </div>
        </div>
      </section>


      {/* ===== Luxury showcase carousel (Embla, auto-play on screen) ===== */}
      <section className="mx-auto max-w-[1400px] px-4 pt-6 sm:px-6" aria-label="عرض مميز">
        {idle ? (
          <Suspense fallback={<div className="aspect-[16/8] rounded-[1.6rem] border border-[#38bdf8]/20 bg-[#05070f]" aria-hidden="true" />}>
            <ShowcaseCarousel />
          </Suspense>
        ) : (
          <div className="aspect-[16/8] rounded-[1.6rem] border border-[#38bdf8]/20 bg-[#05070f]" aria-hidden="true" />
        )}
      </section>

      {/* ===== Clickable offers/sections marquee: real content, no invented prices ===== */}
      <section className="mx-auto max-w-[1400px] px-4 pt-6 sm:px-6" aria-label="عروض وأقسام سريعة">
        <div className="lux-marquee lux-beam relative rounded-2xl border border-[#c6a15b]/30 bg-gradient-to-l from-[#1a1230] via-[#0d0c10] to-[#2a1c08] py-3.5" dir="ltr">
          <div className="lux-marquee-track">
            {[0, 1].map((copy) => (
              <span key={copy} className="flex shrink-0 items-center gap-3 pe-3" aria-hidden={copy === 1}>
                {[
                  { href: '/games', label: '🎮 شحن الألعاب — ببجي وفري فاير وإي فوتبول' },
                  { href: '/offers', label: '🏷️ قسم العروض المعتمدة' },
                  { href: '/apps', label: '📱 اشتراكات بث وموسيقى وذكاء اصطناعي' },
                  { href: '/wallet', label: '👛 محفظتك الرقمية بالأوقية' },
                  { href: '/track', label: '📦 تتبع طلبك برقمه' },
                  { href: '/support', label: '💬 دعم بشري ومساعد عربي فوري' },
                  { href: '/games', label: '💳 دفع محلي: بنكيلي • مصرفي • السداد • Binance' },
                  { href: '/account', label: '⭐ الأسعار بالأوقية MRU تظهر للمسجلين' },
                ].map((item) => (
                  <Link key={item.label} href={item.href} tabIndex={copy === 1 ? -1 : undefined} dir="rtl"
                    className="lux-chip whitespace-nowrap rounded-full border border-[#c6a15b]/35 bg-black/45 px-4 py-2 text-xs font-black text-[#f0d48c]">
                    {item.label} <span className="text-[#c6a15b]">✦</span>
                  </Link>
                ))}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* ===== Sections — each opens only when pressed ===== */}
      <section className="mx-auto max-w-[1400px] px-4 py-10 sm:px-6" aria-label="أقسام المتجر">
        <h2 className="text-2xl font-black text-[#f6efdf] sm:text-3xl">أقسام المتجر</h2>
        <p className="mt-2 text-xs leading-6 text-[#93866c]">كل شيء في قسمه — اضغط على القسم لفتحه.</p>
        <div className="mt-7 grid grid-cols-1 gap-4 min-[520px]:grid-cols-2 xl:grid-cols-3">
          {sections.map(({ href, title, desc, image, icon: Icon, cta }, index) => (
            <article key={href} data-gsap="section-card"
              className={`t-card holo-card group relative overflow-hidden rounded-3xl border border-[#38bdf8]/25 shadow-[0_18px_45px_rgba(0,0,0,.45)] transition hover:-translate-y-1 hover:border-[#7dd3fc]/70 hover:shadow-[0_28px_60px_rgba(37,99,255,.35)] ${index === 0 ? 'min-[520px]:col-span-2 xl:col-span-1' : ''}`}>
              <div className="relative aspect-[16/10] overflow-hidden">
                <img src={asset(image)} alt="" aria-hidden="true" loading="eager" decoding="async" className="lux-kenburns h-full w-full object-cover transition duration-700 group-hover:scale-105" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/94 via-black/45 to-transparent" />
                <div className="holo-foil" aria-hidden="true" />
                <div className="holo-sheen" aria-hidden="true" />
                <div className="absolute inset-x-0 bottom-0 p-5">
                  <span className="mb-3 flex h-11 w-11 items-center justify-center rounded-2xl border border-[#c6a15b]/35 bg-black/55 text-[#7dd3fc] backdrop-blur"><Icon className="h-5 w-5" /></span>
                  <h3 className="text-lg font-black text-white drop-shadow">{title}</h3>
                  <p className="mt-1 text-[11px] leading-5 text-white/70">{desc}</p>
                  <Link href={href} aria-label={cta}
                    className="mt-4 flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#f0d48c] to-[#b78b43] py-3 text-xs font-black text-[#17130b] shadow-[0_10px_30px_rgba(198,161,91,.4)] transition hover:brightness-110">
                    {cta}<ArrowLeft className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* ===== How ordering works ===== */}
      <section data-reveal className="mx-auto max-w-[1400px] px-4 pb-10 sm:px-6" aria-label="كيف تطلب">
        <h2 className="text-xl font-black text-[#f6efdf] sm:text-2xl">كيف تطلب؟ ثلاث خطوات</h2>
        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
          {[
            { n: '١', t: 'اختر قسمك وباقتك', d: 'افتح قسم الألعاب أو التطبيقات، سجّل دخولك، واختر الباقة بسعرها بالأوقية.' },
            { n: '٢', t: 'ادفع محلياً وارفع الإثبات', d: 'بنكيلي أو مصرفي أو السداد أو Binance، وارفع صورة إثبات التحويل في طلبك.' },
            { n: '٣', t: 'تابع واستلم', d: 'نتحقق من الدفع وننفّذ الشحن، وتابع حالة طلبك خطوة بخطوة من صفحة التتبع.' },
          ].map((step) => (
            <div key={step.n} className="holo-card relative overflow-hidden rounded-3xl border border-[#38bdf8]/20 bg-gradient-to-br from-[#0a1226] to-[#05070f] p-5">
              <span className="step-num text-4xl font-black">{step.n}</span>
              <h3 className="mt-2 text-sm font-black text-white">{step.t}</h3>
              <p className="mt-1 text-[11px] leading-6 text-[#a99b7e]">{step.d}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ===== Feature strip ===== */}
      <section className="mx-auto grid max-w-[1400px] grid-cols-1 gap-3 px-4 pb-14 sm:grid-cols-2 sm:px-6 xl:grid-cols-4" aria-label="مزايا المتجر">
        {features.map(({ icon: Icon, title, desc }) => (
          <div key={title} data-gsap="feature" className="t-card flex items-center gap-4 rounded-2xl border border-[#38bdf8]/18 bg-gradient-to-br from-[#0a1226] to-[#05070f] px-5 py-4 shadow-[0_12px_34px_rgba(0,0,0,.3)]">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-[#c6a15b]/30 bg-[#c6a15b]/[.09] text-[#7dd3fc] shadow-[0_0_30px_rgba(198,161,91,.35)]"><Icon className="h-6 w-6" /></span>
            <span className="min-w-0">
              <span className="block text-sm font-black text-[#f3e9d7]">{title}</span>
              <span className="mt-0.5 block text-[11px] leading-5 text-[#a99b7e]">{desc}</span>
            </span>
          </div>
        ))}
      </section>
    </div>
  );
}
