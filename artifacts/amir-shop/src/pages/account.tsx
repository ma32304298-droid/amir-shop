import { useEffect, useState } from 'react';
import { Link, useLocation } from 'wouter';
import { supabase } from '@/lib/supabase';
import { Loader2, UserRound, LogIn, UserPlus, Mail, LockKeyhole, LogOut, ShoppingBag, KeyRound } from 'lucide-react';
import { toast } from 'sonner';
import { storeConfig } from '@/lib/store-config';

type SocialProvider = 'google' | 'apple' | 'facebook';

const SOCIAL_PROVIDERS: { key: SocialProvider; label: string; mark: string; className: string }[] = [
  { key: 'google', label: 'المتابعة عبر Google', mark: 'G', className: 'border-white/15 bg-white text-[#1f1f1f] hover:bg-white/90' },
  { key: 'apple', label: 'المتابعة عبر Apple', mark: '', className: 'border-white/15 bg-black text-white hover:bg-white/10' },
  { key: 'facebook', label: 'المتابعة عبر Facebook', mark: 'f', className: 'border-[#1877f2]/40 bg-[#1877f2] text-white hover:bg-[#1877f2]/90' },
];

type Mode = 'login' | 'signup' | 'reset';

function arabicAuthError(message: string): string {
  const m = message.toLowerCase();
  if (m.includes('invalid login credentials')) return 'البريد أو كلمة المرور غير صحيحة.';
  if (m.includes('already registered') || m.includes('already exists')) return 'هذا البريد مسجل من قبل. سجّل الدخول بدلاً من إنشاء حساب.';
  if (m.includes('email not confirmed')) return 'فعّل حسابك من رسالة البريد أولاً ثم سجّل الدخول.';
  if (m.includes('password')) return 'كلمة المرور ضعيفة. اختر 8 أحرف على الأقل.';
  if (m.includes('rate limit') || m.includes('too many')) return 'محاولات كثيرة. انتظر قليلاً ثم حاول مرة أخرى.';
  return 'تعذر إكمال العملية. تحقق من البيانات وحاول مرة أخرى.';
}

export default function AccountPage() {
  const [mode, setMode] = useState<Mode>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [signedInEmail, setSignedInEmail] = useState<string | null>(null);
  const [recoveryMode, setRecoveryMode] = useState(() => new URLSearchParams(window.location.search).get('recovery') === '1');
  const [, setLocation] = useLocation();

  useEffect(() => {
    let alive = true;
    const params = new URLSearchParams(window.location.search);
    if (params.get('error') || params.get('error_description')) {
      toast.error('تعذر تسجيل الدخول الاجتماعي. حاول مرة أخرى أو استخدم البريد وكلمة المرور.');
      window.history.replaceState({}, document.title, '/account');
    }
    supabase.auth.getSession().then(async ({ data }) => {
      if (!alive) return;
      setSignedInEmail(data.session?.user.email || null);
      // OAuth return: ensure a profile row exists, then go to orders.
      if (params.get('oauth') === '1' && data.session?.user) {
        const user = data.session.user;
        const displayName = (user.user_metadata?.full_name || user.user_metadata?.name || '') as string;
        await supabase.from('profiles').upsert(
          { user_id: user.id, ...(displayName ? { display_name: displayName } : {}) },
          { onConflict: 'user_id', ignoreDuplicates: true },
        );
        if (!alive) return;
        window.history.replaceState({}, document.title, '/account');
        toast.success('تم تسجيل الدخول بنجاح. مرحبًا بك في أمير شوب.');
        setLocation('/orders');
      }
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      setSignedInEmail(session?.user.email || null);
      if (event === 'PASSWORD_RECOVERY') setRecoveryMode(true);
    });
    return () => {
      alive = false;
      subscription.unsubscribe();
    };
  }, []);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const cleanEmail = email.trim().toLowerCase();
    if (!recoveryMode && mode !== 'reset' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      toast.error('أدخل بريدًا إلكترونيًا صحيحًا.');
      return;
    }
    if (mode === 'reset' && !recoveryMode) {
      setBusy(true);
      try {
        const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
          redirectTo: `${window.location.origin}/account?recovery=1`,
        });
        if (error) throw error;
        toast.success('إذا كان البريد مسجلًا، ستصلك رسالة لإعادة تعيين كلمة المرور.');
        setMode('login');
      } catch (error) {
        toast.error(error instanceof Error ? arabicAuthError(error.message) : 'تعذر إرسال رسالة الاستعادة.');
      } finally {
        setBusy(false);
      }
      return;
    }

    if (mode === 'signup' && !recoveryMode && name.trim().length < 2) {
      toast.error('أدخل اسمك الكامل.');
      return;
    }
    if (password.length < 8) {
      toast.error('كلمة المرور يجب أن تكون 8 أحرف على الأقل.');
      return;
    }
    if ((mode === 'signup' || recoveryMode) && password !== confirmPassword) {
      toast.error('كلمتا المرور غير متطابقتين.');
      return;
    }

    setBusy(true);
    try {
      if (recoveryMode) {
        const { error } = await supabase.auth.updateUser({ password });
        if (error) throw error;
        setRecoveryMode(false);
        setPassword('');
        setConfirmPassword('');
        window.history.replaceState({}, document.title, '/account');
        toast.success('تم تحديث كلمة المرور بنجاح.');
        setLocation('/orders');
      } else if (mode === 'login') {
        const { error } = await supabase.auth.signInWithPassword({ email: cleanEmail, password });
        if (error) throw error;
        toast.success('تم تسجيل الدخول بنجاح.');
        setLocation('/orders');
      } else {
        const { data, error } = await supabase.auth.signUp({
          email: cleanEmail,
          password,
          options: { emailRedirectTo: `${window.location.origin}/account`, data: { full_name: name.trim() } },
        });
        if (error) throw error;
        if (!data.session) {
          toast.success('تم إنشاء الحساب. افتح رسالة التفعيل في بريدك ثم ارجع لتسجيل الدخول.');
          setMode('login');
          setPassword('');
          setConfirmPassword('');
        } else {
          toast.success('تم إنشاء الحساب وتسجيل الدخول.');
          setLocation('/orders');
        }
      }
    } catch (error) {
      toast.error(error instanceof Error ? arabicAuthError(error.message) : 'تعذر إكمال العملية. حاول مرة أخرى.');
    } finally {
      setBusy(false);
    }
  };

  const socialSignIn = async (provider: SocialProvider) => {
    if (!storeConfig.features.socialAuth.enabled) {
      toast.info('تسجيل الدخول الاجتماعي ستتوفر قريبًا. استخدم البريد وكلمة المرور الآن.');
      return;
    }
    setBusy(true);
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider,
        options: { redirectTo: `${window.location.origin}/account?oauth=1` },
      });
      if (error) throw error;
    } catch {
      toast.error('تعذر بدء تسجيل الدخول الاجتماعي. حاول مرة أخرى.');
      setBusy(false);
    }
  };

  const signOut = async () => {
    setBusy(true);
    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
      setSignedInEmail(null);
      toast.success('تم تسجيل الخروج.');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'تعذر تسجيل الخروج.');
    } finally {
      setBusy(false);
    }
  };

  if (signedInEmail && !recoveryMode && mode !== 'reset') {
    return (
      <div dir="rtl" className="flex-1 w-full max-w-md mx-auto px-4 py-12">
        <div className="rounded-3xl border border-white/10 bg-card p-7 shadow-2xl">
          <div className="mb-6 flex flex-col items-center text-center">
            <div className="mb-4 rounded-2xl bg-emerald-400/10 p-4 text-emerald-300"><UserRound className="h-8 w-8" /></div>
            <h1 className="text-2xl font-black text-white">حسابك في أمير شوب</h1>
            <p className="mt-2 text-sm text-muted-foreground">أنت مسجل الدخول بهذا البريد</p>
            <p dir="ltr" className="mt-3 break-all rounded-xl border border-white/10 bg-black/20 px-4 py-2 text-sm text-white">{signedInEmail}</p>
          </div>
          <div className="grid gap-3">
            <Link href="/orders" className="flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 font-bold text-white"><ShoppingBag className="h-4 w-4" /> عرض طلباتي</Link>
            <button onClick={() => { setMode('reset'); setEmail(signedInEmail); }} className="flex items-center justify-center gap-2 rounded-xl border border-white/10 px-4 py-3 text-sm font-semibold text-white hover:bg-white/5"><KeyRound className="h-4 w-4" /> إعادة تعيين كلمة المرور</button>
            <button onClick={signOut} disabled={busy} className="flex items-center justify-center gap-2 rounded-xl border border-red-400/20 px-4 py-3 text-sm font-semibold text-red-300 disabled:opacity-50"><LogOut className="h-4 w-4" /> {busy ? 'جارٍ تسجيل الخروج...' : 'تسجيل الخروج'}</button>
          </div>
        </div>
      </div>
    );
  }

  const title = recoveryMode ? 'تعيين كلمة مرور جديدة' : mode === 'reset' ? 'استعادة كلمة المرور' : mode === 'login' ? 'تسجيل الدخول' : 'إنشاء حساب جديد';
  const description = recoveryMode ? 'اختر كلمة مرور جديدة لحسابك.' : mode === 'reset' ? 'سنرسل رابط استعادة إلى بريدك الإلكتروني.' : mode === 'login' ? 'مرحبًا بعودتك. أدخل بريدك وكلمة المرور لمتابعة طلباتك.' : 'أنشئ حسابًا جديدًا لمتابعة طلباتك وحماية بياناتها.';

  return (
    <div dir="rtl" className="flex-1 w-full max-w-md mx-auto px-4 py-12">
      <div className="rounded-3xl border border-white/10 bg-card p-7 shadow-2xl">
        <div className="mb-7 flex flex-col items-center text-center">
          <div className="mb-4 rounded-2xl border border-[#c6a15b]/20 bg-[#c6a15b]/10 p-4 text-[#d7b86f]"><UserRound className="h-8 w-8" /></div>
          <p className="mb-2 text-[10px] font-bold tracking-[.25em] text-[#d7b86f]">AMIR SHOP • ACCOUNT</p>
          <h1 className="text-2xl font-black text-white">{title}</h1>
          <p className="mt-2 text-sm text-muted-foreground">{description}</p>
        </div>

        {!recoveryMode && mode !== 'reset' && (
          <div role="tablist" aria-label="تسجيل الدخول أو إنشاء حساب" className="mb-6 grid grid-cols-2 gap-1 rounded-2xl border border-white/10 bg-background p-1.5">
            <button type="button" role="tab" aria-selected={mode === 'login'} onClick={() => setMode('login')} className={`flex items-center justify-center gap-2 rounded-xl py-3 text-sm font-black transition ${mode === 'login' ? 'bg-gradient-to-l from-[#c6a15b] to-[#b78b43] text-[#17130b] shadow-lg' : 'text-muted-foreground hover:bg-white/5 hover:text-[#f4ead6]'}`}><LogIn className="h-4 w-4" /> تسجيل الدخول</button>
            <button type="button" role="tab" aria-selected={mode === 'signup'} onClick={() => setMode('signup')} className={`flex items-center justify-center gap-2 rounded-xl py-3 text-sm font-black transition ${mode === 'signup' ? 'bg-gradient-to-l from-[#c6a15b] to-[#b78b43] text-[#17130b] shadow-lg' : 'text-muted-foreground hover:bg-white/5 hover:text-[#f4ead6]'}`}><UserPlus className="h-4 w-4" /> إنشاء حساب جديد</button>
          </div>
        )}

        <form onSubmit={submit} className="space-y-4">
          {!recoveryMode && mode === 'signup' && (
            <label className="block text-sm font-medium text-white/80">الاسم الكامل
              <span className="relative mt-2 block"><UserRound className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" /><input required type="text" autoComplete="name" value={name} onChange={event => setName(event.target.value)} className="w-full rounded-xl border border-white/10 bg-background py-3 pr-10 pl-4 text-white outline-none focus:border-[#c6a15b]/50" placeholder="اسمك الكامل" /></span>
            </label>
          )}
          {!recoveryMode && (
            <label className="block text-sm font-medium text-white/80">البريد الإلكتروني
              <span className="relative mt-2 block"><Mail className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" /><input required type="email" autoComplete="email" value={email} onChange={event => setEmail(event.target.value)} className="w-full rounded-xl border border-white/10 bg-background py-3 pr-10 pl-4 text-left text-white outline-none focus:border-[#c6a15b]/50" dir="ltr" placeholder="name@example.com" /></span>
            </label>
          )}
          {(mode !== 'reset' || recoveryMode) && (
            <label className="block text-sm font-medium text-white/80">{recoveryMode ? 'كلمة المرور الجديدة' : 'كلمة المرور'}
              <span className="relative mt-2 block"><LockKeyhole className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" /><input required type="password" minLength={8} autoComplete={recoveryMode || mode === 'signup' ? 'new-password' : 'current-password'} value={password} onChange={event => setPassword(event.target.value)} className="w-full rounded-xl border border-white/10 bg-background py-3 pr-10 pl-4 text-white outline-none focus:border-[#c6a15b]/50" placeholder="8 أحرف على الأقل" /></span>
            </label>
          )}
          {(mode === 'signup' || recoveryMode) && (
            <label className="block text-sm font-medium text-white/80">تأكيد كلمة المرور
              <span className="relative mt-2 block"><LockKeyhole className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" /><input required type="password" minLength={8} autoComplete="new-password" value={confirmPassword} onChange={event => setConfirmPassword(event.target.value)} className="w-full rounded-xl border border-white/10 bg-background py-3 pr-10 pl-4 text-white outline-none focus:border-[#c6a15b]/50" /></span>
            </label>
          )}
          <button type="submit" disabled={busy} className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-l from-[#c6a15b] to-[#b78b43] py-3.5 font-black text-[#17130b] shadow-lg shadow-violet-950/30 transition hover:brightness-110 disabled:opacity-60">
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : recoveryMode || mode === 'reset' ? <KeyRound className="h-4 w-4" /> : mode === 'login' ? <LogIn className="h-4 w-4" /> : <UserPlus className="h-4 w-4" />}
            {busy ? 'يرجى الانتظار...' : recoveryMode ? 'حفظ كلمة المرور الجديدة' : mode === 'reset' ? 'إرسال رابط الاستعادة' : mode === 'login' ? 'تسجيل الدخول' : 'إنشاء حسابي الجديد'}
          </button>
        </form>

        {!recoveryMode && mode !== 'reset' && (
          <div className="mt-6">
            <div className="mb-4 flex items-center gap-3 text-xs text-muted-foreground">
              <span className="h-px flex-1 bg-white/10" /> أو تابع عبر <span className="h-px flex-1 bg-white/10" />
            </div>
            <div className="grid gap-2.5">
              {SOCIAL_PROVIDERS.map(p => (
                <button key={p.key} type="button" disabled={busy} onClick={() => socialSignIn(p.key)}
                  className={`flex w-full items-center justify-center gap-2.5 rounded-xl border py-3 text-sm font-bold shadow-lg transition disabled:opacity-60 ${p.className} ${storeConfig.features.socialAuth.enabled ? '' : 'opacity-70 saturate-50'}`}>
                  <span aria-hidden className="flex h-5 w-5 items-center justify-center rounded-full bg-black/10 text-sm font-black">{p.mark}</span>
                  {p.label}
                  {!storeConfig.features.socialAuth.enabled && <span className="rounded-full border border-[#c6a15b]/40 bg-[#c6a15b]/10 px-2 py-0.5 text-[10px] font-black text-[#d7b86f]">ستتوفر قريبًا</span>}
                </button>
              ))}
            </div>
          </div>
        )}

        {!recoveryMode && mode === 'login' && <button type="button" onClick={() => setMode('reset')} className="mt-4 w-full text-center text-sm text-[#d7b86f] hover:text-[#e0c27b]">نسيت كلمة المرور؟</button>}
        {!recoveryMode && mode === 'reset' && <button type="button" onClick={() => setMode('login')} className="mt-4 w-full text-center text-sm text-[#d7b86f] hover:text-[#e0c27b]">العودة لتسجيل الدخول</button>}
        {!recoveryMode && mode === 'login' && <p className="mt-5 text-center text-sm text-muted-foreground">ليس لديك حساب؟ <button type="button" onClick={() => setMode('signup')} className="font-bold text-[#d7b86f] hover:text-[#e0c27b]">أنشئ حسابًا جديدًا</button></p>}
        {!recoveryMode && mode === 'signup' && <p className="mt-5 text-center text-sm text-muted-foreground">لديك حساب بالفعل؟ <button type="button" onClick={() => setMode('login')} className="font-bold text-[#d7b86f] hover:text-[#e0c27b]">سجّل الدخول</button></p>}
        <Link href="/" className="mt-5 block text-center text-sm text-muted-foreground hover:text-[#f4ead6]">العودة للمتجر</Link>
      </div>
    </div>
  );
}
