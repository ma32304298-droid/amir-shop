import { useEffect, useState } from 'react';
import { Link, useLocation } from 'wouter';
import { supabase } from '@/lib/supabase';
import { Loader2, ShieldCheck, KeyRound } from 'lucide-react';
import { toast } from 'sonner';

export default function AdminBootstrap(){
  const [token,setToken]=useState('');
  const [busy,setBusy]=useState(false);
  const [signedIn,setSignedIn]=useState(false);
  const [checking,setChecking]=useState(true);
  const [,setLocation]=useLocation();
  useEffect(()=>{supabase.auth.getUser().then(({data})=>{setSignedIn(!!data.user);setChecking(false);});},[]);
  const submit=async(e:React.FormEvent)=>{
    e.preventDefault();
    if(!signedIn){toast.error('سجّل الدخول أولًا');return;}
    setBusy(true);
    try{
      const {data,error}=await supabase.rpc('bootstrap_first_admin',{p_token:token.trim()});
      if(error)throw error;
      if(data){toast.success('تم تفعيل حساب المشرف الأول بنجاح');setLocation('/admin/dashboard');}
      else toast.error('لم يتم تفعيل الصلاحية');
    }catch(err:any){toast.error(err.message||'تعذر إعداد المشرف');}
    finally{setBusy(false);}
  };
  return <div className="flex-1 w-full max-w-lg mx-auto px-4 py-12"><div className="rounded-2xl bg-card border border-white/10 p-7 shadow-xl">
    <div className="text-center mb-6"><div className="inline-flex p-4 rounded-2xl bg-primary/10 text-primary mb-3"><ShieldCheck className="w-8 h-8"/></div><h1 className="text-2xl font-bold text-white">تفعيل المشرف الأول</h1><p className="text-muted-foreground mt-2 text-sm">هذه خطوة لمرة واحدة. لا يمكن استخدامها بعد تفعيل أي مشرف.</p></div>
    {checking?<div className="py-6 flex justify-center"><Loader2 className="animate-spin"/></div>:!signedIn?<div className="space-y-4 text-center"><p className="text-amber-200 text-sm">يجب إنشاء حساب وتسجيل الدخول أولًا.</p><Link href="/account" className="inline-block bg-primary rounded-xl px-5 py-3 text-white font-bold">إنشاء حساب / تسجيل الدخول</Link></div>:<form onSubmit={submit} className="space-y-4"><label className="block text-sm text-white/80">رمز التفعيل الأولي<input required type="password" autoComplete="off" value={token} onChange={e=>setToken(e.target.value)} className="mt-2 w-full rounded-xl border border-white/10 bg-background px-4 py-3 text-white"/></label><button disabled={busy||token.trim().length<40} className="w-full rounded-xl bg-primary py-3 font-bold text-white disabled:opacity-50 flex items-center justify-center gap-2">{busy?<Loader2 className="animate-spin w-4 h-4"/>:<KeyRound className="w-4 h-4"/>}تفعيل المشرف</button><p className="text-xs text-muted-foreground">الرمز صالح مرة واحدة فقط، وسيتم تعطيله فور نجاح العملية.</p></form>}
    <Link href="/account" className="block text-center mt-5 text-sm text-muted-foreground hover:text-primary">العودة للحساب</Link>
  </div></div>;
}
