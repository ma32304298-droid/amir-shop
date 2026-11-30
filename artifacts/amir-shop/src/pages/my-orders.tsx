import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { supabase } from '@/lib/supabase';
import { Search, Loader2, PackageX, UserRound } from 'lucide-react';
import { format } from 'date-fns';
import { Link } from 'wouter';

type Order = {
  id:number; customer_identifier:string; currency:string; total_amount:number;
  status:string; created_at:string; whatsapp:string|null;
  games:{name:string}|null; packages:{name:string;amount:string}|null;
};

export default function MyOrders() {
  const { t } = useTranslation();
  const [orders,setOrders]=useState<Order[]>([]);
  const [loading,setLoading]=useState(true);
  const [signedIn,setSignedIn]=useState(false);
  const [refreshing,setRefreshing]=useState(false);

  const loadOrders=async()=>{
    setRefreshing(true);
    const {data:{user}}=await supabase.auth.getUser();
    setSignedIn(!!user);
    if(!user){setOrders([]);setLoading(false);setRefreshing(false);return;}
    const {data,error}=await supabase.from('orders').select('id,customer_identifier,currency,total_amount,status,created_at,whatsapp,games(name),packages(name,amount)').eq('user_id',user.id).order('created_at',{ascending:false});
    if(error){console.error(error);setOrders([]);}else if(data)setOrders(data as unknown as Order[]);
    setLoading(false);setRefreshing(false);
  };
  useEffect(()=>{loadOrders();},[]);

  const statusColor=(s:string)=>s==='completed'?'bg-green-500/10 text-green-400 border-green-500/20':s==='processing'?'bg-blue-500/10 text-blue-400 border-blue-500/20':s==='cancelled'||s==='rejected'?'bg-red-500/10 text-red-400 border-red-500/20':'bg-amber-500/10 text-amber-400 border-amber-500/20';

  return <div className="flex-1 w-full max-w-5xl mx-auto px-4 py-12">
    <div className="text-center mb-10"><h1 className="text-3xl font-bold text-white mb-3">{t('myOrders.lookupTitle')}</h1><p className="text-muted-foreground">تتبع طلباتك من حسابك بشكل آمن.</p></div>
    {!signedIn&&!loading&&<div className="max-w-md mx-auto rounded-2xl bg-card border border-white/10 p-8 text-center"><UserRound className="w-10 h-10 mx-auto mb-3 text-primary"/><p className="text-white mb-5">سجّل الدخول حتى نعرض طلباتك الخاصة فقط.</p><Link href="/account" className="inline-block bg-primary px-6 py-3 rounded-xl font-bold text-white">دخول أو إنشاء حساب</Link></div>}
    {signedIn&&<div className="flex justify-end mb-4"><button onClick={loadOrders} disabled={refreshing} className="flex items-center gap-2 px-4 py-2 rounded-lg border border-white/10 bg-card text-white">{refreshing?<Loader2 className="w-4 h-4 animate-spin"/>:<Search className="w-4 h-4"/>} تحديث الطلبات</button></div>}
    {loading&&<div className="py-14 flex justify-center"><Loader2 className="w-8 h-8 animate-spin text-primary"/></div>}
    {signedIn&&!loading&&orders.length===0&&<div className="text-center py-16 flex flex-col items-center"><PackageX className="w-12 h-12 text-muted-foreground mb-4"/><h3 className="text-xl font-bold text-white mb-2">{t('myOrders.noOrders')}</h3><p className="text-muted-foreground">لم يظهر أي طلب على هذا الحساب بعد.</p></div>}
    {orders.length>0&&<div className="bg-card border border-white/10 rounded-2xl overflow-hidden shadow-xl"><div className="overflow-x-auto"><table className="w-full text-sm text-left"><thead className="bg-white/5 text-muted-foreground"><tr><th className="px-5 py-4">رقم الطلب</th><th className="px-5 py-4">اللعبة</th><th className="px-5 py-4">الباقة</th><th className="px-5 py-4">معرّف اللاعب</th><th className="px-5 py-4">المبلغ</th><th className="px-5 py-4">التاريخ</th><th className="px-5 py-4">الحالة</th></tr></thead><tbody className="divide-y divide-white/5">{orders.map(o=><tr key={o.id}><td className="px-5 py-4 font-mono">#{o.id}</td><td className="px-5 py-4">{o.games?.name}</td><td className="px-5 py-4">{o.packages?.amount} {o.packages?.name}</td><td className="px-5 py-4 font-mono">{o.customer_identifier}</td><td className="px-5 py-4">{o.total_amount.toLocaleString('fr-FR')} {o.currency}</td><td className="px-5 py-4 text-muted-foreground">{format(new Date(o.created_at),'dd/MM/yyyy HH:mm')}</td><td className="px-5 py-4"><span className={`px-2 py-1 rounded border text-xs ${statusColor(o.status)}`}>{t(`myOrders.status.${o.status}`,o.status)}</span></td></tr>)}</tbody></table></div></div>}
  </div>;
}
