import { useEffect, useState } from 'react';
import { Link, useParams } from 'wouter';
import { supabase } from '@/lib/supabase';
import { AlertCircle, ArrowRight, Check, CheckCircle2, Clock3, Copy, Loader2, PackageCheck, RefreshCw, XCircle } from 'lucide-react';
import { toast } from 'sonner';
import { format } from 'date-fns';

type OrderDetailsRecord = {
  id: number;
  user_id: string;
  customer_identifier: string | null;
  product_name_snapshot: string | null;
  product_category_snapshot: string | null;
  product_region_snapshot: string | null;
  product_platform_snapshot: string | null;
  fulfillment_method_snapshot: string | null;
  currency: string;
  total_amount: number;
  quantity: number;
  status: string;
  created_at: string;
  updated_at: string;
  games: { name: string } | null;
  packages: { name: string; amount: string } | null;
};
type DeliveryRecord = { id: number; status: string; delivery_payload: string | null; customer_message: string | null; delivered_at: string | null };
type ProofRecord = {
  id: number;
  status: string;
  created_at: string;
  reference_id: string | null;
  payment_methods: { name: string } | null;
};

const statusText: Record<string, string> = {
  pending: 'بانتظار مراجعة الطلب وإثبات الدفع',
  paid: 'تم تأكيد الدفع',
  processing: 'الطلب قيد التنفيذ',
  completed: 'تم تنفيذ الطلب',
  cancelled: 'تم إلغاء الطلب',
  rejected: 'تم رفض الطلب',
};
const money = (value: number, currency: string) =>
  `${Number(value || 0).toLocaleString('fr-FR')} ${currency || 'MRU'}`;

export default function OrderDetails() {
  const { id } = useParams<{ id: string }>();
  const [order, setOrder] = useState<OrderDetailsRecord | null>(null);
  const [proofs, setProofs] = useState<ProofRecord[]>([]);
  const [delivery, setDelivery] = useState<DeliveryRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [copiedDelivery, setCopiedDelivery] = useState(false);

  const load = async () => {
    setRefreshing(true);
    setError('');
    try {
      const parsedId = Number(id);
      if (!Number.isSafeInteger(parsedId) || parsedId <= 0) throw new Error('رقم الطلب غير صالح.');
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      if (authError) throw authError;
      if (!user) {
        setOrder(null);
        setProofs([]);
        setDelivery(null);
        setError('سجّل الدخول لعرض تفاصيل طلبك.');
        return;
      }
      // Always scope the lookup by both order ID and authenticated owner.
      const { data, error: orderError } = await supabase
        .from('orders')
        .select('id,user_id,customer_identifier,product_name_snapshot,product_category_snapshot,product_region_snapshot,product_platform_snapshot,fulfillment_method_snapshot,currency,total_amount,quantity,status,created_at,updated_at,games(name),packages(name,amount)')
        .eq('id', parsedId)
        .eq('user_id', user.id)
        .maybeSingle();
      if (orderError) throw orderError;
      if (!data) {
        setOrder(null);
        setProofs([]);
        setDelivery(null);
        setError('لم يتم العثور على هذا الطلب ضمن حسابك.');
        return;
      }
      setOrder(data as unknown as OrderDetailsRecord);
      const { data: proofData, error: proofError } = await supabase
        .from('payment_proofs')
        .select('id,status,created_at,reference_id,payment_methods(name)')
        .eq('order_id', parsedId)
        .order('created_at', { ascending: false });
      if (proofError) throw proofError;
      setProofs((proofData || []) as unknown as ProofRecord[]);
      const { data: deliveryData, error: deliveryError } = await supabase
        .from('order_deliveries')
        .select('id,status,delivery_payload,customer_message,delivered_at')
        .eq('order_id', parsedId)
        .eq('status', 'delivered')
        .maybeSingle();
      if (deliveryError) {
        console.warn('Delivery details are not available yet:', deliveryError.message);
        setDelivery(null);
      } else {
        setDelivery((deliveryData || null) as DeliveryRecord | null);
      }
    } catch (cause) {
      console.error('Could not load order details:', cause);
      setError(cause instanceof Error ? cause.message : 'تعذر تحميل تفاصيل الطلب الآن.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => { void load(); }, [id]);

  const terminal = order?.status === 'cancelled' || order?.status === 'rejected';
  const copyDelivery = async () => {
    if (!delivery?.delivery_payload) return;
    try {
      await navigator.clipboard.writeText(delivery.delivery_payload);
      setCopiedDelivery(true);
      toast.success('تم نسخ الأكواد الرقمية');
      window.setTimeout(() => setCopiedDelivery(false), 1800);
    } catch {
      toast.error('تعذر نسخ الأكواد. يمكنك تحديدها ونسخها يدويًا.');
    }
  };
  const steps = [
    { key: 'pending', label: 'تم استلام الطلب', description: 'وصل طلبك إلى المتجر.' },
    { key: 'paid', label: 'تم تأكيد الدفع', description: 'تمت مراجعة إثبات التحويل وقبوله.' },
    { key: 'processing', label: 'قيد التنفيذ', description: 'يجري العمل على تنفيذ طلبك.' },
    { key: 'completed', label: 'مكتمل', description: 'تم تنفيذ طلبك.' },
  ];
  const activeStep = order?.status === 'completed' ? 3 : order?.status === 'processing' ? 2 : order?.status === 'paid' ? 1 : 0;

  return (
    <main dir="rtl" className="mx-auto w-full max-w-4xl flex-1 px-4 py-10">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="mb-2 text-xs tracking-[.2em] text-[#d7b86f]">AMIR SHOP • ORDER DETAILS</p>
          <h1 className="text-3xl font-black text-white">تفاصيل الطلب {id ? `#${id}` : ''}</h1>
        </div>
        <Link href="/orders" className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-card px-4 py-2.5 text-sm font-semibold text-white"><ArrowRight className="h-4 w-4" /> طلباتي</Link>
      </div>

      {loading && <div className="flex justify-center py-16"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>}
      {!loading && error && (
        <div role="alert" className="rounded-2xl border border-amber-500/20 bg-amber-500/10 p-6 text-amber-100">
          <div className="flex items-center gap-2"><AlertCircle className="h-5 w-5" />{error}</div>
          {error.includes('سجّل الدخول') ? <Link href="/account" className="mt-4 inline-block rounded-lg bg-primary px-4 py-2 font-bold text-white">تسجيل الدخول</Link> : (
            <button onClick={() => void load()} disabled={refreshing} className="mt-4 inline-flex items-center gap-2 rounded-lg border border-white/15 px-4 py-2 text-sm disabled:opacity-50"><RefreshCw className="h-4 w-4" /> إعادة المحاولة</button>
          )}
        </div>
      )}

      {!loading && order && (
        <>
          <section className="mb-5 rounded-2xl border border-white/10 bg-card p-5 sm:p-7">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <div><p className="text-sm text-muted-foreground">حالة الطلب الحالية</p><p className="mt-1 text-lg font-bold text-white">{statusText[order.status] || order.status}</p></div>
              <span className={`rounded-xl border px-3 py-2 text-sm font-bold ${order.status === 'completed' ? 'border-green-500/20 bg-green-500/10 text-green-300' : terminal ? 'border-red-500/20 bg-red-500/10 text-red-300' : order.status === 'processing' || order.status === 'paid' ? 'border-[#c6a15b]/20 bg-blue-500/10 text-[#d7b86f]' : 'border-amber-500/20 bg-amber-500/10 text-amber-200'}`}>{statusText[order.status] || order.status}</span>
            </div>
            {terminal ? (
              <div className="rounded-xl border border-red-500/20 bg-red-500/5 p-4 text-sm text-red-200"><XCircle className="mb-2 h-5 w-5" />هذا الطلب في حالة نهائية. إذا كنت تحتاج توضيحًا، تواصل مع دعم المتجر واذكر رقم الطلب.</div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {steps.map((step, index) => {
                  const done = index < activeStep || order.status === 'completed' && index === 3;
                  const current = index === activeStep && order.status !== 'completed';
                  return <div key={step.key} className={`rounded-xl border p-4 ${done ? 'border-emerald-500/25 bg-emerald-500/5' : current ? 'border-[#c6a15b]/30 bg-[#c6a15b]/[.05]' : 'border-white/10 bg-black/10'}`}>
                    {done || order.status === 'completed' && index === 3 ? <CheckCircle2 className="mb-3 h-5 w-5 text-emerald-300" /> : current ? <Clock3 className="mb-3 h-5 w-5 text-[#d7b86f]" /> : <PackageCheck className="mb-3 h-5 w-5 text-[#95886e]" />}
                    <p className="font-bold text-white">{step.label}</p><p className="mt-1 text-xs leading-5 text-muted-foreground">{step.description}</p>
                  </div>;
                })}
              </div>
            )}
          </section>

          <section className="mb-5 grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-white/10 bg-card p-5">
              <h2 className="mb-4 font-bold text-white">ملخص الطلب</h2>
              <dl className="space-y-3 text-sm">
                <div className="flex justify-between gap-3"><dt className="text-muted-foreground">رقم الطلب</dt><dd className="font-mono text-white">#{order.id}</dd></div>
                <div className="flex justify-between gap-3"><dt className="text-muted-foreground">المنتج</dt><dd className="text-left text-white">{order.product_name_snapshot || order.games?.name || '—'}</dd></div>
                {order.packages && <div className="flex justify-between gap-3"><dt className="text-muted-foreground">الباقة</dt><dd className="text-left text-white">{order.packages.amount} {order.packages.name}</dd></div>}
                {order.product_category_snapshot && <div className="flex justify-between gap-3"><dt className="text-muted-foreground">التصنيف / المنطقة</dt><dd className="text-left text-white">{order.product_category_snapshot}{order.product_region_snapshot ? ` • ${order.product_region_snapshot}` : ''}</dd></div>}
                {order.product_platform_snapshot && <div className="flex justify-between gap-3"><dt className="text-muted-foreground">المنصة</dt><dd className="text-left text-white">{order.product_platform_snapshot}</dd></div>}
                {order.fulfillment_method_snapshot && <div className="flex justify-between gap-3"><dt className="text-muted-foreground">طريقة التنفيذ</dt><dd className="text-left text-white">{order.fulfillment_method_snapshot}</dd></div>}
                {order.customer_identifier && <div className="flex justify-between gap-3"><dt className="text-muted-foreground">معرّف العميل</dt><dd className="font-mono text-white">{order.customer_identifier}</dd></div>}
                <div className="flex justify-between gap-3"><dt className="text-muted-foreground">الكمية</dt><dd className="text-white">{order.quantity}</dd></div>
                <div className="flex justify-between gap-3 border-t border-white/10 pt-3"><dt className="font-bold text-white">الإجمالي</dt><dd className="font-black text-[#d7b86f]">{money(order.total_amount, order.currency)}</dd></div>
              </dl>
            </div>
            <div className="rounded-2xl border border-white/10 bg-card p-5">
              <h2 className="mb-4 font-bold text-white">التواريخ</h2>
              <dl className="space-y-3 text-sm">
                <div className="flex justify-between gap-3"><dt className="text-muted-foreground">تاريخ الإنشاء</dt><dd className="text-white">{format(new Date(order.created_at), 'dd/MM/yyyy HH:mm')}</dd></div>
                <div className="flex justify-between gap-3"><dt className="text-muted-foreground">آخر تحديث</dt><dd className="text-white">{format(new Date(order.updated_at), 'dd/MM/yyyy HH:mm')}</dd></div>
              </dl>
              <div className="mt-5 rounded-xl border border-white/10 bg-black/10 p-3 text-xs leading-6 text-muted-foreground">تتحدث حالة الطلب عند مراجعة فريق المتجر. قد تحتاج إلى تحديث الصفحة لرؤية آخر حالة.</div>
            </div>
          </section>

          {delivery && (
            <section className="mb-5 rounded-2xl border border-emerald-400/20 bg-emerald-400/[0.04] p-5">
              <div className="mb-4 flex items-center gap-2"><CheckCircle2 className="h-5 w-5 text-emerald-300" /><h2 className="font-bold text-white">تفاصيل التسليم</h2></div>
              {delivery.customer_message && <p className="mb-4 whitespace-pre-wrap text-sm leading-7 text-[#d4c6a9]">{delivery.customer_message}</p>}
              {delivery.delivery_payload && <div className="rounded-xl border border-[#c6a15b]/20 bg-black/30 p-4"><div className="mb-3 flex flex-wrap items-center justify-between gap-2"><p className="text-xs font-semibold text-[#d7b86f]">أكوادك الرقمية</p><button onClick={() => void copyDelivery()} className="inline-flex items-center gap-2 rounded-lg border border-[#c6a15b]/25 bg-[#c6a15b]/[.08] px-3 py-2 text-xs font-bold text-[#e0c27b] transition hover:bg-[#c6a15b]/[.14]">{copiedDelivery ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}{copiedDelivery ? 'تم النسخ' : 'نسخ الأكواد'}</button></div><pre dir="auto" className="overflow-x-auto whitespace-pre-wrap break-words rounded-lg bg-[#080807] p-3 font-mono text-sm leading-7 text-[#f4ead6] select-all">{delivery.delivery_payload}</pre></div>}
              {delivery.delivered_at && <p className="mt-3 text-xs text-[#a99b7e]">تاريخ التسليم: {format(new Date(delivery.delivered_at), 'dd/MM/yyyy HH:mm')}</p>}
            </section>
          )}

          <section className="rounded-2xl border border-white/10 bg-card p-5">
            <h2 className="mb-4 font-bold text-white">إثبات الدفع</h2>
            {proofs.length === 0 ? <p className="text-sm text-muted-foreground">لا يوجد إثبات دفع مسجل لهذا الطلب.</p> : (
              <div className="space-y-3">{proofs.map(proof => <div key={proof.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 p-4">
                <div><p className="font-semibold text-white">{proof.payment_methods?.name || 'طريقة الدفع'}</p><p className="mt-1 text-xs text-muted-foreground">أُرسل في {format(new Date(proof.created_at), 'dd/MM/yyyy HH:mm')}</p>{proof.reference_id && <p className="mt-1 text-xs text-muted-foreground">المرجع: <span className="font-mono">{proof.reference_id}</span></p>}</div>
                <span className={`rounded-lg px-3 py-1.5 text-xs font-bold ${proof.status === 'approved' ? 'bg-emerald-500/10 text-emerald-300' : proof.status === 'rejected' ? 'bg-red-500/10 text-red-300' : 'bg-amber-500/10 text-amber-200'}`}>{proof.status === 'approved' ? 'مقبول' : proof.status === 'rejected' ? 'مرفوض' : 'قيد المراجعة'}</span>
              </div>)}</div>
            )}
            <p className="mt-4 text-xs leading-6 text-muted-foreground">لا نعرض ملف إثبات التحويل مباشرة داخل صفحة الطلب حفاظًا على خصوصية المستندات.</p>
          </section>
        </>
      )}
    </main>
  );
}
