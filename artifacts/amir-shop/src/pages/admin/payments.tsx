import { useEffect, useState } from 'react';
import { AdminLayout } from '@/components/admin-layout';
import { useAdminAuth } from '@/hooks/use-admin-auth';
import { supabase } from '@/lib/supabase';
import { Plus, Save, Trash2, Loader2 } from 'lucide-react';
import { toast } from 'sonner';

type Method={id:number;name:string;code:string;active:boolean};
type Account={id:number;payment_method_id:number|null;account_name:string;account_number:string|null;qr_image:string|null;is_active:boolean|null};
export default function AdminPayments(){
  useAdminAuth();
  const [methods,setMethods]=useState<Method[]>([]);
  const [accounts,setAccounts]=useState<Account[]>([]);
  const [loading,setLoading]=useState(true);
  const [saving,setSaving]=useState(false);
  const [editing,setEditing]=useState<number|null>(null);
  const [form,setForm]=useState({payment_method_id:'',account_name:'',account_number:'',qr_image:'',is_active:true});
  const load=async()=>{setLoading(true);const [m,a]=await Promise.all([supabase.from('payment_methods').select('id,name,code,active').order('name'),supabase.from('payment_accounts').select('*').order('id')]);if(m.error||a.error)toast.error(m.error?.message||a.error?.message);else{setMethods(m.data||[]);setAccounts(a.data||[]);}setLoading(false);};
  useEffect(()=>{load();},[]);
  const reset=()=>{setEditing(null);setForm({payment_method_id:methods[0]?String(methods[0].id):'',account_name:'',account_number:'',qr_image:'',is_active:true});};
  const edit=(a:Account)=>{setEditing(a.id);setForm({payment_method_id:String(a.payment_method_id||''),account_name:a.account_name,account_number:a.account_number||'',qr_image:a.qr_image||'',is_active:a.is_active??false});};
  const submit=async(e:React.FormEvent)=>{e.preventDefault();if(!form.payment_method_id||!form.account_name.trim()){toast.error('اختر طريقة الدفع وأدخل اسم الحساب');return;}if(form.is_active&&!form.account_number.trim()&&!form.qr_image.trim()){toast.error('أدخل رقم الحساب أو رابط QR قبل تفعيل الحساب');return;}if(form.qr_image.trim()){try{const qr=new URL(form.qr_image.trim());if(qr.protocol!=='https:')throw new Error('يجب أن يبدأ رابط QR بـ https');}catch(error){toast.error(error instanceof Error?error.message:'رابط QR غير صالح');return;}}setSaving(true);const payload={payment_method_id:Number(form.payment_method_id),account_name:form.account_name.trim(),account_number:form.account_number.trim()||null,qr_image:form.qr_image.trim()||null,is_active:form.is_active};const result=editing?await supabase.from('payment_accounts').update(payload).eq('id',editing):await supabase.from('payment_accounts').insert(payload);if(result.error)toast.error(result.error.message);else{toast.success('تم حفظ حساب الدفع');reset();await load();}setSaving(false);};
  const remove=async(id:number)=>{if(!confirm('حذف حساب الدفع؟'))return;const {error}=await supabase.from('payment_accounts').delete().eq('id',id);if(error)toast.error(error.message);else{toast.success('تم حذف الحساب');await load();}};
  return <AdminLayout><div className="space-y-6"><div><h1 className="text-3xl font-bold text-white">إعدادات الدفع</h1><p className="text-muted-foreground mt-2">أضف الحسابات الرسمية التي تظهر للعملاء عند الدفع.</p></div>
    <form onSubmit={submit} className="rounded-2xl bg-card border border-white/10 p-6 space-y-4">
      <h2 className="font-bold text-white">{editing?'تعديل الحساب':'إضافة حساب دفع'}</h2>
      <div className="grid sm:grid-cols-2 gap-4"><label className="text-sm text-white/80">طريقة الدفع<select required value={form.payment_method_id} onChange={e=>setForm({...form,payment_method_id:e.target.value})} className="mt-2 w-full rounded-lg bg-background border border-white/10 px-3 py-2 text-white">{methods.filter(m=>m.active).map(m=><option key={m.id} value={m.id}>{m.name}</option>)}</select></label><label className="text-sm text-white/80">اسم صاحب الحساب<input required value={form.account_name} onChange={e=>setForm({...form,account_name:e.target.value})} className="mt-2 w-full rounded-lg bg-background border border-white/10 px-3 py-2 text-white"/></label><label className="text-sm text-white/80">رقم الحساب / المعرف<input value={form.account_number} onChange={e=>setForm({...form,account_number:e.target.value})} className="mt-2 w-full rounded-lg bg-background border border-white/10 px-3 py-2 text-white"/></label><label className="text-sm text-white/80">رابط QR (اختياري)<input type="url" value={form.qr_image} onChange={e=>setForm({...form,qr_image:e.target.value})} className="mt-2 w-full rounded-lg bg-background border border-white/10 px-3 py-2 text-white"/></label></div>
      <label className="flex items-center gap-2 text-white text-sm"><input type="checkbox" checked={form.is_active} onChange={e=>setForm({...form,is_active:e.target.checked})}/> فعال للزبائن</label>
      <div className="flex gap-2"><button disabled={saving} className="bg-primary text-white rounded-lg px-5 py-2 font-bold flex gap-2 items-center">{saving?<Loader2 className="w-4 h-4 animate-spin"/>:<Save className="w-4 h-4"/>}حفظ</button><button type="button" onClick={reset} className="px-5 py-2 rounded-lg border border-white/10 text-white">جديد</button></div>
    </form>
    <section className="rounded-2xl bg-card border border-white/10 overflow-hidden"><h2 className="p-5 border-b border-white/10 text-white font-bold">حسابات الدفع</h2>{loading?<div className="p-8 flex justify-center"><Loader2 className="animate-spin"/></div>:accounts.length===0?<p className="p-6 text-muted-foreground">لم تتم إضافة حسابات دفع بعد. الطلبات ستظل غير متاحة حتى تضيف الحسابات والأسعار المحلية.</p>:<div className="divide-y divide-white/5">{accounts.map(a=><div key={a.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"><div><p className="font-bold text-white">{methods.find(m=>m.id===a.payment_method_id)?.name||'طريقة دفع'} — {a.account_name}</p><p className="text-sm font-mono text-muted-foreground">{a.account_number||'لا يوجد رقم حساب'} · {a.is_active?'فعال':'متوقف'}</p></div><div className="flex gap-2"><button onClick={()=>edit(a)} className="px-4 py-2 rounded-lg border border-white/10 text-white">تعديل</button><button onClick={()=>remove(a.id)} className="p-2 text-red-400 rounded-lg border border-red-500/20"><Trash2 className="w-4 h-4"/></button></div></div>)}</div>}</section>
  </div></AdminLayout>;
}
