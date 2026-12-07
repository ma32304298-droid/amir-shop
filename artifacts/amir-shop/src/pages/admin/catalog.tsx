import { useEffect, useState } from 'react';
import { useAdminAuth } from '@/hooks/use-admin-auth';
import { AdminLayout } from '@/components/admin-layout';
import { supabase } from '@/lib/supabase';
import type { Database } from '@/lib/database.types';
import { Plus, Edit2, Power, X, Loader2, ExternalLink } from 'lucide-react';
import { toast } from 'sonner';

type Product = Database['public']['Tables']['catalog_products']['Row'];

const categories = [
  ['game_topup', 'شحن الألعاب'],
  ['game_subscription', 'اشتراكات الألعاب'],
  ['app_subscription', 'اشتراكات التطبيقات'],
  ['ai_subscription', 'اشتراكات الذكاء الاصطناعي'],
  ['social_topup', 'شحن خدمات التواصل'],
  ['gift_card', 'بطاقات الهدايا'],
  ['digital_code', 'أكواد رقمية'],
  ['streaming_subscription', 'اشتراكات البث والترفيه'],
  ['design_subscription', 'اشتراكات التصميم والإبداع'],
] as const;

const deliveryMethods = [
  ['direct_topup', 'شحن مباشر'],
  ['subscription', 'اشتراك'],
  ['digital_code', 'كود رقمي'],
  ['manual', 'تنفيذ يدوي'],
] as const;

const inputTypes = [
  ['none', 'لا يحتاج بيانات إضافية'],
  ['player_id', 'معرّف اللاعب'],
  ['email', 'البريد الإلكتروني'],
  ['username', 'اسم المستخدم'],
  ['phone', 'رقم الهاتف'],
  ['other', 'بيانات أخرى'],
] as const;

const emptyForm = {
  slug: '',
  name: '',
  category: 'app_subscription',
  brand: '',
  description: '',
  image_url: '',
  source_url: '',
  source_price_usd: '',
  region: '',
  platform: '',
  fulfillment_method: 'subscription',
  customer_input_type: 'email',
  customer_input_label: '',
  source_verified_at: '',
  active: false,
};

function isSourceFresh(value: string | null) {
  if (!value) return false;
  const timestamp = new Date(value).getTime();
  const age = Date.now() - timestamp;
  return Number.isFinite(timestamp) && age >= 0 && age <= 7 * 24 * 60 * 60 * 1000;
}

function toDateTimeLocal(value: string | null) {
  if (!value) return '';
  const date = new Date(value);
  const offset = date.getTimezoneOffset();
  return new Date(date.getTime() - offset * 60000).toISOString().slice(0, 16);
}

export default function AdminCatalog() {
  useAdminAuth();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(emptyForm);

  const loadProducts = async () => {
    setLoading(true);
    const { data, error } = await supabase.from('catalog_products').select('*').order('created_at', { ascending: false });
    if (error) toast.error(error.message);
    else setProducts(data || []);
    setLoading(false);
  };

  useEffect(() => { void loadProducts(); }, []);

  const openNew = () => {
    setEditingId(null);
    setForm(emptyForm);
    setModalOpen(true);
  };

  const openEdit = (product: Product) => {
    setEditingId(product.id);
    setForm({
      slug: product.slug,
      name: product.name,
      category: product.category,
      brand: product.brand || '',
      description: product.description || '',
      image_url: product.image_url || '',
      source_url: product.source_url,
      source_price_usd: String(product.source_price_usd),
      region: product.region || '',
      platform: product.platform || '',
      fulfillment_method: product.fulfillment_method,
      customer_input_type: product.customer_input_type,
      customer_input_label: product.customer_input_label || '',
      source_verified_at: toDateTimeLocal(product.source_verified_at),
      active: product.active,
    });
    setModalOpen(true);
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const usd = Number(form.source_price_usd);
    if (!Number.isFinite(usd) || usd <= 0) {
      toast.error('أدخل السعر الرسمي بالدولار بشكل صحيح');
      return;
    }
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(form.slug.trim())) {
      toast.error('استخدم رابطًا مختصرًا بالإنجليزية وأرقام وشرطات فقط');
      return;
    }
    try {
      const source = new URL(form.source_url);
      if (source.protocol !== 'https:') throw new Error('يجب أن يكون رابط المصدر آمنًا ويبدأ بـ https');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'رابط المصدر غير صالح');
      return;
    }
    const original = editingId ? products.find(product => product.id === editingId) : undefined;
    const sourceChanged = Boolean(original && (
      original.source_url !== form.source_url.trim() ||
      Number(original.source_price_usd) !== usd
    ));
    if (sourceChanged && original && form.source_verified_at === toDateTimeLocal(original.source_verified_at)) {
      toast.error('تغير رابط المصدر أو السعر؛ أعد التحقق من المصدر ثم حدّث تاريخ التحقق قبل الحفظ');
      return;
    }
    if (form.active && !form.source_verified_at) {
      toast.error('لا يمكن نشر منتج قبل تسجيل تاريخ التحقق من المصدر والسعر');
      return;
    }

    setSaving(true);
    const payload = {
      slug: form.slug.trim(),
      name: form.name.trim(),
      category: form.category,
      brand: form.brand.trim() || null,
      description: form.description.trim() || null,
      image_url: form.image_url.trim() || null,
      source_url: form.source_url.trim(),
      source_price_usd: usd,
      region: form.region.trim() || null,
      platform: form.platform.trim() || null,
      fulfillment_method: form.fulfillment_method,
      customer_input_type: form.customer_input_type,
      customer_input_label: form.customer_input_label.trim() || null,
      source_verified_at: form.source_verified_at ? new Date(form.source_verified_at).toISOString() : null,
      active: form.active,
      updated_at: new Date().toISOString(),
    };

    try {
      const result = editingId
        ? await supabase.from('catalog_products').update(payload).eq('id', editingId)
        : await supabase.from('catalog_products').insert(payload);
      if (result.error) throw result.error;
      toast.success(editingId ? 'تم تحديث المنتج' : 'تمت إضافة المنتج');
      setModalOpen(false);
      await loadProducts();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'تعذر حفظ المنتج');
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (product: Product) => {
    const next = !product.active;
    if (next && !product.source_verified_at) {
      toast.error('تحقق من المصدر وسجّل تاريخ التحقق قبل نشر المنتج');
      return;
    }
    const { error } = await supabase.from('catalog_products')
      .update({ active: next, updated_at: new Date().toISOString() })
      .eq('id', product.id);
    if (error) toast.error(error.message);
    else {
      toast.success(next ? 'تم نشر المنتج' : 'تم إيقاف المنتج مع الاحتفاظ بسجله');
      await loadProducts();
    }
  };

  return (
    <AdminLayout>
      <div dir="rtl" className="flex flex-col gap-6">
        <header className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs tracking-[.2em] text-[#d7b86f]">AMIR SHOP • DIGITAL CATALOG</p>
            <h1 className="mt-2 text-3xl font-black text-white">كتالوج المنتجات الرقمية</h1>
            <p className="mt-2 text-sm text-[#a99b7e]">أضف الباقات والاشتراكات من مصادرها الرسمية، وحدد المنطقة وطريقة التسليم.</p>
          </div>
          <button onClick={openNew} className="inline-flex items-center gap-2 rounded-xl bg-violet-600 px-4 py-3 font-bold text-white hover:bg-violet-500">
            <Plus className="h-5 w-5" /> إضافة منتج
          </button>
        </header>

        <div className="rounded-2xl border border-cyan-400/20 bg-cyan-400/5 p-4 text-sm leading-7 text-cyan-100">
          التحويل ثابت: 1 USD = 50 MRU. يحسب النظام سعر الأوقية تلقائيًا بالتقريب للأعلى. لا يظهر المنتج للعملاء إلا بعد تفعيل المنتج وتسجيل تاريخ التحقق من المصدر خلال آخر 7 أيام. إذا انتهت المدة يتوقف ظهوره والشراء منه حتى إعادة التحقق.
          <br />هذه المرحلة تحفظ بيانات الكتالوج وتديرها؛ ربط الشراء والتسليم العام سيأتي بعد استكمال توافق الطلبات والدفع.
        </div>

        <section className="overflow-hidden rounded-2xl border border-white/10 bg-[#11100c]">
          {loading ? <div className="flex justify-center p-12"><Loader2 className="h-8 w-8 animate-spin text-[#d7b86f]" /></div> : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[850px] text-right text-sm">
                <thead className="bg-white/5 text-[#a99b7e]"><tr>
                  <th className="p-4">المنتج</th><th className="p-4">الفئة</th><th className="p-4">السعر الرسمي</th><th className="p-4">سعر MRU</th><th className="p-4">المنطقة</th><th className="p-4">حالة التحقق والنشر</th><th className="p-4">الإجراءات</th>
                </tr></thead>
                <tbody className="divide-y divide-white/5">
                  {products.map(product => (
                    <tr key={product.id}>
                      <td className="p-4"><div className="font-bold text-white">{product.name}</div><div className="text-xs text-[#95886e]">{product.brand || product.slug}</div></td>
                      <td className="p-4 text-slate-300">{categories.find(item => item[0] === product.category)?.[1] || product.category}</td>
                      <td className="p-4 text-slate-300">{Number(product.source_price_usd).toFixed(2)} USD</td>
                      <td className="p-4 font-bold text-[#d7b86f]">{Number(product.price_mru).toLocaleString('fr-FR')} MRU</td>
                      <td className="p-4 text-slate-300">{product.region || 'غير محددة'}</td>
                      <td className="p-4"><div className={product.active && isSourceFresh(product.source_verified_at) ? 'text-emerald-300' : 'text-amber-300'}>{product.active && isSourceFresh(product.source_verified_at) ? 'منشور وسعره متحقق' : !isSourceFresh(product.source_verified_at) ? 'يحتاج إلى إعادة تحقق' : 'مسودة'}</div><div className="mt-1 text-[11px] text-[#95886e]">{product.source_verified_at ? new Date(product.source_verified_at).toLocaleDateString('ar-MR') : 'لم يتم التحقق'}</div></td>
                      <td className="p-4"><div className="flex items-center gap-2">
                        <button onClick={() => openEdit(product)} aria-label="تعديل المنتج" className="rounded-lg p-2 text-blue-300 hover:bg-white/10"><Edit2 className="h-4 w-4" /></button>
                        <a href={product.source_url} target="_blank" rel="noreferrer" aria-label="فتح المصدر الرسمي" className="rounded-lg p-2 text-[#d7b86f] hover:bg-white/10"><ExternalLink className="h-4 w-4" /></a>
                        <button onClick={() => void toggleActive(product)} aria-label={product.active ? 'إيقاف المنتج' : 'نشر المنتج'} className="rounded-lg p-2 text-amber-300 hover:bg-white/10"><Power className="h-4 w-4" /></button>
                      </div></td>
                    </tr>
                  ))}
                  {products.length === 0 && <tr><td colSpan={7} className="p-10 text-center text-[#95886e]">لا توجد منتجات في الكتالوج حتى الآن.</td></tr>}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {modalOpen && <div className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-black/80 p-3">
          <form onSubmit={submit} dir="rtl" className="my-6 w-full max-w-3xl rounded-2xl border border-white/10 bg-[#11100c] p-5 shadow-2xl">
            <div className="mb-5 flex items-center justify-between"><h2 className="text-xl font-black text-white">{editingId ? 'تعديل المنتج' : 'إضافة منتج رقمي'}</h2><button type="button" onClick={() => setModalOpen(false)} className="rounded-lg p-2 text-[#a99b7e] hover:bg-white/10"><X className="h-5 w-5" /></button></div>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="text-sm text-slate-300">اسم المنتج<input required value={form.name} onChange={e => setForm({...form,name:e.target.value})} className="mt-1 w-full rounded-lg border border-white/10 bg-black/30 p-3 text-white" /></label>
              <label className="text-sm text-slate-300">الرابط المختصر (slug)<input required value={form.slug} onChange={e => setForm({...form,slug:e.target.value.toLowerCase().replace(/\s+/g,'-')})} placeholder="netflix-standard-monthly" className="mt-1 w-full rounded-lg border border-white/10 bg-black/30 p-3 text-white" /></label>
              <label className="text-sm text-slate-300">الفئة<select value={form.category} onChange={e => setForm({...form,category:e.target.value})} className="mt-1 w-full rounded-lg border border-white/10 bg-black/30 p-3 text-white">{categories.map(x=><option key={x[0]} value={x[0]}>{x[1]}</option>)}</select></label>
              <label className="text-sm text-slate-300">العلامة / التطبيق<input value={form.brand} onChange={e => setForm({...form,brand:e.target.value})} className="mt-1 w-full rounded-lg border border-white/10 bg-black/30 p-3 text-white" /></label>
              <label className="text-sm text-slate-300">السعر الرسمي USD<input required type="number" min="0.0001" step="0.0001" value={form.source_price_usd} onChange={e => setForm({...form,source_price_usd:e.target.value})} className="mt-1 w-full rounded-lg border border-white/10 bg-black/30 p-3 text-white" /><small className="text-[#d7b86f]">السعر المحسوب: {Number(form.source_price_usd)>0 ? Math.ceil(Number(form.source_price_usd)*50).toLocaleString('fr-FR')+' MRU' : '—'}</small></label>
              <label className="text-sm text-slate-300">المنطقة / الدولة<input value={form.region} onChange={e => setForm({...form,region:e.target.value})} placeholder="Global أو Mauritania أو US..." className="mt-1 w-full rounded-lg border border-white/10 bg-black/30 p-3 text-white" /></label>
              <label className="text-sm text-slate-300">المنصة<input value={form.platform} onChange={e => setForm({...form,platform:e.target.value})} placeholder="Android / iOS / Web..." className="mt-1 w-full rounded-lg border border-white/10 bg-black/30 p-3 text-white" /></label>
              <label className="text-sm text-slate-300">طريقة التسليم<select value={form.fulfillment_method} onChange={e => setForm({...form,fulfillment_method:e.target.value})} className="mt-1 w-full rounded-lg border border-white/10 bg-black/30 p-3 text-white">{deliveryMethods.map(x=><option key={x[0]} value={x[0]}>{x[1]}</option>)}</select></label>
              <label className="text-sm text-slate-300">بيانات العميل المطلوبة<select value={form.customer_input_type} onChange={e => setForm({...form,customer_input_type:e.target.value})} className="mt-1 w-full rounded-lg border border-white/10 bg-black/30 p-3 text-white">{inputTypes.map(x=><option key={x[0]} value={x[0]}>{x[1]}</option>)}</select></label>
              <label className="text-sm text-slate-300">اسم حقل بيانات العميل<input value={form.customer_input_label} onChange={e => setForm({...form,customer_input_label:e.target.value})} placeholder="مثال: Player ID" className="mt-1 w-full rounded-lg border border-white/10 bg-black/30 p-3 text-white" /></label>
              <label className="text-sm text-slate-300 sm:col-span-2">رابط المصدر الرسمي / الموزع المعتمد<input required type="url" value={form.source_url} onChange={e => setForm({...form,source_url:e.target.value})} placeholder="https://..." className="mt-1 w-full rounded-lg border border-white/10 bg-black/30 p-3 text-white" /></label>
              <label className="text-sm text-slate-300">رابط صورة المنتج<input type="url" value={form.image_url} onChange={e => setForm({...form,image_url:e.target.value})} className="mt-1 w-full rounded-lg border border-white/10 bg-black/30 p-3 text-white" /></label>
              <label className="text-sm text-slate-300">تاريخ التحقق من السعر<input type="datetime-local" value={form.source_verified_at} onChange={e => setForm({...form,source_verified_at:e.target.value})} className="mt-1 w-full rounded-lg border border-white/10 bg-black/30 p-3 text-white" /></label>
              <label className="text-sm text-slate-300 sm:col-span-2">الوصف<textarea rows={2} value={form.description} onChange={e => setForm({...form,description:e.target.value})} className="mt-1 w-full rounded-lg border border-white/10 bg-black/30 p-3 text-white" /></label>
              <label className="flex items-center gap-3 rounded-xl border border-white/10 p-3 text-white sm:col-span-2"><input type="checkbox" checked={form.active} onChange={e => setForm({...form,active:e.target.checked})} className="h-5 w-5 accent-violet-500" /> نشر المنتج بعد التأكد من المصدر والسعر</label>
            </div>
            <div className="mt-6 flex justify-end gap-3"><button type="button" onClick={() => setModalOpen(false)} className="rounded-xl border border-white/10 px-5 py-3 text-slate-300">إلغاء</button><button disabled={saving} className="rounded-xl bg-violet-600 px-6 py-3 font-bold text-white disabled:opacity-50">{saving ? 'جارٍ الحفظ...' : 'حفظ المنتج'}</button></div>
          </form>
        </div>}
      </div>
    </AdminLayout>
  );
}
