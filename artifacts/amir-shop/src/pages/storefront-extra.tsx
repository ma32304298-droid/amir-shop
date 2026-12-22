import { useState, type FormEvent } from 'react';
import { Link, useLocation } from 'wouter';
import {
  ArrowLeft, BadgePercent, Clock3, Headphones, Mail,
  MessageCircle, PackageSearch, Send, Sparkles, Zap,
} from 'lucide-react';
import { storeConfig, supportChannels } from '@/lib/store-config';
import { officialAppIcons } from '@/lib/official-art';

function PageShell({ eyebrow, title, subtitle, children }: {
  eyebrow: string; title: string; subtitle: string; children: React.ReactNode;
}) {
  return (
    <div className="marketplace-gold min-w-0 flex-1">
      <section className="mx-auto max-w-[1320px] px-5 py-12 sm:px-8 lg:px-12">
        <p className="mb-2 text-[10px] font-bold tracking-[.22em] text-[#b99b5d]">{eyebrow}</p>
        <h1 className="text-3xl font-black text-[#f6efdf] sm:text-4xl">{title}</h1>
        <p className="mt-3 max-w-2xl text-sm leading-7 text-[#b9ad96]">{subtitle}</p>
        <div className="mt-10">{children}</div>
      </section>
    </div>
  );
}

const subscriptionCards = [
  { name: 'Netflix', image: officialAppIcons.netflix, ar: 'نتفليكس', desc: 'اشتراكات مشاهدة بجودة عالية', category: 'streaming_subscription', accent: 'from-[#3a0d12] to-[#160608]', ring: 'border-red-500/25' },
  { name: 'Shahid VIP', image: officialAppIcons.shahid, ar: 'شاهد VIP', desc: 'أفلام ومسلسلات عربية وعالمية', category: 'streaming_subscription', accent: 'from-[#241243] to-[#0d0722]', ring: 'border-violet-500/30' },
  { name: 'Spotify', image: officialAppIcons.spotify, ar: 'سبوتيفاي', desc: 'موسيقى وبودكاست بلا إعلانات', category: 'streaming_subscription', accent: 'from-[#0c2b18] to-[#05140b]', ring: 'border-emerald-500/25' },
  { name: 'ChatGPT', image: officialAppIcons.chatgpt, ar: 'شات جي بي تي', desc: 'اشتراك ChatGPT Plus الرسمي', category: 'ai_subscription', accent: 'from-[#0d2b33] to-[#061418]', ring: 'border-cyan-500/25' },
  { name: 'Claude', image: officialAppIcons.claude, ar: 'كلود', desc: 'اشتراك Claude Pro الرسمي من Anthropic', category: 'ai_subscription', accent: 'from-[#331a0d] to-[#180c06]', ring: 'border-orange-400/25' },
  { name: 'Google AI', image: officialAppIcons['google ai'], ar: 'جوجل AI', desc: 'خطط Google AI Plus وPro وUltra عبر Gemini', category: 'ai_subscription', accent: 'from-[#12233d] to-[#070f1e]', ring: 'border-sky-400/25' },
];

export function AppsPage() {
  return (
    <PageShell eyebrow="APPS & SUBSCRIPTIONS" title="التطبيقات والاشتراكات"
      subtitle="اشتراكات التطبيقات والخدمات الرقمية. اختر تطبيقك، وتظهر باقاته وأسعاره بالأوقية بعد تسجيل الدخول.">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {subscriptionCards.map(({ name, ar, desc, image, category, accent, ring }) => (
          <article key={name} className={`holo-card group relative overflow-hidden rounded-3xl border ${ring} bg-gradient-to-br ${accent} p-6 shadow-[0_18px_45px_rgba(0,0,0,.35)] transition hover:-translate-y-1`}>
            <div className="holo-sheen" aria-hidden="true" />
            <img src={`${import.meta.env.BASE_URL}${image}`} alt={name} loading="lazy" decoding="async" className="h-14 w-14 rounded-2xl border border-white/15 object-cover shadow-lg" />
            <h2 className="mt-5 text-lg font-black text-white">{ar}</h2>
            <p className="mt-1 text-xs font-semibold tracking-wide text-white/50" dir="ltr">{name}</p>
            <p className="mt-3 min-h-10 text-xs leading-6 text-white/65">{desc}</p>
            <Link href={`/catalog?category=${category}`} className="mt-5 flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#e4c77f] to-[#b78b43] py-3 text-xs font-black text-[#17130b] transition hover:brightness-110">
              عرض الباقات<ArrowLeft className="h-3.5 w-3.5" />
            </Link>
            <p className="mt-3 flex items-center justify-center gap-1.5 text-[10px] text-white/45"><Clock3 className="h-3 w-3" />الباقات والأسعار تظهر بعد تسجيل الدخول</p>
          </article>
        ))}
      </div>
      <AutoTopupBanner />
    </PageShell>
  );
}

function AutoTopupBanner() {
  const enabled = storeConfig.features.autoTopup.enabled;
  return (
    <section aria-label="الشحن الآلي" className="relative mt-10 overflow-hidden rounded-3xl border border-violet-400/25 bg-gradient-to-br from-[#1c1038] via-[#100b24] to-[#0b0b09] px-6 py-9 sm:px-10">
      <div className="pointer-events-none absolute -end-16 -top-20 h-64 w-64 rounded-full bg-violet-500/15 blur-[80px]" />
      <div className="relative flex flex-col items-start gap-5 sm:flex-row sm:items-center">
        <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-violet-300/30 bg-violet-400/10 text-violet-200"><Zap className="h-7 w-7" /></span>
        <div className="min-w-0 flex-1">
          <h2 className="text-xl font-black text-white">الشحن الآلي الفوري</h2>
          <p className="mt-2 max-w-2xl text-xs leading-7 text-white/65 sm:text-sm">
            نظام الشحن الآلي مبني داخل المتجر وجاهز للتشغيل فور ربط مزود الشحن. حتى ذلك الحين يتم تنفيذ الطلبات يدوياً بعد التحقق من الدفع.
          </p>
        </div>
        <span className={`shrink-0 rounded-full border px-4 py-2 text-xs font-black ${enabled ? 'border-emerald-400/40 bg-emerald-400/10 text-emerald-200' : 'border-[#d7b86f]/40 bg-[#d7b86f]/10 text-[#ecd28f]'}`}>
          {enabled ? 'متاح الآن' : 'ستتوفر قريباً'}
        </span>
      </div>
    </section>
  );
}

export function OffersPage() {
  return (
    <PageShell eyebrow="OFFERS" title="العروض"
      subtitle="عروض وخصومات المتجر. تظهر هنا العروض الفعلية المعتمدة فقط، بأسعار واضحة بالأوقية الجديدة.">
      <div className="rounded-3xl border border-dashed border-[#c6a15b]/25 bg-[#11100c]/80 px-6 py-16 text-center">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-[#c6a15b]/25 bg-[#c6a15b]/[.08] text-[#d7b86f]"><BadgePercent className="h-7 w-7" /></span>
        <h2 className="mt-5 text-lg font-black text-[#f1e7d3]">عروض جديدة في الطريق</h2>
        <p className="mx-auto mt-2 max-w-md text-xs leading-7 text-[#a99b7e]">ستتوفر قريباً. تابع هذه الصفحة، وستظهر العروض المعتمدة هنا فور إطلاقها.</p>
        <Link href="/catalog" className="mt-6 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#e4c77f] to-[#b78b43] px-6 py-3 text-xs font-black text-[#17130b] transition hover:brightness-110">تصفح المتجر<ArrowLeft className="h-3.5 w-3.5" /></Link>
      </div>
      <AutoTopupBanner />
    </PageShell>
  );
}

export function TrackPage() {
  const [, navigate] = useLocation();
  const [orderId, setOrderId] = useState('');
  const submit = (event: FormEvent) => {
    event.preventDefault();
    const id = orderId.trim();
    if (id) navigate(`/orders/${encodeURIComponent(id)}`);
  };
  return (
    <PageShell eyebrow="ORDER TRACKING" title="تتبع الطلب"
      subtitle="أدخل رقم طلبك لمتابعة حالته، أو افتح صفحة طلباتي إن كنت مسجلاً الدخول.">
      <form onSubmit={submit} className="mx-auto max-w-xl rounded-3xl border border-[#c6a15b]/20 bg-[#11100c] p-6 sm:p-8">
        <label htmlFor="track-order-id" className="text-xs font-bold text-[#d8c9a3]">رقم الطلب</label>
        <div className="mt-3 flex items-center gap-2 rounded-xl border border-white/10 bg-white/[.035] px-4 py-3">
          <PackageSearch className="h-4 w-4 shrink-0 text-[#b99b5d]" />
          <input id="track-order-id" value={orderId} onChange={e => setOrderId(e.target.value)} placeholder="مثال: 123" inputMode="numeric"
            className="min-w-0 flex-1 bg-transparent text-sm text-white outline-none placeholder:text-[#94876e]" />
        </div>
        <button type="submit" className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#e4c77f] to-[#b78b43] py-3.5 text-sm font-black text-[#17130b] transition hover:brightness-110">
          تتبع الطلب<ArrowLeft className="h-4 w-4" />
        </button>
        <Link href="/orders" className="mt-4 block text-center text-xs font-bold text-[#d9b96e] hover:text-[#f1d99f]">أو افتح طلباتي</Link>
      </form>
    </PageShell>
  );
}

const channelMeta = {
  whatsapp: { label: 'دعم واتساب', desc: 'راسلنا على واتساب للمساعدة في طلبك', icon: MessageCircle },
  telegram: { label: 'دعم تيليجرام', desc: 'راسلنا على تيليجرام للمساعدة في طلبك', icon: Send },
  email: { label: 'دعم البريد', desc: 'أرسل لنا بريداً وسنرد عليك', icon: Mail },
} as const;

export function SupportPage() {
  const channels = supportChannels();
  const { hours, note } = storeConfig.support;
  return (
    <PageShell eyebrow="SUPPORT" title="الدعم وخدمة العملاء"
      subtitle="اختر قناة الدعم المناسبة لك. القنوات التي لم تُفعّل بعد تظهر كـ«ستتوفر قريباً».">
      {hours && <p className="mb-6 inline-flex items-center gap-2 rounded-full border border-[#c6a15b]/25 bg-[#c6a15b]/[.07] px-4 py-2 text-xs font-bold text-[#e0c37e]"><Clock3 className="h-3.5 w-3.5" />{hours}</p>}
      {note && <p className="mb-6 ms-2 inline-flex items-center gap-2 rounded-full border border-emerald-400/25 bg-emerald-400/[.07] px-4 py-2 text-xs font-bold text-emerald-200"><Sparkles className="h-3.5 w-3.5" />{note}</p>}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {channels.map(({ key, href }) => {
          const { label, desc, icon: Icon } = channelMeta[key];
          const body = (
            <>
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl border border-[#c6a15b]/25 bg-[#c6a15b]/[.08] text-[#d7b86f]"><Icon className="h-6 w-6" /></span>
              <h2 className="mt-5 text-base font-black text-[#f1e7d3]">{label}</h2>
              <p className="mt-2 min-h-10 text-xs leading-6 text-[#a99b7e]">{desc}</p>
              <span className={`mt-4 inline-flex rounded-full border px-3 py-1.5 text-[11px] font-black ${href ? 'border-emerald-400/35 bg-emerald-400/10 text-emerald-200' : 'border-[#d7b86f]/35 bg-[#d7b86f]/10 text-[#ecd28f]'}`}>
                {href ? 'تواصل الآن' : 'ستتوفر قريباً'}
              </span>
            </>
          );
          const cls = 'block rounded-3xl border border-[#c6a15b]/15 bg-[#11100c] p-6 transition hover:-translate-y-1 hover:border-[#d7b86f]/45';
          return href
            ? <a key={key} href={href} target={key === 'email' ? undefined : '_blank'} rel="noreferrer" className={cls}>{body}</a>
            : <div key={key} aria-disabled="true" className={`${cls} opacity-80`}>{body}</div>;
        })}
      </div>
      <div className="mt-8 flex items-start gap-3 rounded-2xl border border-white/[.07] bg-white/[.025] px-5 py-4 text-xs leading-7 text-[#b7aa8e]">
        <Headphones className="mt-1 h-4 w-4 shrink-0 text-[#d7b86f]" />
        <p>عند التواصل بخصوص طلب، اذكر رقم الطلب حتى نساعدك أسرع. يمكنك أيضاً متابعة حالة طلبك من صفحة <Link href="/track" className="font-bold text-[#e0c37e] hover:underline">تتبع الطلب</Link>.</p>
      </div>
      <p className="mt-6 flex items-center gap-2 text-[11px] text-[#8f836c]"><Sparkles className="h-3.5 w-3.5 text-[#b99b5d]" />قنوات دعم إضافية ستتوفر قريباً.</p>
    </PageShell>
  );
}
