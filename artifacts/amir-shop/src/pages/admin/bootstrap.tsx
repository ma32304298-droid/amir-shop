import { useEffect, useState } from 'react';
import { Link, useLocation } from 'wouter';
import { supabase } from '@/lib/supabase';
import { Loader2, ShieldCheck, MailCheck, AlertTriangle } from 'lucide-react';
import { toast } from 'sonner';

const OWNER_EMAIL = 'ma31542704@gmail.com';

export default function AdminBootstrap() {
  const [checking, setChecking] = useState(true);
  const [busy, setBusy] = useState(false);
  const [email, setEmail] = useState<string | null>(null);
  const [verified, setVerified] = useState(false);
  const [, setLocation] = useLocation();

  useEffect(() => {
    let alive = true;
    supabase.auth.getUser().then(({ data, error }) => {
      if (!alive) return;
      const user = data.user;
      setEmail(user?.email?.toLowerCase() || null);
      setVerified(Boolean(user?.email_confirmed_at));
      setChecking(false);
      if (error) toast.error('تعذر التحقق من جلسة الدخول.');
    });
    return () => { alive = false; };
  }, []);

  const activate = async () => {
    if (!email || email !== OWNER_EMAIL || !verified) {
      toast.error('يلزم تسجيل الدخول بالبريد المالك بعد تأكيده.');
      return;
    }
    setBusy(true);
    try {
      const { data, error } = await supabase.rpc('bootstrap_first_admin');
      if (error) throw error;
      if (data !== true) throw new Error('لم يتم تفعيل صلاحية المالك.');
      toast.success('تم تفعيل حساب المالك والمشرف الأول.');
      setLocation('/admin/dashboard');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'تعذر تفعيل حساب المالك.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div dir="rtl" className="flex-1 w-full max-w-lg mx-auto px-4 py-12">
      <div className="rounded-2xl border border-white/10 bg-card p-7 shadow-xl">
        <div className="mb-6 text-center">
          <div className="mb-3 inline-flex rounded-2xl bg-primary/10 p-4 text-primary"><ShieldCheck className="h-8 w-8" /></div>
          <h1 className="text-2xl font-bold text-white">تفعيل حساب المالك</h1>
          <p className="mt-2 text-sm text-muted-foreground">إجراء لمرة واحدة، ومتاح فقط للبريد المالك بعد تأكيد ملكيته.</p>
        </div>

        {checking ? (
          <div className="flex justify-center py-6"><Loader2 className="animate-spin" /></div>
        ) : !email ? (
          <div className="space-y-4 text-center">
            <p className="text-sm text-amber-200">سجّل الدخول أولًا بالبريد المالك.</p>
            <Link href="/account" className="inline-block rounded-xl bg-primary px-5 py-3 font-bold text-white">إنشاء حساب / تسجيل الدخول</Link>
          </div>
        ) : email !== OWNER_EMAIL ? (
          <div className="rounded-xl border border-red-400/20 bg-red-400/5 p-4 text-center">
            <AlertTriangle className="mx-auto mb-2 h-6 w-6 text-red-300" />
            <p className="text-sm text-red-200">هذا البريد غير مخوّل بتهيئة المالك.</p>
            <p dir="ltr" className="mt-2 break-all text-xs text-slate-400">{email}</p>
          </div>
        ) : !verified ? (
          <div className="rounded-xl border border-amber-400/20 bg-amber-400/5 p-4 text-center">
            <MailCheck className="mx-auto mb-2 h-6 w-6 text-amber-300" />
            <p className="text-sm text-amber-100">الحساب مسجل، لكن البريد لم يتم تأكيده بعد.</p>
            <p className="mt-2 text-xs text-slate-400">افتح رسالة التأكيد المرسلة إلى بريد المالك، ثم ارجع وسجّل الدخول من جديد.</p>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="rounded-xl border border-emerald-400/20 bg-emerald-400/5 p-4 text-center">
              <MailCheck className="mx-auto mb-2 h-6 w-6 text-emerald-300" />
              <p className="text-sm text-emerald-100">تم التحقق من بريد المالك</p>
              <p dir="ltr" className="mt-2 break-all text-sm text-white">{email}</p>
            </div>
            <button onClick={activate} disabled={busy} className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary py-3 font-bold text-white disabled:opacity-50">
              {busy && <Loader2 className="h-4 w-4 animate-spin" />}
              تفعيل صلاحية المالك والمشرف
            </button>
            <p className="text-center text-xs text-muted-foreground">بعد التفعيل تُغلق هذه العملية نهائيًا ولا يمكن إنشاء مشرف أول آخر.</p>
          </div>
        )}
        <Link href="/account" className="mt-5 block text-center text-sm text-muted-foreground hover:text-primary">العودة للحساب</Link>
      </div>
    </div>
  );
}
