import { useEffect, useState } from 'react';
import { Link, useLocation } from 'wouter';
import { supabase } from '@/lib/supabase';
import i18n from '@/lib/i18n';
import { toast } from 'sonner';
import {
  Bell, Globe2, KeyRound, Loader2, LogOut, Mail, Phone, Settings2,
  ShieldAlert, Smartphone, Trash2, UserRound,
} from 'lucide-react';

type Profile = {
  display_name: string | null;
  phone: string | null;
  notify_order_updates: boolean;
  preferred_language: string;
};

const PROVIDER_LABELS: Record<string, string> = {
  email: 'البريد وكلمة المرور',
  google: 'Google',
  apple: 'Apple',
  facebook: 'Facebook',
};

const card = 'rounded-3xl border border-white/10 bg-card p-6 shadow-2xl sm:p-7';
const input = 'w-full rounded-xl border border-white/10 bg-background py-3 px-4 text-white outline-none focus:border-[#c6a15b]/50';
const goldBtn = 'flex items-center justify-center gap-2 rounded-xl bg-gradient-to-l from-[#c6a15b] to-[#b78b43] px-5 py-3 text-sm font-black text-[#17130b] transition hover:brightness-110 disabled:opacity-60';

export default function AccountSettingsPage() {
  const [, setLocation] = useLocation();
  const [loading, setLoading] = useState(true);
  const [userId, setUserId] = useState<string | null>(null);
  const [email, setEmail] = useState<string | null>(null);
  const [providers, setProviders] = useState<string[]>([]);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [notify, setNotify] = useState(true);
  const [language, setLanguage] = useState('ar');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    let alive = true;
    (async () => {
      const { data } = await supabase.auth.getSession();
      const user = data.session?.user;
      if (!alive) return;
      if (!user) {
        setLocation('/account?next=/account/settings');
        return;
      }
      setUserId(user.id);
      setEmail(user.email ?? null);
      const ids = (user.identities ?? []).map((i) => i.provider);
      setProviders(ids.length ? ids : [String(user.app_metadata?.provider ?? 'email')]);
      const metaName = (user.user_metadata?.full_name || user.user_metadata?.name || '') as string;
      const { data: profile } = await supabase
        .from('profiles')
        .select('display_name, phone, notify_order_updates, preferred_language')
        .eq('user_id', user.id)
        .maybeSingle<Profile>();
      if (!alive) return;
      setName(profile?.display_name ?? metaName ?? '');
      setPhone(profile?.phone ?? '');
      setNotify(profile?.notify_order_updates ?? true);
      setLanguage(profile?.preferred_language ?? 'ar');
      setLoading(false);
    })();
    return () => { alive = false; };
  }, [setLocation]);

  const saveProfile = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!userId) return;
    if (name.trim().length < 2) { toast.error('أدخل اسمًا من حرفين على الأقل.'); return; }
    if (phone.trim() && !/^[+\d][\d\s-]{6,}$/.test(phone.trim())) {
      toast.error('رقم الهاتف غير صحيح.');
      return;
    }
    setSavingProfile(true);
    try {
      const { error } = await supabase
        .from('profiles')
        .update({
          display_name: name.trim(),
          phone: phone.trim() || null,
          notify_order_updates: notify,
          preferred_language: language,
        })
        .eq('user_id', userId);
      if (error) throw error;
      // Keep auth metadata in sync so the header shows the new name at once.
      await supabase.auth.updateUser({ data: { full_name: name.trim() } });
      if (i18n.language !== language) void i18n.changeLanguage(language);
      toast.success('حُفظت إعدادات حسابك.');
    } catch {
      toast.error('تعذر حفظ الإعدادات. حاول مرة أخرى.');
    } finally {
      setSavingProfile(false);
    }
  };

  const hasEmailPassword = providers.includes('email');

  const savePassword = async (event: React.FormEvent) => {
    event.preventDefault();
    if (password.length < 8) { toast.error('كلمة المرور يجب أن تكون 8 أحرف على الأقل.'); return; }
    if (password !== confirmPassword) { toast.error('كلمتا المرور غير متطابقتين.'); return; }
    setSavingPassword(true);
    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;
      setPassword('');
      setConfirmPassword('');
      if (!hasEmailPassword) setProviders((p) => [...p, 'email']);
      toast.success(hasEmailPassword ? 'تم تغيير كلمة المرور.' : 'تم تعيين كلمة مرور للمتجر. يمكنك الآن الدخول بالبريد أيضًا.');
    } catch {
      toast.error('تعذر حفظ كلمة المرور. حاول مرة أخرى.');
    } finally {
      setSavingPassword(false);
    }
  };

  const signOutEverywhere = async () => {
    setBusy('global');
    try {
      const { error } = await supabase.auth.signOut({ scope: 'global' });
      if (error) throw error;
      toast.success('تم تسجيل الخروج من كل الأجهزة.');
      setLocation('/account');
    } catch {
      toast.error('تعذر تسجيل الخروج من كل الأجهزة.');
    } finally {
      setBusy(null);
    }
  };

  if (loading) {
    return (
      <div dir="rtl" className="flex flex-1 items-center justify-center py-24 text-[#d7b86f]">
        <Loader2 className="h-8 w-8 animate-spin" aria-label="جارٍ تحميل الإعدادات" />
      </div>
    );
  }

  return (
    <div dir="rtl" className="mx-auto w-full max-w-2xl flex-1 px-4 py-10">
      <div className="mb-7 flex items-center gap-4">
        <div className="rounded-2xl border border-[#c6a15b]/20 bg-[#c6a15b]/10 p-3.5 text-[#d7b86f]"><Settings2 className="h-7 w-7" /></div>
        <div>
          <p className="text-[10px] font-bold tracking-[.25em] text-[#d7b86f]">AMIR SHOP • SETTINGS</p>
          <h1 className="text-2xl font-black text-white">إعدادات حسابي</h1>
          <p className="text-sm text-muted-foreground">بياناتك وتفضيلاتك وأمان حسابك في مكان واحد.</p>
        </div>
      </div>

      <div className="grid gap-5">
        <section className={card} aria-labelledby="settings-profile">
          <h2 id="settings-profile" className="mb-1 flex items-center gap-2 text-lg font-black text-white"><UserRound className="h-5 w-5 text-[#d7b86f]" /> بياناتي</h2>
          <div className="mb-5 grid gap-2 text-sm text-muted-foreground">
            <p className="flex flex-wrap items-center gap-2"><Mail className="h-4 w-4 text-[#d7b86f]" /> البريد: <span dir="ltr" className="break-all font-semibold text-white">{email ?? '—'}</span></p>
            <p className="flex flex-wrap items-center gap-2"><KeyRound className="h-4 w-4 text-[#d7b86f]" /> طريقة الدخول: <span className="font-semibold text-white">{providers.map((p) => PROVIDER_LABELS[p] ?? p).join(' + ')}</span></p>
          </div>
          <form onSubmit={saveProfile} className="grid gap-4">
            <label className="block text-sm font-medium text-white/80">الاسم المعروض
              <input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" className={`${input} mt-2`} placeholder="اسمك الذي يظهر في المتجر" />
            </label>
            <label className="block text-sm font-medium text-white/80">رقم الهاتف (اختياري)
              <span className="relative mt-2 block">
                <Phone className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <input value={phone} onChange={(e) => setPhone(e.target.value)} autoComplete="tel" inputMode="tel" dir="ltr" className={`${input} pr-10 text-left`} placeholder="+222 ..." />
              </span>
              <span className="mt-1.5 block text-[11px] text-muted-foreground">يساعدنا نتواصل معك عن طلبك عند الحاجة.</span>
            </label>

            <div className="flex items-center justify-between gap-4 rounded-2xl border border-white/10 bg-black/20 px-4 py-3.5">
              <span className="flex items-start gap-3">
                <Bell className="mt-0.5 h-5 w-5 text-[#d7b86f]" />
                <span>
                  <span className="block text-sm font-bold text-white">إشعارات تحديثات الطلب</span>
                  <span className="block text-[11px] leading-5 text-muted-foreground">نعلمك داخل المتجر عند تغيّر حالة طلبك.</span>
                </span>
              </span>
              <button type="button" role="switch" aria-checked={notify} aria-label="إشعارات تحديثات الطلب"
                onClick={() => setNotify((v) => !v)}
                className={`relative h-7 w-12 shrink-0 rounded-full transition ${notify ? 'bg-gradient-to-l from-[#c6a15b] to-[#b78b43]' : 'bg-white/15'}`}>
                <span className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-all ${notify ? 'right-1' : 'right-6'}`} />
              </button>
            </div>

            <label className="block text-sm font-medium text-white/80">
              <span className="flex items-center gap-2"><Globe2 className="h-4 w-4 text-[#d7b86f]" /> لغة الواجهة المفضلة</span>
              <select value={language} onChange={(e) => setLanguage(e.target.value)} className={`${input} mt-2`}>
                <option value="ar">العربية</option>
                <option value="fr">Français</option>
                <option value="en">English</option>
              </select>
              <span className="mt-1.5 block text-[11px] text-muted-foreground">تُحفظ في حسابك وتُطبق عند دخولك.</span>
            </label>

            <button type="submit" disabled={savingProfile} className={goldBtn}>
              {savingProfile ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              {savingProfile ? 'جارٍ الحفظ...' : 'حفظ الإعدادات'}
            </button>
          </form>
        </section>

        <section className={card} aria-labelledby="settings-password">
          <h2 id="settings-password" className="mb-2 flex items-center gap-2 text-lg font-black text-white"><KeyRound className="h-5 w-5 text-[#d7b86f]" /> كلمة المرور</h2>
          {!hasEmailPassword && (
            <p className="mb-4 rounded-2xl border border-[#c6a15b]/25 bg-[#c6a15b]/[.07] px-4 py-3 text-[13px] leading-6 text-[#e8dcc0]">
              دخلت عبر Google، فكلمة سرك عند Google ولا نعرفها. إن أردت، عيّن كلمة مرور خاصة بالمتجر هنا لتتمكن من الدخول ببريدك أيضًا.
            </p>
          )}
          <form onSubmit={savePassword} className="grid gap-4">
            <label className="block text-sm font-medium text-white/80">{hasEmailPassword ? 'كلمة المرور الجديدة' : 'كلمة مرور المتجر'}
              <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" minLength={8} className={`${input} mt-2`} placeholder="8 أحرف على الأقل" />
            </label>
            <label className="block text-sm font-medium text-white/80">تأكيد كلمة المرور
              <input type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} autoComplete="new-password" minLength={8} className={`${input} mt-2`} />
            </label>
            <button type="submit" disabled={savingPassword} className={goldBtn}>
              {savingPassword ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              {savingPassword ? 'جارٍ الحفظ...' : hasEmailPassword ? 'تغيير كلمة المرور' : 'تعيين كلمة مرور للمتجر'}
            </button>
          </form>
        </section>

        <section className={card} aria-labelledby="settings-sessions">
          <h2 id="settings-sessions" className="mb-2 flex items-center gap-2 text-lg font-black text-white"><Smartphone className="h-5 w-5 text-[#d7b86f]" /> الجلسات</h2>
          <p className="mb-4 text-sm leading-6 text-muted-foreground">إن سجّلت الدخول من جهاز لم يعد معك، أغلق كل الجلسات دفعة واحدة وستحتاج تسجيل الدخول من جديد هنا أيضًا.</p>
          <button type="button" onClick={() => void signOutEverywhere()} disabled={busy === 'global'}
            className="flex items-center justify-center gap-2 rounded-xl border border-red-400/25 px-5 py-3 text-sm font-bold text-red-300 transition hover:bg-red-400/10 disabled:opacity-50">
            {busy === 'global' ? <Loader2 className="h-4 w-4 animate-spin" /> : <LogOut className="h-4 w-4" />}
            تسجيل الخروج من كل الأجهزة
          </button>
        </section>

        <section className={`${card} border-red-400/20`} aria-labelledby="settings-delete">
          <h2 id="settings-delete" className="mb-2 flex items-center gap-2 text-lg font-black text-red-200"><ShieldAlert className="h-5 w-5" /> حذف الحساب</h2>
          <p className="mb-4 text-sm leading-6 text-muted-foreground">
            حذف الحساب نهائي ويشمل بياناتك وطلباتك، لذلك ينفّذه فريق الدعم بعد التحقق من هويتك حتى لا يُحذف حسابك بالخطأ أو بيد غيرك.
          </p>
          {!confirmDelete ? (
            <button type="button" onClick={() => setConfirmDelete(true)}
              className="flex items-center justify-center gap-2 rounded-xl border border-red-400/25 px-5 py-3 text-sm font-bold text-red-300 transition hover:bg-red-400/10">
              <Trash2 className="h-4 w-4" /> طلب حذف حسابي
            </button>
          ) : (
            <div className="rounded-2xl border border-red-400/25 bg-red-400/[.06] px-4 py-4">
              <p className="mb-3 text-sm font-bold leading-6 text-red-100">متأكد؟ سيتواصل معك الدعم للتحقق ثم يحذف حسابك نهائيًا.</p>
              <div className="flex flex-wrap gap-2">
                <Link href={`/support?topic=delete-account`} className="flex items-center gap-2 rounded-xl bg-red-500/90 px-4 py-2.5 text-sm font-black text-white transition hover:bg-red-500">
                  <Trash2 className="h-4 w-4" /> نعم، أرسل طلب الحذف للدعم
                </Link>
                <button type="button" onClick={() => setConfirmDelete(false)} className="rounded-xl border border-white/15 px-4 py-2.5 text-sm font-bold text-white hover:bg-white/5">إلغاء</button>
              </div>
            </div>
          )}
        </section>

        <Link href="/account" className="text-center text-sm text-muted-foreground hover:text-[#f4ead6]">العودة لحسابي</Link>
      </div>
    </div>
  );
}
