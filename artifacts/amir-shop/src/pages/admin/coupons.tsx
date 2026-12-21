import { useEffect, useMemo, useState } from 'react';
import { useAdminAuth } from '@/hooks/use-admin-auth';
import { AdminLayout } from '@/components/admin-layout';
import { supabase } from '@/lib/supabase';
import { confirmAdminPassword, logAdminAction } from '@/lib/admin-audit';
import { TicketPercent, Search, RefreshCw, Plus, Trash2, Power, AlertCircle } from 'lucide-react';
import { toast } from 'sonner';

type Coupon = {
  id: number;
  code: string;
  discount_type: string;
  discount_value: number;
  max_uses: number | null;
  used_count: number;
  is_active: boolean;
  expires_at: string | null;
  created_at: string;
};

const inputCls = 'w-full rounded-xl border border-white/10 bg-black/20 px-3 py-2.5 text-sm text-white outline-none placeholder:text-[#756b57] focus:ring-2 focus:ring-primary';

export default function AdminCoupons() {
  useAdminAuth();
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({ code: '', type: 'percent', value: '', maxUses: '', expires: '' });

  const load = async () => {
    setLoading(true);
    setError('');
    const { data, error: qError } = await supabase
      .from('coupons')
      .select('id,code,discount_type,discount_value,max_uses,used_count,is_active,expires_at,created_at')
      .order('created_at', { ascending: false });
    if (qError) setError('تعذر تحميل الكوبونات. تحقق من صلاحية المشرف ثم أعد المحاولة.');
    else setCoupons((data || []) as Coupon[]);
    setLoading(false);
  };

  useEffect(() => { void load(); }, []);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return term ? coupons.filter((c) => c.code.toLowerCase().includes(term)) : coupons;
  }, [coupons, search]);

  const createCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = form.code.trim().toUpperCase();
    const value = Number(form.value);
    if (!code || !(value > 0)) { toast.error('أدخل رمزاً وقيمة خصم صحيحة.'); return; }
    if (form.type === 'percent' && value > 100) { toast.error('خصم النسبة لا يتجاوز 100%.'); return; }
    setBusy(true);
    const { data, error: iError } = await supabase.from('coupons').insert({
      code,
      discount_type: form.type,
      discount_value: value,
      max_uses: form.maxUses ? Number(form.maxUses) : null,
      expires_at: form.expires ? new Date(form.expires).toISOString() : null,
      is_active: true,
    }).select('id').single();
    setBusy(false);
    if (iError) { toast.error('تعذر إنشاء الكوبون. ربما الرمز مستخدم.'); return; }
    await logAdminAction('coupon_create', 'coupons', data?.id, `${code} ${form.type} ${value}`);
    toast.success('أُنشئ الكوبون.');
    setForm({ code: '', type: 'percent', value: '', maxUses: '', expires: '' });
    void load();
  };

  const toggleCoupon = async (coupon: Coupon) => {
    const { error: uError } = await supabase
      .from('coupons').update({ is_active: !coupon.is_active }).eq('id', coupon.id);
    if (uError) { toast.error('تعذر تحديث الكوبون.'); return; }
    await logAdminAction(coupon.is_active ? 'coupon_deactivate' : 'coupon_activate', 'coupons', coupon.id, coupon.code);
    void load();
  };

  const deleteCoupon = async (coupon: Coupon) => {
    const password = window.prompt(`حذف الكوبون ${coupon.code} نهائياً. أدخل كلمة مرور المشرف للتأكيد:`);
    if (!password) return;
    if (!(await confirmAdminPassword(password))) { toast.error('كلمة المرور غير صحيحة. لم يُحذف شيء.'); return; }
    const { error: dError } = await supabase.from('coupons').delete().eq('id', coupon.id);
    if (dError) { toast.error('تعذر حذف الكوبون.'); return; }
    await logAdminAction('coupon_delete', 'coupons', coupon.id, coupon.code);
    toast.success('حُذف الكوبون.');
    void load();
  };

  return (
    <AdminLayout>
      <div className="space-y-6" dir="rtl">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="mb-2 text-xs tracking-[.2em] text-[#d7b86f]">AMIR SHOP • COUPONS</p>
            <h1 className="text-2xl font-black text-white md:text-3xl">إدارة الكوبونات</h1>
            <p className="mt-2 text-sm text-[#a99b7e]">إنشاء وتفعيل وتعطيل وحذف أكواد الخصم. كل فعل يُسجل في سجل التدقيق، والحذف يتطلب إعادة تأكيد كلمة المرور.</p>
          </div>
          <button onClick={() => void load()} disabled={loading} className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3 text-sm font-semibold text-white hover:bg-white/[0.08] disabled:opacity-50">
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} /> تحديث
          </button>
        </div>

        {error && <div role="alert" className="flex items-start gap-3 rounded-xl border border-amber-500/20 bg-amber-500/10 p-4 text-sm text-amber-200"><AlertCircle className="h-5 w-5 shrink-0" />{error}</div>}

        <form onSubmit={createCoupon} className="grid grid-cols-1 gap-3 rounded-2xl border border-[#c6a15b]/20 bg-[#11100c] p-5 sm:grid-cols-2 lg:grid-cols-6">
          <label className="text-xs text-[#a99b7e]">رمز الكوبون
            <input required value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} placeholder="AMIR10" className={`${inputCls} mt-1`} />
          </label>
          <label className="text-xs text-[#a99b7e]">نوع الخصم
            <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })} className={`${inputCls} mt-1`}>
              <option value="percent">نسبة %</option>
              <option value="fixed">مبلغ ثابت (أوقية)</option>
            </select>
          </label>
          <label className="text-xs text-[#a99b7e]">قيمة الخصم
            <input required type="number" min="0" step="any" value={form.value} onChange={(e) => setForm({ ...form, value: e.target.value })} placeholder="10" className={`${inputCls} mt-1`} />
          </label>
          <label className="text-xs text-[#a99b7e]">حد الاستخدام (اختياري)
            <input type="number" min="0" value={form.maxUses} onChange={(e) => setForm({ ...form, maxUses: e.target.value })} placeholder="100" className={`${inputCls} mt-1`} />
          </label>
          <label className="text-xs text-[#a99b7e]">ينتهي في (اختياري)
            <input type="date" value={form.expires} onChange={(e) => setForm({ ...form, expires: e.target.value })} className={`${inputCls} mt-1`} />
          </label>
          <button type="submit" disabled={busy} className="inline-flex items-center justify-center gap-2 self-end rounded-xl bg-gradient-to-r from-[#e4c77f] to-[#b78b43] px-4 py-2.5 text-sm font-black text-[#17130b] disabled:opacity-60">
            <Plus className="h-4 w-4" /> إنشاء كوبون
          </button>
        </form>

        <section className="overflow-hidden rounded-2xl border border-white/10 bg-[#11100c]">
          <div className="flex flex-col gap-3 border-b border-white/10 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2"><TicketPercent className="h-5 w-5 text-[#d7b86f]" /><h2 className="font-bold text-white">الكوبونات ({coupons.length})</h2></div>
            <label className="flex w-full items-center gap-2 rounded-xl border border-white/10 bg-black/20 px-3 py-2.5 sm:max-w-xs">
              <Search className="h-4 w-4 text-[#95886e]" />
              <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="ابحث برمز الكوبون..." className="w-full bg-transparent text-sm text-white outline-none placeholder:text-[#756b57]" />
            </label>
          </div>
          {loading ? (
            <div className="space-y-3 p-5">{[1, 2, 3].map((i) => <div key={i} className="h-14 animate-pulse rounded-xl bg-white/[0.04]" />)}</div>
          ) : filtered.length === 0 ? (
            <div className="p-12 text-center text-sm text-[#a99b7e]">{coupons.length ? 'لا نتائج مطابقة للبحث.' : 'لا كوبونات بعد. أنشئ أول كوبون من النموذج أعلاه.'}</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-right text-sm">
                <thead className="bg-white/[0.03] text-xs text-[#95886e]"><tr>
                  <th className="px-5 py-4">الرمز</th><th className="px-5 py-4">الخصم</th>
                  <th className="px-5 py-4">الاستخدام</th><th className="px-5 py-4">الحالة</th>
                  <th className="px-5 py-4">ينتهي</th><th className="px-5 py-4">إجراءات</th>
                </tr></thead>
                <tbody className="divide-y divide-white/[0.06]">
                  {filtered.map((coupon) => (
                    <tr key={coupon.id} className="transition hover:bg-white/[0.025]">
                      <td className="px-5 py-4 font-mono font-bold text-white">{coupon.code}</td>
                      <td className="px-5 py-4 text-[#e8dcc0]">{coupon.discount_type === 'percent' ? `${coupon.discount_value}%` : `${coupon.discount_value} أوقية`}</td>
                      <td className="px-5 py-4 text-slate-300">{coupon.used_count}{coupon.max_uses != null ? ` / ${coupon.max_uses}` : ''}</td>
                      <td className="px-5 py-4">{coupon.is_active
                        ? <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-[11px] font-bold text-emerald-300">مفعّل</span>
                        : <span className="rounded-full border border-white/15 bg-white/[0.04] px-2.5 py-1 text-[11px] font-bold text-slate-400">معطّل</span>}</td>
                      <td className="px-5 py-4 text-[#a99b7e]">{coupon.expires_at ? new Intl.DateTimeFormat('ar-MR', { dateStyle: 'medium' }).format(new Date(coupon.expires_at)) : '—'}</td>
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-2">
                          <button onClick={() => void toggleCoupon(coupon)} className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:bg-white/[0.06]">
                            <Power className="h-3.5 w-3.5" />{coupon.is_active ? 'تعطيل' : 'تفعيل'}
                          </button>
                          <button onClick={() => void deleteCoupon(coupon)} aria-label={`حذف ${coupon.code}`} className="inline-flex items-center gap-1.5 rounded-lg border border-red-500/25 px-3 py-1.5 text-xs font-semibold text-red-300 hover:bg-red-500/10">
                            <Trash2 className="h-3.5 w-3.5" />حذف
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </AdminLayout>
  );
}
