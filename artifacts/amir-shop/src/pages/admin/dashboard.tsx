import { useEffect, useMemo, useState } from 'react';
import { Link } from 'wouter';
import { subDays, startOfDay, format } from 'date-fns';
import { ar } from 'date-fns/locale';
import { useAdminAuth } from '@/hooks/use-admin-auth';
import { AdminLayout } from '@/components/admin-layout';
import { supabase } from '@/lib/supabase';
import {
  ShoppingCart, Clock3, CheckCircle2, Gamepad2, Package, Users,
  Banknote, ArrowUpLeft, RefreshCw, AlertCircle,
} from 'lucide-react';
import {
  ResponsiveContainer, AreaChart, Area, CartesianGrid, Tooltip,
  XAxis, YAxis,
} from 'recharts';

type OrderRow = {
  id: number;
  currency: string;
  status: string;
  created_at: string;
  total_amount: number;
  customer_identifier: string | null;
  games: { name: string } | null;
  packages: { name: string; amount: string | null } | null;
};

const money = (value: number) => `${Math.round(value).toLocaleString('fr-FR')} أوقية`;

export default function AdminDashboard() {
  useAdminAuth();
  const [stats, setStats] = useState({
    totalOrders: 0, pendingOrders: 0, completedOrders: 0,
    totalGames: 0, totalPackages: 0, completedRevenueMRU: 0,
  });
  const [recentOrders, setRecentOrders] = useState<OrderRow[]>([]);
  const [chartData, setChartData] = useState<{ day: string; revenue: number }[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [readiness, setReadiness] = useState({ activePackages: 0, activePaymentMethods: 0, activePaymentAccounts: 0 });
  const [systemHealth, setSystemHealth] = useState<{
    status: string;
    checked_at: string;
    readiness: string;
    counts: Record<string, number | null>;
    unavailable_checks: string[];
  } | null>(null);

  const loadDashboard = async () => {
    setLoading(true);
    setError('');
    try {
      const since = subDays(startOfDay(new Date()), 6).toISOString();
      const [
        { count: totalOrders, error: totalError },
        { count: pendingOrders, error: pendingError },
        { count: completedOrders, error: completedError },
        { count: totalGames, error: gamesError },
        { count: totalPackages, error: packagesError },
        { data: orders, error: ordersError },
        { count: activePackages, error: activePackagesError },
        { count: activePaymentMethods, error: activePaymentMethodsError },
        { count: activePaymentAccounts, error: activePaymentAccountsError },
      ] = await Promise.all([
        supabase.from('orders').select('*', { count: 'exact', head: true }),
        supabase.from('orders').select('*', { count: 'exact', head: true }).eq('status', 'pending'),
        supabase.from('orders').select('*', { count: 'exact', head: true }).eq('status', 'completed'),
        supabase.from('games').select('*', { count: 'exact', head: true }),
        supabase.from('packages').select('*', { count: 'exact', head: true }),
        supabase.from('orders')
          .select('id,currency,status,created_at,total_amount,customer_identifier,games(name),packages(name,amount)')
          .gte('created_at', since)
          .order('created_at', { ascending: false })
          .range(0, 999),
        supabase.from('packages').select('*', { count: 'exact', head: true }).eq('active', true),
        supabase.from('payment_methods').select('id', { count: 'exact', head: true }).eq('active', true),
        supabase.from('payment_accounts').select('*', { count: 'exact', head: true }).eq('is_active', true),
      ]);
      const firstError = totalError || pendingError || completedError || gamesError || packagesError || ordersError || activePackagesError || activePaymentMethodsError || activePaymentAccountsError;
      if (firstError) throw firstError;

      const recentRows = [...((orders || []) as unknown as OrderRow[])];
      if (recentRows.length === 1000) {
        for (let offset = 1000; offset < 5000; offset += 1000) {
          const { data: batch, error: batchError } = await supabase.from('orders')
            .select('id,currency,status,created_at,total_amount,customer_identifier,games(name),packages(name,amount)')
            .gte('created_at', since).order('created_at', { ascending: false }).range(offset, offset + 999);
          if (batchError) throw batchError;
          const chunk = (batch || []) as unknown as OrderRow[];
          recentRows.push(...chunk);
          if (chunk.length < 1000) break;
        }
      }
      const rows = recentRows;
      const completedMRU = rows.filter(row => row.status === 'completed' && row.currency === 'MRU');
      setStats({
        totalOrders: totalOrders || 0,
        pendingOrders: pendingOrders || 0,
        completedOrders: completedOrders || 0,
        totalGames: totalGames || 0,
        totalPackages: totalPackages || 0,
        completedRevenueMRU: completedMRU.reduce((sum, row) => sum + Number(row.total_amount || 0), 0),
      });
      setRecentOrders(rows.slice(0, 6));
      setReadiness({ activePackages: activePackages || 0, activePaymentMethods: activePaymentMethods || 0, activePaymentAccounts: activePaymentAccounts || 0 });
      const { data: healthData, error: healthError } = await supabase.functions.invoke('admin-system-health');
      if (!healthError && healthData) setSystemHealth(healthData);

      const days = Array.from({ length: 7 }, (_, index) => {
        const date = startOfDay(subDays(new Date(), 6 - index));
        const key = format(date, 'yyyy-MM-dd');
        const revenue = completedMRU
          .filter(row => format(new Date(row.created_at), 'yyyy-MM-dd') === key)
          .reduce((sum, row) => sum + Number(row.total_amount || 0), 0);
        return { day: format(date, 'EEE', { locale: ar }), revenue };
      });
      setChartData(days);
      setLastUpdated(new Date());
    } catch (err) {
      console.error('Dashboard load failed:', err);
      setError('تعذر تحميل بعض بيانات لوحة التحكم. تحقق من الاتصال والصلاحيات ثم أعد المحاولة.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { void loadDashboard(); }, []);

  useEffect(() => {
    const channel = supabase
      .channel('amir-shop-admin-dashboard-live')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'notifications' }, () => {
        void loadDashboard();
      })
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'order_status_history' }, () => {
        void loadDashboard();
      })
      .subscribe();

    const fallback = window.setInterval(() => void loadDashboard(), 60_000);
    return () => {
      window.clearInterval(fallback);
      void supabase.removeChannel(channel);
    };
  }, []);

  const statCards = useMemo(() => [
    { label: 'إجمالي الطلبات', value: stats.totalOrders, icon: ShoppingCart, tone: 'text-[#d7b86f]', bg: 'bg-[#c6a15b]/10', border: 'border-[#c6a15b]/20' },
    { label: 'طلبات قيد المراجعة', value: stats.pendingOrders, icon: Clock3, tone: 'text-amber-300', bg: 'bg-amber-500/10', border: 'border-amber-500/20' },
    { label: 'طلبات مكتملة', value: stats.completedOrders, icon: CheckCircle2, tone: 'text-emerald-300', bg: 'bg-emerald-500/10', border: 'border-emerald-500/20' },
    { label: 'الألعاب', value: stats.totalGames, icon: Gamepad2, tone: 'text-[#d7b86f]', bg: 'bg-[#c6a15b]/10', border: 'border-[#c6a15b]/20' },
    { label: 'الباقات', value: stats.totalPackages, icon: Package, tone: 'text-fuchsia-300', bg: 'bg-fuchsia-500/10', border: 'border-fuchsia-500/20' },
  ], [stats]);

  const statusLabel: Record<string, string> = {
    pending: 'قيد المراجعة', paid: 'تم تأكيد الدفع', processing: 'قيد التنفيذ',
    completed: 'مكتمل', cancelled: 'ملغي', rejected: 'مرفوض',
  };

  return (
    <AdminLayout>
      <div className="flex flex-col gap-7" dir="rtl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-xs tracking-widest text-[#d7b86f] mb-2">AMIR SHOP • CONTROL CENTER</p>
            <h1 className="text-2xl md:text-3xl font-black text-white">نظرة عامة على المتجر</h1>
            <p className="text-sm text-slate-400 mt-2">ملخص حي للطلبات والكتالوج والمبيعات المسجلة.</p>
          </div>
          <button onClick={() => void loadDashboard()} disabled={loading} className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3 text-sm font-semibold text-white hover:bg-white/[0.08] disabled:opacity-50">
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} /> تحديث البيانات
          </button>
        </div>

        {error && <div role="alert" className="flex items-start gap-3 rounded-xl border border-amber-500/20 bg-amber-500/10 p-4 text-sm text-amber-200"><AlertCircle className="h-5 w-5 shrink-0" />{error}</div>}

        <section className="grid grid-cols-2 xl:grid-cols-5 gap-3">
          {statCards.map(({ label, value, icon: Icon, tone, bg, border }) => (
            <div key={label} className={`relative overflow-hidden rounded-2xl border ${border} bg-[#11111b] p-4 md:p-5`}>
              <div className={`mb-4 flex h-10 w-10 items-center justify-center rounded-xl ${bg} ${tone}`}><Icon className="h-5 w-5" /></div>
              <div className="text-xs md:text-sm text-slate-400">{label}</div>
              <div className="mt-1 text-2xl md:text-3xl font-black text-white">{loading ? '—' : value.toLocaleString('fr-FR')}</div>
            </div>
          ))}
        </section>

        <section className="rounded-2xl border border-white/10 bg-[#11111b] p-5 md:p-6">
          <div className="mb-4"><h2 className="font-bold text-white">جاهزية المتجر للبيع</h2><p className="mt-1 text-xs text-slate-500">فحص مباشر للمتطلبات الأساسية؛ لا يتم تفعيل أو إنشاء أي شيء تلقائيًا.</p></div>
          <div className="grid gap-3 sm:grid-cols-3">
            {[
              { label: 'باقات نشطة بأسعار MRU', value: readiness.activePackages, href: '/admin/packages', ready: readiness.activePackages > 0 },
              { label: 'طرق دفع مفعّلة', value: readiness.activePaymentMethods, href: '/admin/payments', ready: readiness.activePaymentMethods > 0 },
              { label: 'حسابات استقبال نشطة', value: readiness.activePaymentAccounts, href: '/admin/payments', ready: readiness.activePaymentAccounts > 0 },
            ].map(item => (
              <Link key={item.label} href={item.href} className={`rounded-xl border p-4 transition-colors hover:bg-white/[0.04] ${item.ready ? 'border-emerald-500/20 bg-emerald-500/[0.04]' : 'border-amber-500/20 bg-amber-500/[0.04]'}`}>
                <p className="text-xs text-slate-400">{item.label}</p>
                <div className="mt-2 flex items-center justify-between gap-2"><strong className="text-2xl text-white">{loading ? '—' : item.value}</strong><span className={item.ready ? 'text-xs text-emerald-300' : 'text-xs text-amber-300'}>{item.ready ? 'جاهز' : 'يحتاج إعداد'}</span></div>
              </Link>
            ))}
          </div>
          {(readiness.activePackages === 0 || readiness.activePaymentMethods === 0 || readiness.activePaymentAccounts === 0) && !loading && <p className="mt-4 rounded-lg border border-amber-500/20 bg-amber-500/10 p-3 text-sm text-amber-200">المتجر لا يزال غير جاهز للبيع. أضف باقات موثقة وأسعار MRU، ثم طرق الدفع وحسابات الاستقبال الحقيقية. لا يُفعّل البيع تلقائيًا.</p>}
        </section>

        <section className="rounded-2xl border border-[#c6a15b]/20 bg-[#11111b] p-5 md:p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="font-bold text-white">مركز صحة النظام</h2>
              <p className="mt-1 text-xs text-slate-500">فحص محمي من الخادم لحالة الكتالوج والدفع والطلبات.</p>
            </div>
            <span className={systemHealth?.status === 'ok' ? 'text-xs text-emerald-300' : 'text-xs text-amber-300'}>
              {systemHealth ? (systemHealth.status === 'ok' ? 'الاتصال سليم' : 'بعض الفحوصات غير متاحة') : 'بانتظار الفحص'}
            </span>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {[
              ['الطلبات', 'total_orders'],
              ['طلبات معلّقة', 'pending_orders'],
              ['إثباتات تنتظر المراجعة', 'pending_payment_proofs'],
              ['العملاء', 'customers'],
              ['الألعاب', 'games'],
              ['باقات MRU النشطة', 'active_mru_packages'],
              ['طرق الدفع النشطة', 'active_payment_methods'],
              ['حسابات الاستقبال', 'active_receiving_accounts'],
            ].map(([label, key]) => (
              <div key={key} className="rounded-xl border border-white/[0.07] bg-white/[0.025] p-3">
                <p className="text-[11px] text-slate-500">{label}</p>
                <p className="mt-1 text-xl font-black text-white">
                  {systemHealth?.counts?.[key] ?? '—'}
                </p>
              </div>
            ))}
          </div>
          <p className="mt-4 text-xs text-slate-500">
            {systemHealth?.readiness === 'checkout_configuration_present'
              ? 'إعدادات البيع الأساسية موجودة؛ يلزم اختبار الطلب والدفع يدويًا قبل فتح البيع.'
              : 'يلزم إعداد بيانات المالك الحقيقية: باقات MRU وحسابات استقبال الدفع.'}
          </p>
          {systemHealth?.checked_at && <p className="mt-1 text-[10px] text-slate-600">آخر فحص خادمي: {format(new Date(systemHealth.checked_at), 'dd/MM/yyyy HH:mm:ss')}</p>}
        </section>

        <section className="grid xl:grid-cols-[1.5fr_1fr] gap-4">
          <div className="rounded-2xl border border-white/10 bg-[#11111b] p-5 md:p-6 min-w-0">
            <div className="flex items-center justify-between gap-3 mb-5">
              <div><h2 className="font-bold text-white">المبيعات المكتملة</h2><p className="text-xs text-slate-500 mt-1">آخر 7 أيام • الطلبات بعملة MRU فقط</p></div>
              <div className="text-left"><div className="text-xs text-slate-500">إجمالي آخر 7 أيام</div><div className="text-lg md:text-xl font-black text-emerald-300">{loading ? '—' : money(stats.completedRevenueMRU)}</div></div>
            </div>
            <div className="h-56 w-full">
              {loading ? <div className="h-full rounded-xl bg-white/[0.03] animate-pulse" /> : (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chartData} margin={{ top: 8, right: 4, left: 4, bottom: 0 }}>
                    <defs><linearGradient id="salesFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#c6a15b" stopOpacity={0.38} /><stop offset="100%" stopColor="#c6a15b" stopOpacity={0.02} /></linearGradient></defs>
                    <CartesianGrid stroke="rgba(255,255,255,.07)" vertical={false} />
                    <XAxis dataKey="day" tick={{ fill: '#94a3b8', fontSize: 11 }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fill: '#64748b', fontSize: 10 }} axisLine={false} tickLine={false} width={42} />
                    <Tooltip contentStyle={{ background: '#11111b', border: '1px solid rgba(255,255,255,.12)', borderRadius: 12, color: '#fff' }} formatter={(value) => [money(Number(value || 0)), 'المبيعات']} />
                    <Area type="monotone" dataKey="revenue" stroke="#a78bfa" strokeWidth={2.5} fill="url(#salesFill)" />
                  </AreaChart>
                </ResponsiveContainer>
              )}
            </div>
            <p className="mt-3 text-[11px] text-slate-500">لا تُحتسب الطلبات المعلقة أو الملغاة، ولا تُخلط العملات القديمة مع الأوقية.</p>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#11111b] p-5 md:p-6">
            <h2 className="font-bold text-white mb-1">إجراءات سريعة</h2><p className="text-xs text-slate-500 mb-5">إدارة أهم أجزاء المتجر</p>
            <div className="grid gap-3">
              {[
                { href: '/admin/orders', title: 'إدارة الطلبات', detail: 'راجع الطلبات وإثباتات الدفع', icon: ShoppingCart },
                { href: '/admin/games', title: 'إدارة الألعاب', detail: 'تفعيل الألعاب وتحديث بياناتها', icon: Gamepad2 },
                { href: '/admin/packages', title: 'إدارة الباقات', detail: 'تعديل الباقات والأسعار المعتمدة', icon: Package },
                { href: '/admin/payments', title: 'طرق الدفع', detail: 'إدارة وسائل وحسابات الاستلام', icon: Banknote },
                { href: '/admin/customers', title: 'إدارة العملاء', detail: 'راجع سجل العملاء وملخص الطلبات', icon: Users },
              ].map(({ href, title, detail, icon: Icon }) => (
                <Link key={href} href={href} className="group flex items-center gap-3 rounded-xl border border-white/[0.07] bg-white/[0.02] p-3 transition hover:border-violet-400/30 hover:bg-violet-500/[0.05]">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#c6a15b]/10 text-[#d7b86f]"><Icon className="h-5 w-5" /></span>
                  <span className="min-w-0 flex-1"><span className="block text-sm font-bold text-white">{title}</span><span className="block text-xs text-slate-500 mt-1">{detail}</span></span>
                  <ArrowUpLeft className="h-4 w-4 text-slate-500 transition group-hover:text-[#d7b86f]" />
                </Link>
              ))}
            </div>
          </div>
        </section>

        <section className="rounded-2xl border border-white/10 bg-[#11111b] overflow-hidden">
          <div className="flex items-center justify-between gap-3 border-b border-white/10 p-5">
            <div><h2 className="font-bold text-white">أحدث الطلبات</h2><p className="text-xs text-slate-500 mt-1">آخر الطلبات المسجلة في قاعدة البيانات</p></div>
            <Link href="/admin/orders" className="text-xs font-bold text-[#d7b86f] hover:text-white">عرض الكل</Link>
          </div>
          {loading ? <div className="p-8 text-center text-sm text-slate-500">جارٍ تحميل الطلبات…</div> : recentOrders.length === 0 ? <div className="p-10 text-center text-sm text-slate-500">لا توجد طلبات مسجلة حتى الآن.</div> : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[680px] text-sm text-right">
                <thead className="bg-white/[0.025] text-xs text-slate-500"><tr><th className="px-5 py-4">الطلب</th><th className="px-5 py-4">معرّف اللاعب</th><th className="px-5 py-4">اللعبة</th><th className="px-5 py-4">الباقة</th><th className="px-5 py-4">المبلغ</th><th className="px-5 py-4">الحالة</th><th className="px-5 py-4">التاريخ</th></tr></thead>
                <tbody className="divide-y divide-white/[0.06]">
                  {recentOrders.map(order => (
                    <tr key={order.id} className="hover:bg-white/[0.025]">
                      <td className="px-5 py-4 font-mono text-slate-300">#{order.id}</td>
                      <td className="px-5 py-4 font-mono text-xs text-slate-300">{order.customer_identifier || '—'}</td>
                      <td className="px-5 py-4 text-white">{order.games?.name || '—'}</td>
                      <td className="px-5 py-4 text-slate-300">{order.packages?.amount || ''} {order.packages?.name || '—'}</td>
                      <td className="px-5 py-4 font-bold text-slate-200">{Number(order.total_amount).toLocaleString('fr-FR')} {order.currency}</td>
                      <td className="px-5 py-4"><span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${order.status === 'completed' ? 'bg-emerald-500/10 text-emerald-300' : order.status === 'pending' ? 'bg-amber-500/10 text-amber-300' : order.status === 'cancelled' || order.status === 'rejected' ? 'bg-red-500/10 text-red-300' : 'bg-blue-500/10 text-blue-300'}`}>{statusLabel[order.status] || order.status}</span></td>
                      <td className="px-5 py-4 text-xs text-slate-500 whitespace-nowrap">{format(new Date(order.created_at), 'dd/MM/yyyy HH:mm')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
        {lastUpdated && <p className="text-[11px] text-slate-600 text-left">آخر تحديث: {format(lastUpdated, 'dd/MM/yyyy HH:mm')}</p>}
      </div>
    </AdminLayout>
  );
}
