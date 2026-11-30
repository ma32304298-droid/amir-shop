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
    setBusy(true);
    try {
      if (await login(email, password)) setLocation('/admin/dashboard');
      else {
        toast.error('Login failed. Check your credentials and admin permissions.');
        setPassword('');
      }
    } catch {
      toast.error('Unable to sign in. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div dir="rtl" className="flex-1 w-full flex items-center justify-center p-4">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md bg-card border border-white/10 rounded-2xl p-8 shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-red-500 to-purple-500" />
        <div className="flex flex-col items-center mb-8 text-center">
          <div className="w-16 h-16 rounded-full bg-red-500/10 text-red-500 flex items-center justify-center mb-4">
            <ShieldAlert className="w-8 h-8" />
          </div>
          <h1 className="text-2xl font-black text-white tracking-wide">دخول إدارة أمير شوب</h1>
          <p className="text-sm text-muted-foreground mt-2">هذه الصفحة مخصصة لحساب المشرف المعتمد فقط.</p>
        </div>
        <form onSubmit={handleSubmit} className="flex flex-col gap-5">
          <label className="text-sm font-medium text-white/80">البريد الإلكتروني
            <input type="email" required autoComplete="username" value={email} onChange={e => setEmail(e.target.value)}
              placeholder="admin@example.com" className="mt-2 w-full bg-background border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-primary" />
          </label>
          <label className="text-sm font-medium text-white/80">كلمة المرور
            <span className="relative block mt-2">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
              <input type="password" required autoComplete="current-password" value={password} onChange={e => setPassword(e.target.value)}
                placeholder="Your password" className="w-full bg-background border border-white/10 rounded-xl pl-10 pr-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-primary" />
            </span>
          </label>
          <button type="submit" disabled={busy} className="w-full py-3 rounded-xl bg-primary text-white font-bold transition-all hover:bg-primary/90 glow-primary disabled:opacity-60 flex items-center justify-center gap-2">
            {busy && <Loader2 className="w-4 h-4 animate-spin" />}Sign in
          </button>
        </form>
        <Link href="/admin/bootstrap" className="block text-center mt-4 text-sm text-primary hover:underline">إعداد المشرف الأول (للمالك فقط)</Link>
        <Link href="/account" className="block text-center mt-3 text-xs text-muted-foreground hover:text-white">استعادة كلمة المرور أو العودة للحساب</Link>
      </motion.div>
    </div>
  );
}
