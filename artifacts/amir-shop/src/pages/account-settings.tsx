import { useEffect, useState } from 'react';
import { Link, useLocation } from 'wouter';
import { supabase } from '@/lib/supabase';
import i18n from '@/lib/i18n';
import { toast } from 'sonner';
import {
  Bell, Camera, Coins, CreditCard, Gamepad2, Globe2, KeyRound, Loader2,
  LogOut, Mail, MessageCircle, Phone, Plus, Settings2, ShieldAlert,
  Smartphone, Sparkles, Star, Trash2, UserRound,
} from 'lucide-react';

type Profile = {
  display_name: string | null;
  phone: string | null;
  whatsapp: string | null;
  avatar_url: string | null;
  notify_order_updates: boolean;
  notify_offers: boolean;
  notify_whatsapp: boolean;
  notify_telegram: boolean;
  preferred_language: string;
  preferred_currency: string;
  preferred_payment_method: string | null;
  reduce_motion: boolean;
};

type SavedGameId = {
  id: number;
  game_label: string;
  player_id: string;
  note: string | null;
  is_default: boolean;
};

const PROVIDER_LABELS: Record<string, string> = {
  email: 'البريد وكلمة المرور',
  google: 'Google',
  apple: 'Apple',
  facebook: 'Facebook',
};

const PAYMENT_OPTIONS = [
  { key: '', label: 'بدون تفضيل' },
  { key: 'bankily', label: 'بنكيلي Bankily' },
  { key: 'masrivi', label: 'مصرفي Masrivi' },
  { key: 'sedad', label: 'السداد Sedad' },
  { key: 'binance', label: 'Binance' },
];

const card = 'rounded-3xl border border-white/10 bg-card p-6 shadow-2xl sm:p-7';
const input = 'w-full rounded-xl border border-white/10 bg-background py-3 px-4 text-white outline-none focus:border-sky-400/60';
const primaryBtn = 'flex items-center justify-center gap-2 rounded-xl bg-gradient-to-l from-sky-500 to-blue-600 px-5 py-3 text-sm font-black text-white transition hover:brightness-110 disabled:opacity-60';

function Toggle({ checked, onChange, label, description, icon }: {
  checked: boolean;
  onChange: (value: boolean) => void;
  label: string;
  description: string;
  icon: React.ReactNode;
}) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-2xl border border-white/10 bg-black/20 px-4 py-3.5">
      <span className="flex items-start gap-3">
        <span className="mt-0.5 text-sky-300">{icon}</span>
        <span>
          <span className="block text-sm font-bold text-white">{label}</span>
          <span className="block text-[11px] leading-5 text-muted-foreground">{description}</span>
        </span>
      </span>
      <button type="button" role="switch" aria-checked={checked} aria-label={label}
        onClick={() => onChange(!checked)}
        className={`relative h-7 w-12 shrink-0 rounded-full transition ${checked ? 'bg-gradient-to-l from-sky-500 to-blue-600' : 'bg-white/15'}`}>
        <span className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-all ${checked ? 'right-1' : 'right-6'}`} />
      </button>
    </div>
  );
}

export default function AccountSettingsPage() {
  const [, setLocation] = useLocation();
  const [loading, setLoading] = useState(true);
  const [userId, setUserId] = useState<string | null>(null);
  const [email, setEmail] = useState<string | null>(null);
  const [providers, setProviders] = useState<string[]>([]);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [notifyOrders, setNotifyOrders] = useState(true);
  const [notifyOffers, setNotifyOffers] = useState(true);
  const [notifyWhatsapp, setNotifyWhatsapp] = useState(false);
  const [notifyTelegram, setNotifyTelegram] = useState(false);
  const [language, setLanguage] = useState('ar');
  const [currency, setCurrency] = useState('MRU');
  const [preferredPayment, setPreferredPayment] = useState('');
  const [reduceMotion, setReduceMotion] = useState(false);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [savedIds, setSavedIds] = useState<SavedGameId[]>([]);
  const [newGameLabel, setNewGameLabel] = useState('');
  const [newPlayerId, setNewPlayerId] = useState('');
  const [newNote, setNewNote] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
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
      const ids = (user.identities ?? []).map(i => i.provider);
      setProviders(ids.length ? ids : [String(user.app_metadata?.provider ?? 'email')]);
      const metaName = (user.user_metadata?.full_name || user.user_metadata?.name || '') as string;
      const metaAvatar = (user.user_metadata?.avatar_url || user.user_metadata?.picture || null) as string | null;
      const [{ data: profile }, { data: gameIds }] = await Promise.all([
        supabase.from('profiles')
          .select('display_name, phone, whatsapp, avatar_url, notify_order_updates, notify_offers, notify_whatsapp, notify_telegram, preferred_language, preferred_currency, preferred_payment_method, reduce_motion')
          .eq('user_id', user.id)
          .maybeSingle<Profile>(),
        supabase.from('saved_game_ids' as never)
          .select('id, game_label, player_id, note, is_default')
          .eq('user_id', user.id)
          .order('is_default', { ascending: false })
          .order('created_at', { ascending: false }),
      ]);
      if (!alive) return;
      setName(profile?.display_name ?? metaName ?? '');
      setPhone(profile?.phone ?? '');
      setWhatsapp(profile?.whatsapp ?? '');
      setAvatarUrl(profile?.avatar_url ?? metaAvatar);
      setNotifyOrders(profile?.notify_order_updates ?? true);
      setNotifyOffers(profile?.notify_offers ?? true);
      setNotifyWhatsapp(profile?.notify_whatsapp ?? false);
      setNotifyTelegram(profile?.notify_telegram ?? false);
      setLanguage(profile?.preferred_language ?? 'ar');
      setCurrency(profile?.preferred_currency ?? 'MRU');
      setPreferredPayment(profile?.preferred_payment_method ?? '');
      setReduceMotion(profile?.reduce_motion ?? false);
      setSavedIds((gameIds ?? []) as unknown as SavedGameId[]);
      setLoading(false);
    })();
    return () => { alive = false; };
  }, [setLocation]);

  const saveProfile = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!userId) return;
    if (name.trim().length < 2) { toast.error('أدخل اسمًا من حرفين على الأقل.'); return; }
    for (const [value, label] of [[phone, 'الهاتف'], [whatsapp, 'واتساب']] as const) {
      if (value.trim() && !/^[+\d][\d\s-]{6,}$/.test(value.trim())) {
        toast.error(`رقم ${label} غير صحيح.`);
        return;
      }
    }
    setSavingProfile(true);
    try {
      const { error } = await supabase.from('profiles').update({
        display_name: name.trim(),
        phone: phone.trim() || null,
        whatsapp: whatsapp.trim() || null,
        avatar_url: avatarUrl,
        notify_order_updates: notifyOrders,
        notify_offers: notifyOffers,
        notify_whatsapp: notifyWhatsapp,
        notify_telegram: notifyTelegram,
        preferred_language: language,
        preferred_currency: currency,
        preferred_payment_method: preferredPayment || null,
        reduce_motion: reduceMotion,
      } as never).eq('user_id', userId);
      if (error) throw error;
      await supabase.auth.updateUser({ data: { full_name: name.trim() } });
      if (i18n.language !== language) void i18n.changeLanguage(language);
      document.documentElement.classList.toggle('reduce-motion', reduceMotion);
      toast.success('حُفظت إعدادات حسابك.');
    } catch {
      toast.error('تعذر حفظ الإعدادات. حاول مرة أخرى.');
    } finally {
      setSavingProfile(false);
    }
  };

  const uploadAvatar = async (file: File) => {
    if (!userId) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 2 * 1024 * 1024) {
      toast.error('اختر صورة JPG أو PNG أو WebP بحجم لا يتجاوز 2 ميغابايت.');
      return;
    }
    setUploadingAvatar(true);
    try {
      const ext = file.name.split('.').pop()?.toLowerCase() || 'png';
      const path = `${userId}/avatar.${ext}`;
      const { error } = await supabase.storage.from('avatars').upload(path, file, { upsert: true, contentType: file.type });
      if (error) throw error;
      const { data } = supabase.storage.from('avatars').getPublicUrl(path);
      const url = `${data.publicUrl}?v=${Date.now()}`;
      setAvatarUrl(url);
      await supabase.from('profiles').update({ avatar_url: url } as never).eq('user_id', userId);
      toast.success('تم تحديث صورتك.');
    } catch {
      toast.error('تعذر رفع الصورة. حاول مرة أخرى.');
    } finally {
      setUploadingAvatar(false);
    }
  };

  const addSavedId = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!userId) return;
    if (newGameLabel.trim().length < 2 || newPlayerId.trim().length < 2) {
      toast.error('أدخل اسم اللعبة ومعرّف اللاعب.');
      return;
    }
    setBusy('add-id');
    try {
      const { data, error } = await supabase.from('saved_game_ids' as never).insert({
        user_id: userId,
        game_label: newGameLabel.trim(),
        player_id: newPlayerId.trim(),
        note: newNote.trim() || null,
        is_default: savedIds.length === 0,
      } as never).select('id, game_label, player_id, note, is_default').single();
      if (error) throw error;
      setSavedIds(prev => [data as unknown as SavedGameId, ...prev]);
      setNewGameLabel(''); setNewPlayerId(''); setNewNote('');
      toast.success('حُفظ معرّف اللاعب. سيُملأ تلقائياً عند الطلب.');
    } catch {
      toast.error('تعذر الحفظ. ربما هذا المعرّف محفوظ من قبل.');
    } finally {
      setBusy(null);
    }
  };

  const makeDefaultId = async (id: number) => {
    if (!userId) return;
    setBusy(`default-${id}`);
    try {
      await supabase.from('saved_game_ids' as never).update({ is_default: false } as never).eq('user_id', userId);
      const { error } = await supabase.from('saved_game_ids' as never).update({ is_default: true } as never).eq('id', id);
      if (error) throw error;
      setSavedIds(prev => prev.map(item => ({ ...item, is_default: item.id === id })));
      toast.success('أصبح هذا المعرّف الافتراضي.');
    } catch {
      toast.error('تعذر التحديث.');
    } finally {
      setBusy(null);
    }
  };

  const deleteSavedId = async (id: number) => {
    setBusy(`delete-${id}`);
    try {
      const { error } = await supabase.from('saved_game_ids' as never).delete().eq('id', id);
      if (error) throw error;
      setSavedIds(prev => prev.filter(item => item.id !== id));
      toast.success('حُذف المعرّف المحفوظ.');
    } catch {
      toast.error('تعذر الحذف.');
    } finally {
      setBusy(null);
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
      if (!hasEmailPassword) setProviders(p => [...p, 'email']);
      toast.success(hasEmailPassword ? 'تم تغيير كلمة المرور.' : 'تم تعيين كلمة مرور للمتجر.');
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
      <div dir="rtl" className="flex flex-1 items-center justify-center py-24 text-sky-300">
        <Loader2 className="h-8 w-8 animate-spin" aria-label="جارٍ تحميل الإعدادات" />
      </div>
    );
  }

  return (
    <div dir="rtl" className="mx-auto w-full max-w-2xl flex-1 px-4 py-10">
      <div className="mb-7 flex items-center gap-4">
        <div className="rounded-2xl border border-sky-400/20 bg-sky-400/10 p-3.5 text-sky-300"><Settings2 className="h-7 w-7" /></div>
        <div>
          <p className="text-[10px] font-bold tracking-[.25em] text-sky-300">AMIR SHOP • SETTINGS</p>
          <h1 className="text-2xl font-black text-white">إعدادات حسابي</h1>
          <p className="text-sm text-muted-foreground">بياناتك ومعرّفاتك وإشعاراتك وأمان حسابك في مكان واحد.</p>
        </div>
      </div>

      <div className="grid gap-5">
        <section className={card} aria-labelledby="settings-profile">
          <h2 id="settings-profile" className="mb-4 flex items-center gap-2 text-lg font-black text-white"><UserRound className="h-5 w-5 text-sky-300" /> بياناتي</h2>
          <div className="mb-5 flex flex-wrap items-center gap-4">
            {avatarUrl ? (
              <img src={avatarUrl} alt="صورتك" className="h-16 w-16 rounded-2xl border border-white/15 object-cover" />
            ) : (
              <span className="flex h-16 w-16 items-center justify-center rounded-2xl border border-sky-400/30 bg-sky-400/10 text-2xl font-black text-sky-200">{(name.trim()[0] || 'A').toUpperCase()}</span>
            )}
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-white/15 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-white/5">
              {uploadingAvatar ? <Loader2 className="h-4 w-4 animate-spin" /> : <Camera className="h-4 w-4" />}
              تغيير الصورة
              <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only"
                onChange={event => { const file = event.target.files?.[0]; if (file) void uploadAvatar(file); event.target.value = ''; }} />
            </label>
          </div>
          <div className="mb-5 grid gap-2 text-sm text-muted-foreground">
            <p className="flex flex-wrap items-center gap-2"><Mail className="h-4 w-4 text-sky-300" /> البريد: <span dir="ltr" className="break-all font-semibold text-white">{email ?? '—'}</span></p>
            <p className="flex flex-wrap items-center gap-2"><KeyRound className="h-4 w-4 text-sky-300" /> طريقة الدخول: <span className="font-semibold text-white">{providers.map(p => PROVIDER_LABELS[p] ?? p).join(' + ')}</span></p>
          </div>
          <form onSubmit={saveProfile} className="grid gap-4">
            <label className="block text-sm font-medium text-white/80">الاسم المعروض
              <input value={name} onChange={e => setName(e.target.value)} autoComplete="name" className={`${input} mt-2`} placeholder="اسمك الذي يظهر في المتجر" />
            </label>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block text-sm font-medium text-white/80">رقم الهاتف (اختياري)
                <span className="relative mt-2 block">
                  <Phone className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <input value={phone} onChange={e => setPhone(e.target.value)} autoComplete="tel" inputMode="tel" dir="ltr" className={`${input} pr-10 text-left`} placeholder="+222 ..." />
                </span>
              </label>
              <label className="block text-sm font-medium text-white/80">رقم واتساب (اختياري)
                <span className="relative mt-2 block">
                  <MessageCircle className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <input value={whatsapp} onChange={e => setWhatsapp(e.target.value)} autoComplete="tel" inputMode="tel" dir="ltr" className={`${input} pr-10 text-left`} placeholder="+222 ..." />
                </span>
                <span className="mt-1.5 block text-[11px] text-muted-foreground">يُملأ تلقائياً في طلباتك لتسريع التواصل عن الشحن.</span>
              </label>
            </div>

            <h3 className="mt-2 flex items-center gap-2 text-sm font-black text-white"><Bell className="h-4 w-4 text-sky-300" /> الإشعارات</h3>
            <Toggle checked={notifyOrders} onChange={setNotifyOrders} icon={<Bell className="h-5 w-5" />}
              label="إشعارات تحديثات الطلب" description="نعلمك داخل المتجر عند تغيّر حالة طلبك." />
            <Toggle checked={notifyOffers} onChange={setNotifyOffers} icon={<Sparkles className="h-5 w-5" />}
              label="العروض والخصومات" description="تنبيهات العروض الجديدة والكوبونات." />
            <Toggle checked={notifyWhatsapp} onChange={setNotifyWhatsapp} icon={<MessageCircle className="h-5 w-5" />}
              label="إشعارات واتساب" description="تحديثات الطلب على رقم واتساب المحفوظ." />
            <Toggle checked={notifyTelegram} onChange={setNotifyTelegram} icon={<Smartphone className="h-5 w-5" />}
              label="إشعارات تيليجرام" description="تحديثات الطلب عبر تيليجرام عند توفرها." />

            <h3 className="mt-2 flex items-center gap-2 text-sm font-black text-white"><Globe2 className="h-4 w-4 text-sky-300" /> التفضيلات</h3>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block text-sm font-medium text-white/80">لغة الواجهة
                <select value={language} onChange={e => setLanguage(e.target.value)} className={`${input} mt-2`}>
                  <option value="ar">العربية</option>
                  <option value="fr">Français</option>
                  <option value="en">English</option>
                </select>
              </label>
              <label className="block text-sm font-medium text-white/80">
                <span className="flex items-center gap-2"><Coins className="h-4 w-4 text-sky-300" /> عملة العرض</span>
                <select value={currency} onChange={e => setCurrency(e.target.value)} className={`${input} mt-2`}>
                  <option value="MRU">الأوقية الجديدة (MRU)</option>
                  <option value="USD">الدولار (USD)</option>
                </select>
              </label>
              <label className="block text-sm font-medium text-white/80 sm:col-span-2">
                <span className="flex items-center gap-2"><CreditCard className="h-4 w-4 text-sky-300" /> وسيلة الدفع المفضلة</span>
                <select value={preferredPayment} onChange={e => setPreferredPayment(e.target.value)} className={`${input} mt-2`}>
                  {PAYMENT_OPTIONS.map(option => <option key={option.key} value={option.key}>{option.label}</option>)}
                </select>
                <span className="mt-1.5 block text-[11px] text-muted-foreground">تُختار تلقائياً عند إتمام الطلب إن كانت مفعّلة.</span>
              </label>
            </div>
            <Toggle checked={reduceMotion} onChange={setReduceMotion} icon={<Sparkles className="h-5 w-5" />}
              label="تقليل المؤثرات والحركات" description="واجهة أخف وأسرع على الأجهزة والاتصالات الضعيفة." />

            <button type="submit" disabled={savingProfile} className={primaryBtn}>
              {savingProfile ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              {savingProfile ? 'جارٍ الحفظ...' : 'حفظ الإعدادات'}
            </button>
          </form>
        </section>

        <section className={card} aria-labelledby="settings-game-ids">
          <h2 id="settings-game-ids" className="mb-1 flex items-center gap-2 text-lg font-black text-white"><Gamepad2 className="h-5 w-5 text-sky-300" /> معرّفات ألعابي المحفوظة</h2>
          <p className="mb-4 text-sm leading-6 text-muted-foreground">احفظ معرّف اللاعب مرة واحدة وسيُملأ تلقائياً عند كل طلب، مثل مواقع الشحن العالمية.</p>
          {savedIds.length > 0 && (
            <ul className="mb-4 grid gap-2.5">
              {savedIds.map(item => (
                <li key={item.id} className="flex flex-wrap items-center gap-3 rounded-2xl border border-white/10 bg-black/20 px-4 py-3">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-black text-white">{item.game_label}{item.note ? <span className="font-semibold text-muted-foreground"> — {item.note}</span> : null}</span>
                    <span dir="ltr" className="block truncate text-left font-mono text-sm text-sky-200">{item.player_id}</span>
                  </span>
                  {item.is_default ? (
                    <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/30 bg-amber-400/10 px-2.5 py-1 text-[11px] font-black text-amber-200"><Star className="h-3.5 w-3.5" />الافتراضي</span>
                  ) : (
                    <button type="button" disabled={busy === `default-${item.id}`} onClick={() => void makeDefaultId(item.id)}
                      className="rounded-lg border border-white/15 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-white/5 disabled:opacity-50">جعله الافتراضي</button>
                  )}
                  <button type="button" aria-label={`حذف معرّف ${item.game_label}`} disabled={busy === `delete-${item.id}`} onClick={() => void deleteSavedId(item.id)}
                    className="rounded-lg border border-red-400/25 p-2 text-red-300 hover:bg-red-400/10 disabled:opacity-50">
                    {busy === `delete-${item.id}` ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
                  </button>
                </li>
              ))}
            </ul>
          )}
          <form onSubmit={addSavedId} className="grid gap-3 sm:grid-cols-3">
            <label className="block text-sm font-medium text-white/80">اللعبة
              <input value={newGameLabel} onChange={e => setNewGameLabel(e.target.value)} className={`${input} mt-2`} placeholder="مثال: PUBG Mobile" />
            </label>
            <label className="block text-sm font-medium text-white/80">معرّف اللاعب
              <input value={newPlayerId} onChange={e => setNewPlayerId(e.target.value)} dir="ltr" className={`${input} mt-2 text-left`} placeholder="Player ID" />
            </label>
            <label className="block text-sm font-medium text-white/80">ملاحظة (اختياري)
              <input value={newNote} onChange={e => setNewNote(e.target.value)} className={`${input} mt-2`} placeholder="حسابي / أخي" />
            </label>
            <button type="submit" disabled={busy === 'add-id'} className={`${primaryBtn} sm:col-span-3`}>
              {busy === 'add-id' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
              حفظ المعرّف
            </button>
          </form>
        </section>

        <section className={card} aria-labelledby="settings-password">
          <h2 id="settings-password" className="mb-4 flex items-center gap-2 text-lg font-black text-white"><KeyRound className="h-5 w-5 text-sky-300" /> كلمة المرور</h2>
          <form onSubmit={savePassword} className="grid gap-4">
            <label className="block text-sm font-medium text-white/80">{hasEmailPassword ? 'كلمة المرور الجديدة' : 'كلمة مرور المتجر'}
              <input type="password" value={password} onChange={e => setPassword(e.target.value)} autoComplete="new-password" minLength={8} className={`${input} mt-2`} placeholder="8 أحرف على الأقل" />
            </label>
            <label className="block text-sm font-medium text-white/80">تأكيد كلمة المرور
              <input type="password" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} autoComplete="new-password" minLength={8} className={`${input} mt-2`} />
            </label>
            <button type="submit" disabled={savingPassword} className={primaryBtn}>
              {savingPassword ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              {savingPassword ? 'جارٍ الحفظ...' : hasEmailPassword ? 'تغيير كلمة المرور' : 'تعيين كلمة مرور للمتجر'}
            </button>
          </form>
        </section>

        <section className={card} aria-labelledby="settings-sessions">
          <h2 id="settings-sessions" className="mb-2 flex items-center gap-2 text-lg font-black text-white"><Smartphone className="h-5 w-5 text-sky-300" /> الجلسات</h2>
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
                <Link href="/support?topic=delete-account" className="flex items-center gap-2 rounded-xl bg-red-500/90 px-4 py-2.5 text-sm font-black text-white transition hover:bg-red-500">
                  <Trash2 className="h-4 w-4" /> نعم، أرسل طلب الحذف للدعم
                </Link>
                <button type="button" onClick={() => setConfirmDelete(false)} className="rounded-xl border border-white/15 px-4 py-2.5 text-sm font-bold text-white hover:bg-white/5">إلغاء</button>
              </div>
            </div>
          )}
        </section>

        <Link href="/account" className="text-center text-sm text-muted-foreground hover:text-white">العودة لحسابي</Link>
      </div>
    </div>
  );
}
