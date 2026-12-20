import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'wouter';
import { useAdminAuth } from '@/hooks/use-admin-auth';
import { AdminLayout } from '@/components/admin-layout';
import { supabase } from '@/lib/supabase';
import { storeConfig } from '@/lib/store-config';
import {
  AlertTriangle, BellRing, CheckCircle2, ClipboardList, Download, Loader2,
  RefreshCw, Search, Target, Trash2,
} from 'lucide-react';

/**
 * Operations center (Spaces-inspired): KPI strip, pending-order reminders,
 * global admin search, CSV report export, decision/event log, and an
 * operational goals/tasks tracker. Tasks persist in localStorage until a
 * shared ops table is approved; everything else reads live Supabase data
 * under admin RLS. Behind storeConfig.features.opsCenter.
 */

type Order = { id: number; status: string; total_amount: number; currency: string; customer_identifier: string | null; whatsapp: string | null; created_at: string };
type Proof = { id: number; order_id: number; status: string; amount: number; reference_id: string | null; created_at: string };
type AuditRow = { id: number; action: string; details: string | null; target_table: string | null; target_id: string | null; created_at: string };
type Task = { id: string; title: string; done: boolean; created_at: string };

const TASK_KEY = 'amir-shop-ops-tasks';
const money = (v: number) => `${Math.round(v).toLocaleString('fr-FR')} أوقية`;
const ageHours = (iso: string) => (Date.now() - new Date(iso).getTime()) / 3_600_000;

function downloadCsv(name: string, rows: Record<string, unknown>[]) {
  if (!rows.length) return;
  const headers = Object.keys(rows[0]);
  const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const csv = [headers.join(','), ...rows.map((r) => headers.map((h) => esc(r[h])).join(','))].join('\n');
  const url = URL.createObjectURL(new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url; a.download = name; a.click();
  URL.revokeObjectURL(url);
}

export default function AdminOps() {
  useAdminAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [proofs, setProofs] = useState<Proof[]>([]);
  const [audit, setAudit] = useState<AuditRow[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [tasks, setTasks] = useState<Task[]>(() => {
    try { return JSON.parse(localStorage.getItem(TASK_KEY) ?? '[]') as Task[]; } catch { return []; }
  });
  const [newTask, setNewTask] = useState('');

  const load = useCallback(async () => {
    setLoading(true); setError('');
    const [o, p, a] = await Promise.all([
      supabase.from('orders').select('id,status,total_amount,currency,customer_identifier,whatsapp,created_at').order('created_at', { ascending: false }).limit(500),
      supabase.from('payment_proofs').select('id,order_id,status,amount,reference_id,created_at').order('created_at', { ascending: false }).limit(500),
      supabase.from('audit_logs').select('id,action,details,target_table,target_id,created_at').order('created_at', { ascending: false }).limit(100),
    ]);
    if (o.error || p.error) setError((o.error ?? p.error)?.message ?? 'خطأ في التحميل');
    setOrders((o.data ?? []) as Order[]);
    setProofs((p.data ?? []) as Proof[]);
    setAudit((a.data ?? []) as AuditRow[]);
    setLoading(false);
  }, []);

  useEffect(() => { void load(); }, [load]);
  useEffect(() => { localStorage.setItem(TASK_KEY, JSON.stringify(tasks)); }, [tasks]);

  const pendingOrders = useMemo(() => orders.filter((o) => ['pending', 'awaiting_payment', 'payment_review'].includes(o.status)), [orders]);
  const staleOrders = useMemo(() => pendingOrders.filter((o) => ageHours(o.created_at) >= 2), [pendingOrders]);
  const pendingProofs = useMemo(() => proofs.filter((p) => p.status === 'pending'), [proofs]);
  const revenue = useMemo(() => orders.filter((o) => ['completed', 'delivered', 'approved'].includes(o.status)).reduce((s, o) => s + Number(o.total_amount || 0), 0), [orders]);

  const results = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return [];
    const hits: { label: string; href: string }[] = [];
    for (const o of orders) {
      if ([o.id, o.customer_identifier, o.whatsapp, o.status].join(' ').toLowerCase().includes(q))
        hits.push({ label: `طلب #${o.id} — ${o.status} — ${money(Number(o.total_amount))}`, href: '/admin/orders' });
    }
    for (const p of proofs) {
      if ([p.id, p.order_id, p.reference_id, p.status].join(' ').toLowerCase().includes(q))
        hits.push({ label: `إثبات دفع #${p.id} لطلب #${p.order_id} — ${p.status}`, href: '/admin/payment-audit' });
    }
    return hits.slice(0, 30);
  }, [search, orders, proofs]);

  if (!storeConfig.features.opsCenter.enabled) {
    return <AdminLayout><div className="p-8 text-center text-muted-foreground">مركز العمليات ستتوفر قريباً</div></AdminLayout>;
  }

  const kpis = [
    { label: 'إجمالي الطلبات', value: orders.length },
    { label: 'طلبات معلقة', value: pendingOrders.length },
    { label: 'إثباتات بانتظار المراجعة', value: pendingProofs.length },
    { label: 'مبيعات مكتملة', value: money(revenue) },
  ];

  return (
    <AdminLayout>
      <div className="p-4 md:p-8 space-y-6 max-w-6xl mx-auto w-full" dir="rtl">
        <header className="flex items-center justify-between gap-3">
          <h1 className="text-2xl font-black flex items-center gap-2"><ClipboardList className="w-6 h-6 text-amber-400" /> مركز العمليات</h1>
          <button onClick={() => void load()} className="flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm hover:bg-muted">
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />} تحديث
          </button>
        </header>
        {error && <p className="rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-sm text-red-300">{error}</p>}

        <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {kpis.map((k) => (
            <div key={k.label} className="rounded-2xl border border-border bg-card p-4">
              <p className="text-xs text-muted-foreground">{k.label}</p>
              <p className="mt-1 text-xl font-black">{k.value}</p>
            </div>
          ))}
        </section>

        {(staleOrders.length > 0 || pendingProofs.length > 0) && (
          <section className="rounded-2xl border border-amber-500/40 bg-amber-500/10 p-4 space-y-2">
            <h2 className="font-bold flex items-center gap-2"><BellRing className="w-5 h-5 text-amber-400" /> تذكيرات معلقة</h2>
            {staleOrders.map((o) => (
              <p key={o.id} className="text-sm flex items-center gap-2"><AlertTriangle className="w-4 h-4 text-amber-400" />
                طلب #{o.id} معلق منذ {Math.floor(ageHours(o.created_at))} ساعة — <Link href="/admin/orders" className="underline">مراجعة</Link></p>
            ))}
            {pendingProofs.length > 0 && (
              <p className="text-sm">{pendingProofs.length} إثبات دفع بانتظار التدقيق — <Link href="/admin/payment-audit" className="underline">فتح تدقيق المدفوعات</Link></p>
            )}
          </section>
        )}

        <section className="rounded-2xl border border-border bg-card p-4 space-y-3">
          <h2 className="font-bold flex items-center gap-2"><Search className="w-5 h-5 text-amber-400" /> بحث شامل في الإدارة</h2>
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="رقم طلب، آيدي لاعب، واتساب، مرجع تحويل…"
            className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm" />
          {results.map((r, i) => <Link key={i} href={r.href} className="block text-sm hover:underline">{r.label}</Link>)}
          {search.trim() && results.length === 0 && <p className="text-sm text-muted-foreground">لا نتائج</p>}
        </section>

        <section className="rounded-2xl border border-border bg-card p-4 space-y-3">
          <h2 className="font-bold flex items-center gap-2"><Download className="w-5 h-5 text-amber-400" /> تقارير قابلة للتصدير</h2>
          <div className="flex flex-wrap gap-2">
            <button onClick={() => downloadCsv('amir-shop-orders.csv', orders as unknown as Record<string, unknown>[])} className="rounded-lg border border-border px-3 py-2 text-sm hover:bg-muted">تصدير الطلبات CSV</button>
            <button onClick={() => downloadCsv('amir-shop-payment-proofs.csv', proofs as unknown as Record<string, unknown>[])} className="rounded-lg border border-border px-3 py-2 text-sm hover:bg-muted">تصدير إثباتات الدفع CSV</button>
            <button onClick={() => downloadCsv('amir-shop-audit-log.csv', audit as unknown as Record<string, unknown>[])} className="rounded-lg border border-border px-3 py-2 text-sm hover:bg-muted">تصدير سجل الأحداث CSV</button>
          </div>
        </section>

        <section className="rounded-2xl border border-border bg-card p-4 space-y-3">
          <h2 className="font-bold flex items-center gap-2"><Target className="w-5 h-5 text-amber-400" /> أهداف ومهام تشغيلية</h2>
          <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (!newTask.trim()) return;
            setTasks((t) => [{ id: crypto.randomUUID(), title: newTask.trim(), done: false, created_at: new Date().toISOString() }, ...t]); setNewTask(''); }}>
            <input value={newTask} onChange={(e) => setNewTask(e.target.value)} placeholder="مهمة تشغيلية جديدة…"
              className="flex-1 rounded-lg border border-border bg-background px-3 py-2 text-sm" />
            <button className="rounded-lg bg-amber-500 px-4 py-2 text-sm font-bold text-black">إضافة</button>
          </form>
          {tasks.length === 0 && <p className="text-sm text-muted-foreground">لا مهام بعد</p>}
          {tasks.map((t) => (
            <div key={t.id} className="flex items-center gap-2 text-sm">
              <button onClick={() => setTasks((all) => all.map((x) => x.id === t.id ? { ...x, done: !x.done } : x))} aria-label="تبديل الإنجاز">
                <CheckCircle2 className={`w-5 h-5 ${t.done ? 'text-emerald-400' : 'text-muted-foreground'}`} />
              </button>
              <span className={t.done ? 'line-through text-muted-foreground' : ''}>{t.title}</span>
              <button onClick={() => setTasks((all) => all.filter((x) => x.id !== t.id))} aria-label="حذف" className="ms-auto text-muted-foreground hover:text-red-400">
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </section>

        <section className="rounded-2xl border border-border bg-card p-4 space-y-2">
          <h2 className="font-bold">سجل القرارات والأحداث</h2>
          {audit.length === 0 && <p className="text-sm text-muted-foreground">لا أحداث مسجلة بعد</p>}
          {audit.slice(0, 30).map((a) => (
            <p key={a.id} className="text-sm border-b border-border/50 pb-2">
              <span className="font-semibold">{a.action}</span>
              {a.target_table && <span className="text-muted-foreground"> — {a.target_table}{a.target_id ? ` #${a.target_id}` : ''}</span>}
              {a.details && <span className="block text-muted-foreground">{a.details}</span>}
              <span className="block text-xs text-muted-foreground">{new Date(a.created_at).toLocaleString('ar')}</span>
            </p>
          ))}
        </section>
      </div>
    </AdminLayout>
  );
}
