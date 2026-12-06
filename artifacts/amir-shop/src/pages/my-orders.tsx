import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { supabase } from '@/lib/supabase';
import { Search, Loader2, PackageX, UserRound, RefreshCw, AlertCircle, ChevronRight, ChevronLeft, ShoppingBag, Eye } from 'lucide-react';
import { format } from 'date-fns';
import { Link } from 'wouter';

type Order = {
  id: number;
  customer_identifier: string | null;
  product_name_snapshot: string | null;
  product_category_snapshot: string | null;
  product_region_snapshot: string | null;
  currency: string;
  total_amount: number;
  status: string;
  created_at: string;
  games: { name: string } | null;
  packages: { name: string; amount: string } | null;
};

const PAGE_SIZE = 10;
const statusLabels: Record<string, string> = {
  pending: 'قيد المراجعة',
  paid: 'تم تأكيد الدفع',
  processing: 'قيد التنفيذ',
  completed: 'مكتمل',
  cancelled: 'ملغي',
  rejected: 'مرفوض',
};

const statusClass = (status: string) => {
  if (status === 'completed') return 'border-green-500/20 bg-green-500/10 text-green-400';
  if (status === 'processing' || status === 'paid') return 'border-blue-500/20 bg-blue-500/10 text-blue-400';
  if (status === 'cancelled' || status === 'rejected') return 'border-red-500/20 bg-red-500/10 text-red-400';
  return 'border-amber-500/20 bg-amber-500/10 text-amber-400';
};

export default function MyOrders() {
  const { t } = useTranslation();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [signedIn, setSignedIn] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [page, setPage] = useState(1);

  const loadOrders = async () => {
    setRefreshing(true);
    setError('');
    try {
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      if (authError) throw authError;
      setSignedIn(!!user);
      if (!user) {
        setOrders([]);
        return;
      }

      const collected: Order[] = [];
      const batchSize = 1000;
      for (let offset = 0; offset < 5000; offset += batchSize) {
        const { data, error: queryError } = await supabase
          .from('orders')
          .select('id,customer_identifier,product_name_snapshot,product_category_snapshot,product_region_snapshot,currency,total_amount,status,created_at,games(name),packages(name,amount)')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false })
          .range(offset, offset + batchSize - 1);
        if (queryError) throw queryError;
        const batch = (data || []) as unknown as Order[];
        collected.push(...batch);
        if (batch.length < batchSize) break;
      }
      setOrders(collected);
    } catch (cause) {
      console.error('Could not load customer orders:', cause);
      setError('تعذر تحميل الطلبات الآن. تحقق من الاتصال ثم حاول مرة أخرى.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => { void loadOrders(); }, []);

  const filteredOrders = useMemo(() => {
    const term = search.trim().toLowerCase();
    return orders.filter(order => {
      const matchesStatus = statusFilter === 'all' || order.status === statusFilter;
      const matchesSearch = !term || [
        String(order.id), order.customer_identifier || '', order.product_name_snapshot || order.games?.name || '',
        order.packages?.name || '', order.packages?.amount || '',
      ].some(value => value.toLowerCase().includes(term));
      return matchesStatus && matchesSearch;
    });
  }, [orders, search, statusFilter]);

  useEffect(() => { setPage(1); }, [search, statusFilter]);
  const pageCount = Math.max(1, Math.ceil(filteredOrders.length / PAGE_SIZE));
  const visibleOrders = filteredOrders.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const completedCount = orders.filter(order => order.status === 'completed').length;
  const pendingCount = orders.filter(order => order.status === 'pending' || order.status === 'paid' || order.status === 'processing').length;

  return (
    <div className="flex-1 w-full max-w-6xl mx-auto px-4 py-10" dir="rtl">
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="mb-2 text-xs tracking-[.2em] text-[#d7b86f]">AMIR SHOP • ORDER TRACKING</p>
          <h1 className="text-3xl font-black text-white">{t('myOrders.lookupTitle')}</h1>
          <p className="mt-2 text-sm text-muted-foreground">تابع حالة مشترياتك وسجل طلباتك من حسابك بشكل آمن.</p>
        </div>
        {signedIn && (
          <button onClick={() => void loadOrders()} disabled={refreshing} className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-card px-4 py-3 text-sm font-semibold text-white disabled:opacity-50">
            <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} /> تحديث الطلبات
          </button>
        )}
      </div>

      {!signedIn && !loading && (
        <div className="mx-auto max-w-md rounded-2xl border border-white/10 bg-card p-8 text-center">
          <UserRound className="mx-auto mb-3 h-10 w-10 text-primary" />
          <p className="mb-5 text-white">سجّل الدخول حتى نعرض طلباتك الخاصة فقط.</p>
          <Link href="/account" className="inline-block rounded-xl bg-primary px-6 py-3 font-bold text-white">دخول أو إنشاء حساب</Link>
        </div>
      )}

      {loading && <div className="flex justify-center py-14"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>}

      {signedIn && error && (
        <div role="alert" className="mb-5 flex flex-col gap-3 rounded-xl border border-amber-500/20 bg-amber-500/10 p-4 text-sm text-amber-200 sm:flex-row sm:items-center sm:justify-between">
          <span className="flex items-center gap-2"><AlertCircle className="h-5 w-5 shrink-0" />{error}</span>
          <button onClick={() => void loadOrders()} disabled={refreshing} className="rounded-lg border border-amber-400/20 px-3 py-2 font-semibold disabled:opacity-50">إعادة المحاولة</button>
        </div>
      )}

      {signedIn && !loading && !error && (
        <>
          <section className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
            <div className="rounded-2xl border border-white/10 bg-card p-4"><ShoppingBag className="mb-2 h-5 w-5 text-[#d7b86f]" /><p className="text-xs text-muted-foreground">إجمالي الطلبات</p><p className="mt-1 text-2xl font-black text-white">{orders.length}</p></div>
            <div className="rounded-2xl border border-white/10 bg-card p-4"><Loader2 className="mb-2 h-5 w-5 text-amber-300" /><p className="text-xs text-muted-foreground">طلبات قيد المتابعة</p><p className="mt-1 text-2xl font-black text-white">{pendingCount}</p></div>
            <div className="col-span-2 rounded-2xl border border-white/10 bg-card p-4 sm:col-span-1"><PackageX className="mb-2 h-5 w-5 text-emerald-300" /><p className="text-xs text-muted-foreground">طلبات مكتملة</p><p className="mt-1 text-2xl font-black text-white">{completedCount}</p></div>
          </section>

          {orders.length > 0 && (
            <section className="mb-4 flex flex-col gap-3 rounded-2xl border border-white/10 bg-card p-4 sm:flex-row">
              <label className="flex flex-1 items-center gap-2 rounded-xl border border-white/10 bg-black/20 px-3 py-2.5">
                <Search className="h-4 w-4 text-[#8f836c]" />
                <input value={search} onChange={event => setSearch(event.target.value)} placeholder="ابحث برقم الطلب أو اللعبة أو الباقة..." className="w-full bg-transparent text-sm text-white outline-none placeholder:text-[#8f836c]" />
              </label>
              <select value={statusFilter} onChange={event => setStatusFilter(event.target.value)} aria-label="تصفية حسب حالة الطلب" className="rounded-xl border border-white/10 bg-[#11111b] px-3 py-2.5 text-sm text-white">
                <option value="all">كل الحالات</option>
                <option value="pending">قيد المراجعة</option>
                <option value="paid">تم تأكيد الدفع</option>
                <option value="processing">قيد التنفيذ</option>
                <option value="completed">مكتمل</option>
                <option value="cancelled">ملغي</option>
                <option value="rejected">مرفوض</option>
              </select>
            </section>
          )}

          {orders.length === 0 ? (
            <div className="flex flex-col items-center py-16 text-center"><PackageX className="mb-4 h-12 w-12 text-muted-foreground" /><h3 className="mb-2 text-xl font-bold text-white">{t('myOrders.noOrders')}</h3><p className="text-muted-foreground">لم يظهر أي طلب على هذا الحساب بعد.</p><Link href="/" className="mt-5 rounded-xl bg-primary px-5 py-3 font-bold text-white">تصفح المتجر</Link></div>
          ) : filteredOrders.length === 0 ? (
            <div className="rounded-2xl border border-white/10 bg-card p-10 text-center text-sm text-muted-foreground">لا توجد طلبات تطابق البحث أو الحالة المحددة.</div>
          ) : (
            <div className="overflow-hidden rounded-2xl border border-white/10 bg-card shadow-xl">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[760px] text-right text-sm">
                  <thead className="bg-white/5 text-xs text-muted-foreground"><tr><th className="px-5 py-4">رقم الطلب</th><th className="px-5 py-4">اللعبة</th><th className="px-5 py-4">الباقة</th><th className="px-5 py-4">معرّف اللاعب</th><th className="px-5 py-4">المبلغ</th><th className="px-5 py-4">التاريخ</th><th className="px-5 py-4">الحالة</th><th className="px-5 py-4">التفاصيل</th></tr></thead>
                  <tbody className="divide-y divide-white/5">
                    {visibleOrders.map(order => (
                      <tr key={order.id} className="transition hover:bg-white/[.025]">
                        <td className="px-5 py-4 font-mono text-white">#{order.id}</td>
                        <td className="px-5 py-4 text-[#d4c6a9]">{order.product_name_snapshot || order.games?.name || '—'}</td>
                        <td className="px-5 py-4 text-[#d4c6a9]">{order.packages ? `${order.packages.amount} ${order.packages.name}` : order.product_category_snapshot || '—'}{order.product_region_snapshot ? ` • ${order.product_region_snapshot}` : ''}</td>
                        <td className="px-5 py-4 font-mono text-[#c7baa0]">{order.customer_identifier}</td>
                        <td className="px-5 py-4 font-semibold text-white">{Number(order.total_amount || 0).toLocaleString('fr-FR')} {order.currency}</td>
                        <td className="whitespace-nowrap px-5 py-4 text-[#a99b7e]">{format(new Date(order.created_at), 'dd/MM/yyyy HH:mm')}</td>
                        <td className="px-5 py-4"><span className={`whitespace-nowrap rounded-lg border px-2.5 py-1 text-xs font-semibold ${statusClass(order.status)}`}>{statusLabels[order.status] || t(`myOrders.status.${order.status}`, order.status)}</span></td>
                        <td className="px-5 py-4"><Link href={`/orders/${order.id}`} className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#c6a15b]/20 bg-[#c6a15b]/10 px-3 py-2 text-xs font-bold text-[#e0c27b] hover:bg-[#c6a15b]/20"><Eye className="h-3.5 w-3.5" /> التفاصيل</Link></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="flex items-center justify-between gap-3 border-t border-white/10 px-4 py-3">
                <span className="text-xs text-muted-foreground">{filteredOrders.length} طلب مطابق</span>
                <div className="flex items-center gap-2">
                  <button aria-label="الصفحة السابقة" disabled={page <= 1} onClick={() => setPage(value => Math.max(1, value - 1))} className="rounded-lg border border-white/10 p-2 text-[#c7baa0] disabled:opacity-30"><ChevronRight className="h-4 w-4" /></button>
                  <span className="min-w-20 text-center text-xs text-[#a99b7e]">صفحة {page} من {pageCount}</span>
                  <button aria-label="الصفحة التالية" disabled={page >= pageCount} onClick={() => setPage(value => Math.min(pageCount, value + 1))} className="rounded-lg border border-white/10 p-2 text-[#c7baa0] disabled:opacity-30"><ChevronLeft className="h-4 w-4" /></button>
                </div>
              </div>
            </div>
          )}
          <p className="mt-4 text-xs leading-6 text-[#8f836c]">تظهر هنا طلبات الحساب المسجّل دخوله فقط. إذا كان لديك استفسار عن طلب، احتفظ برقم الطلب عند التواصل مع المتجر.</p>
        </>
      )}
    </div>
  );
}
