import { useState } from 'react';
import { Link, useLocation } from 'wouter';
import { supabase } from '@/lib/supabase';
import { Loader2, UserRound, LogIn, UserPlus } from 'lucide-react';
import { toast } from 'sonner';

export default function AccountPage() {
  const [mode, setMode] = useState<'login'|'signup'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [, setLocation] = useLocation();

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 6) { toast.error('كلمة المرور يجب أن تكون 6 أحرف على الأقل'); return; }
    setBusy(true);
    try {
      if (mode === 'login') {
        const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (error) throw error;
        toast.success('تم تسجيل الدخول');
        setLocation('/orders');
      } else {
        const { data, error } = await supabase.auth.signUp({ email: email.trim(), password });
        if (error) throw error;
        if (!data.session) toast.success('تم إنشاء الحساب. تحقق من بريدك لتفعيل الحساب ثم سجل الدخول.');
        else { toast.success('تم إنشاء الحساب'); setLocation('/orders'); }
      }
    } catch (error: any) {
      toast.error(error.message || 'تعذر تسجيل الدخول');
    } finally { setBusy(false); }
  };

  return <div className="flex-1 w-full max-w-md mx-auto px-4 py-12">
    <div className="bg-card border border-white/10 rounded-2xl p-7 shadow-2xl">
      <div className="flex flex-col items-center text-center mb-7">
        <div className="p-4 rounded-2xl bg-primary/10 text-primary mb-4"><UserRound className="w-8 h-8"/></div>
        <h1 className="text-2xl font-bold text-white">حسابك في أمير شوب</h1>
        <p className="text-sm text-muted-foreground mt-2">أنشئ حسابًا لمتابعة طلباتك وحماية بياناتها</p>
      </div>
      <div className="grid grid-cols-2 p-1 bg-background rounded-xl mb-5">
        <button onClick={()=>setMode('login')} className={`rounded-lg py-2 text-sm font-semibold ${mode==='login'?'bg-primary text-white':'text-muted-foreground'}`}>تسجيل الدخول</button>
        <button onClick={()=>setMode('signup')} className={`rounded-lg py-2 text-sm font-semibold ${mode==='signup'?'bg-primary text-white':'text-muted-foreground'}`}>حساب جديد</button>
      </div>
      <form onSubmit={submit} className="space-y-4">
        <label className="block text-sm text-white/80">البريد الإلكتروني
          <input required type="email" autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)} className="mt-2 w-full rounded-xl border border-white/10 bg-background px-4 py-3 text-white"/>
        </label>
        <label className="block text-sm text-white/80">كلمة المرور
          <input required type="password" minLength={6} autoComplete={mode==='login'?'current-password':'new-password'} value={password} onChange={e=>setPassword(e.target.value)} className="mt-2 w-full rounded-xl border border-white/10 bg-background px-4 py-3 text-white"/>
        </label>
        <button disabled={busy} className="w-full rounded-xl bg-primary py-3 font-bold text-white disabled:opacity-60 flex items-center justify-center gap-2">
          {busy?<Loader2 className="w-4 h-4 animate-spin"/>:mode==='login'?<LogIn className="w-4 h-4"/>:<UserPlus className="w-4 h-4"/>}
          {mode==='login'?'دخول':'إنشاء حساب'}
        </button>
      </form>
      <Link href="/admin/bootstrap" className="block text-center mt-4 text-sm text-primary hover:underline">إعداد المشرف الأول (مرة واحدة)</Link>
      <Link href="/" className="block text-center mt-5 text-sm text-muted-foreground hover:text-primary">العودة للمتجر</Link>
    </div>
  </div>;
}
