import { useEffect, useMemo, useState } from 'react';
import { useAdminAuth } from '@/hooks/use-admin-auth';
import { AdminLayout } from '@/components/admin-layout';
import { supabase } from '@/lib/supabase';
import { Search, RefreshCw, Users, ShoppingBag, Banknote, Phone, CalendarDays, ChevronRight, ChevronLeft, AlertCircle, Ban, ShieldCheck } from 'lucide-react';
import { confirmAdminPassword } from '@/lib/admin-audit';
import { toast } from 'sonner';

type OrderCustomerRow = {
  id: number;
  user_id: string;
  customer_identifier: string | null;
  whatsapp: string | null;
  created_at: string;
  total_amount: number | null;
  currency: string | null;
  status: string;
};

type Customer = {
  key: string;
  userId: string | null;
  identifier: string;
  whatsapp: string;
  orderCount: number;
  completedCount: number;
  completedSpendMRU: number;
  lastOrderAt: string;
};

const PAGE_SIZE = 12;
const formatMoney = (amount: number) => `${Math.round(amount).toLocaleString('fr-FR')} أوقية`;
const formatDate = (value: string) => new Intl.DateTimeFormat('ar-MR', { dateStyle: 'medium' }).format(new Date(value));

export default function AdminCustomers() {
  useAdminAuth();
  const [rows, setRows] = useState<OrderCustomerRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [banned, setBanned] = useState<Record<string, boolean>>({});

  const loadCustomers = async () => {
    setLoading(true);
    setError('');
    try {
      const collected: OrderCustomerRow[] = [];
      const batchSize = 1000;
      for (let offset = 0; offset < 5000; offset += batchSize) {
        const { data, error: queryError } = await supabase
          .from('orders')
          .select('id,user_id,customer_identifier,whatsapp,created_at,total_amount,currency,status')
          .order('created_at', { ascending: false })
          .range(offset, offset + batchSize - 1);
        if (queryError) throw queryError;
        const batch = (data || []) as OrderCustomerRow[];
        collected.push(...batch);
        if (batch.length < batchSize) break;
      }
      setRows(collected);
      const userIds = Array.from(new Set(collected.map((r) => r.user_id).filter(Boolean)));
      if (userIds.length) {
        const { data: profiles } = await supabase.from('profiles').select('user_id,is_banned').in('user_id', userIds);
        const map: Record<string, boolean> = {};
        (profiles || []).forEach((pr: { user_id: string; is_banned: boolean | null }) => { map[pr.user_id] = Boolean(pr.is_banned); });
        setBanned(map);
      }
    } catch (cause) {
      console.error('Customer workspace load failed:', cause);
      setError('تعذر تحميل بيانات العملاء. تحقق من صلاحيات المشرف والاتصال ثم أعد المحاولة.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { void loadCustomers(); }, []);

  const customers = useMemo(() => {
    const grouped = new Map<string, Customer>();
    for (const row of rows) {
      const identifier = row.customer_identifier?.trim() || '';
      const whatsapp = row.whatsapp?.trim() || '';
      const key = row.user_id ? `user:${row.user_id}` : whatsapp ? `wa:${whatsapp}` : identifier ? `id:${identifier.toLowerCase()}` : `order:${row.id}`;
      const existing = grouped.get(key);
      if (existing) {
        existing.orderCount += 1;
        if (row.status === 'completed') {
          existing.completedCount += 1;
          if (row.currency === 'MRU') existing.completedSpendMRU += Number(row.total_amount || 0);
        }
        if (new Date(row.created_at).getTime() > new Date(existing.lastOrderAt).getTime()) existing.lastOrderAt = row.created_at;
      } else {
        grouped.set(key, {
          key,
          userId: row.user_id || null,
          identifier: identifier || 'غير مسجل',
          whatsapp,
          orderCount: 1,
          completedCount: row.status === 'completed' ? 1 : 0,
          completedSpendMRU: row.status === 'completed' && row.currency === 'MRU' ? Number(row.total_amount || 0) : 0,
          lastOrderAt: row.created_at,
        });
      }
    }
    return Array.from(grouped.values()).sort((a, b) => new Date(b.lastOrderAt).getTime() - new Date(a.lastOrderAt).getTime());
  }, [rows]);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return customers;
    return customers.filter(customer => customer.identifier.toLowerCase().includes(term) || customer.whatsapp.includes(term));
  }, [customers, search]);

  useEffect(() => { setPage(1); }, [search]);
  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const visible = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const completedRevenue = customers.reduce((sum, customer) => sum + customer.completedSpendMRU, 0);

  const toggleBan = async (customer: Customer) => {
    if (!customer.userId) return;
    const isBanned = Boolean(banned[customer.userId]);
    let reason: string | null = null;
    if (!isBanned) {
      reason = window.prompt('سبب حظر هذا العميل (يُسجل في التدقيق):');
      if (reason === null) return;
    }
    const password = window.prompt(`${isBanned ? 'إلغاء حظر' : 'حظر'} العميل. أدخل كلمة مرور المشرف للتأكيد:`);
    if (!password) return;
    if (!(await confirmAdminPassword(password))) { toast.error('كلمة المرور غير صحيحة. لم يتغير شيء.'); return; }
    const { error: rpcError } = await supabase.rpc('admin_set_user_ban', {
      target_user_id: customer.userId, banned: !isBanned, reason,
    });
    if (rpcError) { toast.error('تعذر تنفيذ الإجراء. تحقق من الصلاحية.'); return; }
    setBanned((prev) => ({ ...prev, [customer.userId as string]: !isBanned }));
    toast.success(isBanned ? 'أُلغي حظر العميل.' : 'حُظر العميل وسُجل في التدقيق.');
  };

  return (
    <AdminLayout>
      <div className="space-y-6" dir="rtl">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="mb-2 text-xs tracking-[.2em] text-[#d7b86f]">AMIR SHOP • CUSTOMER WORKSPACE</p>
            <h1 className="text-2xl font-black text-white md:text-3xl">إدارة العملاء</h1>
            <p className="mt-2 text-sm text-[#a99b7e]">ملخص الحسابات المستخرج من الطلبات الموجودة، دون إنشاء ملفات شخصية أو بيانات افتراضية.</p>
          </div>
          <button onClick={() => void loadCustomers()} disabled={loading} className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3 text-sm font-semibold text-white hover:bg-white/[0.08] disabled:opacity-50">
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} /> تحديث البيانات
          </button>
        </div>

        {error && <div role="alert" className="flex items-start gap-3 rounded-xl border border-amber-500/20 bg-amber-500/10 p-4 text-sm text-amber-200"><AlertCircle className="h-5 w-5 shrink-0" />{error}</div>}

        <section className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-2xl border border-[#c6a15b]/20 bg-[#11100c] p-5"><Users className="mb-3 h-5 w-5 text-[#d7b86f]" /><p className="text-sm text-[#a99b7e]">عدد حسابات العملاء</p><p className="mt-1 text-2xl font-black text-white">{loading ? '—' : customers.length.toLocaleString('fr-FR')}</p></div>
          <div className="rounded-2xl border border-[#c6a15b]/20 bg-[#11100c] p-5"><ShoppingBag className="mb-3 h-5 w-5 text-[#d7b86f]" /><p className="text-sm text-[#a99b7e]">إجمالي الطلبات</p><p className="mt-1 text-2xl font-black text-white">{loading ? '—' : rows.length.toLocaleString('fr-FR')}</p></div>
          <div className="rounded-2xl border border-emerald-500/20 bg-[#11100c] p-5"><Banknote className="mb-3 h-5 w-5 text-emerald-300" /><p className="text-sm text-[#a99b7e]">مبيعات مكتملة بعملة MRU</p><p className="mt-1 text-2xl font-black text-white">{loading ? '—' : formatMoney(completedRevenue)}</p></div>
        </section>

        <section className="overflow-hidden rounded-2xl border border-white/10 bg-[#11100c]">
          <div className="flex flex-col gap-3 border-b border-white/10 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div><h2 className="font-bold text-white">قائمة العملاء</h2><p className="mt-1 text-xs text-[#95886e]">بحث برقم اللاعب أو رقم واتساب</p></div>
            <label className="flex w-full items-center gap-2 rounded-xl border border-white/10 bg-black/20 px-3 py-2.5 sm:max-w-xs"><Search className="h-4 w-4 text-[#95886e]" /><input value={search} onChange={event => setSearch(event.target.value)} placeholder="ابحث عن عميل..." className="w-full bg-transparent text-sm text-white outline-none placeholder:text-[#756b57]" /></label>
          </div>

          {loading ? <div className="space-y-3 p-5">{[1,2,3,4].map(item => <div key={item} className="h-16 animate-pulse rounded-xl bg-white/[0.04]" />)}</div> : visible.length === 0 ? <div className="p-12 text-center text-sm text-[#a99b7e]">{rows.length ? 'لا توجد نتائج مطابقة للبحث.' : 'لا توجد طلبات بعد، وسيظهر العملاء هنا عند وصول أول طلب.'}</div> : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[680px] text-right text-sm">
                <thead className="bg-white/[0.03] text-xs text-[#95886e]"><tr><th className="px-5 py-4">العميل / المعرّف</th><th className="px-5 py-4">واتساب</th><th className="px-5 py-4">الطلبات</th><th className="px-5 py-4">مكتملة</th><th className="px-5 py-4">إنفاق مكتمل (MRU)</th><th className="px-5 py-4">آخر طلب</th><th className="px-5 py-4">الحالة / إجراء</th></tr></thead>
                <tbody className="divide-y divide-white/[0.06]">
                  {visible.map(customer => <tr key={customer.key} className="transition hover:bg-white/[0.025]">
                    <td className="px-5 py-4 font-mono text-white">{customer.identifier}</td>
                    <td className="px-5 py-4 text-slate-300">{customer.whatsapp ? <span className="inline-flex items-center gap-2"><Phone className="h-3.5 w-3.5 text-[#95886e]" />{customer.whatsapp}</span> : '—'}</td>
                    <td className="px-5 py-4 text-white">{customer.orderCount}</td>
                    <td className="px-5 py-4 text-emerald-300">{customer.completedCount}</td>
                    <td className="px-5 py-4 font-semibold text-white">{formatMoney(customer.completedSpendMRU)}</td>
                    <td className="px-5 py-4 text-[#a99b7e]"><span className="inline-flex items-center gap-2 whitespace-nowrap"><CalendarDays className="h-3.5 w-3.5" />{formatDate(customer.lastOrderAt)}</span></td>
                    <td className="px-5 py-4">{customer.userId ? (
                      <button onClick={() => void toggleBan(customer)} className={banned[customer.userId]
                        ? 'inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/30 px-3 py-1.5 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/10'
                        : 'inline-flex items-center gap-1.5 rounded-lg border border-red-500/25 px-3 py-1.5 text-xs font-semibold text-red-300 hover:bg-red-500/10'}>
                        {banned[customer.userId] ? <><ShieldCheck className="h-3.5 w-3.5" />محظور — إلغاء الحظر</> : <><Ban className="h-3.5 w-3.5" />حظر</>}
                      </button>
                    ) : <span className="text-xs text-[#756b57]">غير مسجل</span>}</td>
                  </tr>)}
                </tbody>
              </table>
            </div>
          )}

          <div className="flex items-center justify-between gap-3 border-t border-white/10 px-4 py-3">
            <span className="text-xs text-[#95886e]">{filtered.length.toLocaleString('fr-FR')} عميل</span>
            <div className="flex items-center gap-2">
              <button aria-label="الصفحة السابقة" disabled={page <= 1 || loading} onClick={() => setPage(value => Math.max(1, value - 1))} className="rounded-lg border border-white/10 p-2 text-slate-300 disabled:opacity-30"><ChevronRight className="h-4 w-4" /></button>
              <span className="min-w-20 text-center text-xs text-[#a99b7e]">صفحة {page} من {pageCount}</span>
              <button aria-label="الصفحة التالية" disabled={page >= pageCount || loading} onClick={() => setPage(value => Math.min(pageCount, value + 1))} className="rounded-lg border border-white/10 p-2 text-slate-300 disabled:opacity-30"><ChevronLeft className="h-4 w-4" /></button>
            </div>
          </div>
        </section>
        <p className="text-xs leading-6 text-[#95886e]">ملاحظة: هذه شاشة تشغيلية لأحدث 5,000 طلب كحد أقصى، وتجمع الطلبات حسب حساب العميل. لا تعرض بيانات دفع حساسة. الحظر وإلغاؤه يتطلبان إعادة تأكيد كلمة المرور ويُسجلان في سجل التدقيق، ولا يمكن حظر المشرفين.</p>
      </div>
    </AdminLayout>
  );
}
