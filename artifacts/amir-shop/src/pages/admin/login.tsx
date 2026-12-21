import { useState } from 'react';
import { useAdminAuth } from '@/hooks/use-admin-auth';
import { motion } from 'framer-motion';
import { Lock, ShieldAlert, Loader2 } from 'lucide-react';
import { Link, useLocation } from 'wouter';
import { toast } from 'sonner';

export default function AdminLogin() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const { login } = useAdminAuth();
  const [, setLocation] = useLocation();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    // Client-side throttle on top of Supabase Auth rate limits:
    // 5 failures lock this browser's admin form for 5 minutes.
    const lockUntil = Number(localStorage.getItem('admin-login-lock') || 0);
    if (Date.now() < lockUntil) {
      toast.error('محاولات كثيرة. انتظر قليلاً ثم حاول مجدداً.');
      return;
    }
    setBusy(true);
    try {
      if (await login(email, password)) {
        localStorage.removeItem('admin-login-fails');
        localStorage.removeItem('admin-login-lock');
        setLocation('/admin/dashboard');
      } else {
        const fails = Number(localStorage.getItem('admin-login-fails') || 0) + 1;
        localStorage.setItem('admin-login-fails', String(fails));
        if (fails >= 5) {
          localStorage.setItem('admin-login-lock', String(Date.now() + 5 * 60 * 1000));
          localStorage.removeItem('admin-login-fails');
        }
        toast.error('فشل تسجيل الدخول. تحقق من البيانات وصلاحية المشرف.');
        setPassword('');
      }
    } catch {
      toast.error('تعذر تسجيل الدخول. حاول مجدداً.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div dir="rtl" className="flex-1 w-full flex items-center justify-center p-4">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md bg-[#11100c] border border-[#c6a15b]/20 rounded-2xl p-8 shadow-[0_28px_80px_rgba(0,0,0,.55)] relative overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-[#8f6a2d] via-[#e5c77d] to-[#8f6a2d]" />
        <div className="flex flex-col items-center mb-8 text-center">
          <div className="w-16 h-16 rounded-full bg-[#c6a15b]/10 text-[#e0c27b] flex items-center justify-center mb-4">
            <ShieldAlert className="w-8 h-8" />
          </div>
          <h1 className="text-2xl font-black text-[#f4ead6] tracking-wide">دخول إدارة أمير شوب</h1>
          <p className="text-sm text-[#9b8e75] mt-2">هذه الصفحة مخصصة لحساب المشرف المعتمد فقط.</p>
        </div>
        <form onSubmit={handleSubmit} className="flex flex-col gap-5">
          <label className="text-sm font-medium text-[#d4c6a9]">البريد الإلكتروني
            <input type="email" required autoComplete="username" value={email} onChange={e => setEmail(e.target.value)}
              placeholder="admin@example.com" className="mt-2 w-full bg-[#090908] border border-[#c6a15b]/20 rounded-xl px-4 py-3 text-[#f4ead6] focus:outline-none focus:ring-2 focus:ring-primary" />
          </label>
          <label className="text-sm font-medium text-white/80">كلمة المرور
            <span className="relative block mt-2">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
              <input type="password" required autoComplete="current-password" value={password} onChange={e => setPassword(e.target.value)}
                placeholder="كلمة مرور المشرف" className="w-full bg-background border border-white/10 rounded-xl pl-10 pr-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-primary" />
            </span>
          </label>
          <button type="submit" disabled={busy} className="w-full py-3 rounded-xl bg-gradient-to-r from-[#e4c77f] to-[#b78b43] text-[#17130b] font-black transition-all hover:brightness-110 disabled:opacity-60 flex items-center justify-center gap-2">
            {busy && <Loader2 className="w-4 h-4 animate-spin" />}دخول الإدارة
          </button>
        </form>
        <p className="mt-4 text-center text-xs leading-6 text-[#9b8e75]">جلسة الإدارة تُغلق تلقائياً بعد 30 دقيقة دون نشاط. فعّل التحقق بخطوتين لحساب المشرف من إعدادات Supabase/Google لحماية أقوى.</p>
        <Link href="/account" className="block text-center mt-3 text-xs text-muted-foreground hover:text-[#f4ead6]">استعادة كلمة المرور أو العودة للحساب</Link>
      </motion.div>
    </div>
  );
}
