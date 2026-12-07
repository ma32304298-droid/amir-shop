import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAdminAuth } from '@/hooks/use-admin-auth';
import { AdminLayout } from '@/components/admin-layout';
import { supabase } from '@/lib/supabase';
import { Loader2, X, Save, ImageIcon, ExternalLink, CheckCircle2, XCircle, Clock, Search, ChevronRight, ChevronLeft, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';
import { format } from 'date-fns';

type Order = {
  id: number;
  user_id: string;
  game_id: number | null;
  package_id: number | null;
  catalog_product_id: number | null;
  product_name_snapshot: string | null;
  product_category_snapshot: string | null;
  product_brand_snapshot: string | null;
  product_source_price_usd_snapshot: number | null;
  product_region_snapshot: string | null;
  product_platform_snapshot: string | null;
  fulfillment_method_snapshot: string | null;
  customer_identifier: string | null;
  whatsapp: string | null;
  currency: string;
  total_amount: number;
  quantity: number;
  status: string;
  notes: string | null;
  created_at: string;
  updated_at: string;
  games?: { name: string } | null;
  packages?: { name: string; amount: string | null; price: number | null } | null;
};
type PaymentProof = { id: number; order_id: number; proof_url: string; signed_url?: string; status: string; created_at: string };
type DeliveryRecord = { id: number; order_id: number; status: string; delivery_payload: string | null; customer_message: string | null; delivered_at: string | null };

const orderStatusLabels: Record<string, string> = { pending: 'قيد مراجعة الدفع', paid: 'تم تأكيد الدفع', processing: 'قيد التنفيذ', completed: 'مكتمل', cancelled: 'ملغي', rejected: 'مرفوض' };

export default function AdminOrders() {
  const { t } = useTranslation();
  useAdminAuth();

  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 12;
  const filteredOrders = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    return orders.filter(order => {
      const matchesStatus = filterStatus === 'all' || order.status === filterStatus;
      const matchesSearch = !term || [String(order.id), order.customer_identifier || '', order.whatsapp || '', order.games?.name || order.product_name_snapshot || '', order.packages?.name || '', order.status || ''].some(value => String(value).toLowerCase().includes(term));
      return matchesStatus && matchesSearch;
    });
  }, [orders, searchTerm, filterStatus]);
  const pageCount = Math.max(1, Math.ceil(filteredOrders.length / PAGE_SIZE));
  const visibleOrders = filteredOrders.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const orderCounts = useMemo(() => ({ total: orders.length, pending: orders.filter(order => order.status === 'pending').length, paid: orders.filter(order => order.status === 'paid').length, processing: orders.filter(order => order.status === 'processing').length, completed: orders.filter(order => order.status === 'completed').length }), [orders]);

  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [updateStatus, setUpdateStatus] = useState('');
  const [updateNotes, setUpdateNotes] = useState('');
  const [savingStatus, setSavingStatus] = useState(false);

  const [orderProofs, setOrderProofs] = useState<PaymentProof[]>([]);
  const [loadingProofs, setLoadingProofs] = useState(false);
  const [updatingProofId, setUpdatingProofId] = useState<number | null>(null);
  const [delivery, setDelivery] = useState<DeliveryRecord | null>(null);
  const [deliveryPayload, setDeliveryPayload] = useState('');
  const [customerMessage, setCustomerMessage] = useState('');
  const [deliveryStatus, setDeliveryStatus] = useState<'draft' | 'delivered'>('draft');
  const [loadingDelivery, setLoadingDelivery] = useState(false);
  const [savingDelivery, setSavingDelivery] = useState(false);

  const fetchOrders = async () => {
    setLoading(true);
    try {
      const collected: Order[] = [];
      const batchSize = 1000;
      for (let offset = 0; offset < 5000; offset += batchSize) {
        let query = supabase
          .from('orders')
          .select(`*, games(name), packages(name, amount, price)`)
          .order('created_at', { ascending: false });
        const { data, error } = await query.range(offset, offset + batchSize - 1);
        if (error) throw error;
        const batch = (data || []) as Order[];
        collected.push(...batch);
        if (batch.length < batchSize) break;
      }
      setOrders(collected);
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, [filterStatus]);

  useEffect(() => { setPage(1); }, [searchTerm, filterStatus]);

  const openOrderModal = async (order: Order) => {
    setSelectedOrder(order);
    setUpdateStatus(order.status);
    setUpdateNotes(order.notes || '');
    setOrderProofs([]);
    setDelivery(null);
    setDeliveryPayload('');
    setCustomerMessage('');
    setDeliveryStatus('draft');
    setIsModalOpen(true);

    // Fetch payment proofs for this order
    setLoadingProofs(true);
    try {
      const { data, error } = await supabase
        .from('payment_proofs')
        .select('*')
        .eq('order_id', order.id)
        .order('created_at', { ascending: false });
      if (error) throw error;
      if (data) {
        const withUrls = await Promise.all((data as PaymentProof[]).map(async proof => {
          const { data: signed } = await supabase.storage.from('payment-proofs').createSignedUrl(proof.proof_url, 60 * 30);
          return { ...proof, signed_url: signed?.signedUrl };
        }));
        setOrderProofs(withUrls);
      }
      if (order.catalog_product_id) {
        setLoadingDelivery(true);
        const { data: deliveryData, error: deliveryError } = await supabase
          .from('order_deliveries')
          .select('*')
          .eq('order_id', order.id)
          .maybeSingle();
        if (deliveryError) throw deliveryError;
        const record = (deliveryData || null) as DeliveryRecord | null;
        setDelivery(record);
        setDeliveryPayload(record?.delivery_payload || '');
        setCustomerMessage(record?.customer_message || '');
        setDeliveryStatus(record?.status === 'delivered' ? 'delivered' : 'draft');
      }
    } catch (err: any) {
      console.error('Could not load order operations:', err.message);
    } finally {
      setLoadingProofs(false);
      setLoadingDelivery(false);
    }
  };

  const handleUpdateProofStatus = async (proofId: number, newStatus: string) => {
    setUpdatingProofId(proofId);
    try {
      const { error } = await supabase
        .from('payment_proofs')
        .update({ status: newStatus, updated_at: new Date().toISOString() })
        .eq('id', proofId);
      if (error) throw error;
      setOrderProofs(prev => prev.map(p => p.id === proofId ? { ...p, status: newStatus } : p));
      const resultingOrderStatus = newStatus === 'approved' ? 'paid' : newStatus === 'rejected' ? 'rejected' : null;
      if (resultingOrderStatus && selectedOrder) setSelectedOrder(prev => prev ? { ...prev, status: resultingOrderStatus } : prev);
      if (newStatus === 'approved' && selectedOrder?.fulfillment_method_snapshot === 'digital_code') {
        const { error: fulfillmentError } = await supabase.rpc('admin_fulfill_digital_code_order', { p_order_id: selectedOrder.id });
        if (fulfillmentError) {
          toast.warning('تم اعتماد الدفع، لكن تعذر التسليم التلقائي. تحقق من مخزون الأكواد ثم أعد المحاولة من صفحة المخزون.');
        } else {
          toast.success('تم اعتماد الدفع وتسليم الأكواد الرقمية تلقائيًا');
        }
      } else {
        toast.success(newStatus === 'approved' ? 'تم اعتماد إثبات الدفع' : newStatus === 'rejected' ? 'تم رفض إثبات الدفع' : 'تم تحديث إثبات الدفع');
      }
      await fetchOrders();
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setUpdatingProofId(null);
    }
  };

  const handleUpdateStatus = async () => {
    if (!selectedOrder) return;
    setSavingStatus(true);
    try {
      const { error } = await supabase
        .from('orders')
        .update({ status: updateStatus as any, notes: updateNotes, updated_at: new Date().toISOString() })
        .eq('id', selectedOrder.id);
        
      if (error) throw error;
      toast.success('Order updated');
      setIsModalOpen(false);
      fetchOrders();
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setSavingStatus(false);
    }
  };

  const handleSaveDelivery = async () => {
    if (!selectedOrder?.catalog_product_id) return;
    if (deliveryStatus === 'delivered' && delivery?.status !== 'delivered'
      && !['paid', 'processing'].includes(selectedOrder.status)) {
      toast.error('لا يمكن تسليم المنتج قبل اعتماد الدفع');
      return;
    }
    if (deliveryStatus === 'delivered' && !deliveryPayload.trim() && !customerMessage.trim()) {
      toast.error('أدخل كود التسليم أو رسالة توضح تنفيذ الخدمة');
      return;
    }
    setSavingDelivery(true);
    try {
      const payload = {
        delivery_payload: deliveryPayload.trim() || null,
        customer_message: customerMessage.trim() || null,
        status: deliveryStatus,
        updated_at: new Date().toISOString(),
      };
      const result = delivery
        ? await supabase.from('order_deliveries').update(payload).eq('id', delivery.id).select('*').single()
        : await supabase.from('order_deliveries').insert({ ...payload, order_id: selectedOrder.id }).select('*').single();
      if (result.error) throw result.error;
      setDelivery(result.data as DeliveryRecord);
      if (deliveryStatus === 'delivered') {
        setSelectedOrder(previous => previous ? { ...previous, status: 'completed' } : previous);
        setUpdateStatus('completed');
      }
      toast.success(deliveryStatus === 'delivered' ? 'تم حفظ التسليم وإكمال الطلب' : 'تم حفظ مسودة التسليم');
      await fetchOrders();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'تعذر حفظ بيانات التسليم');
    } finally {
      setSavingDelivery(false);
    }
  };

  return (
    <AdminLayout>
      <div className="flex flex-col gap-6" dir="rtl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div><p className="mb-2 text-xs tracking-[.2em] text-[#d7b86f]">AMIR SHOP • ORDER OPERATIONS</p><h1 className="text-2xl font-black text-white md:text-3xl">إدارة الطلبات</h1><p className="mt-2 text-sm text-[#a99b7e]">راجع أحدث 5,000 طلب كحد أقصى، وإثباتات الدفع، وحالة التنفيذ من مكان واحد.</p></div>
          
          <div className="flex flex-wrap items-center gap-2 bg-card border border-white/10 rounded-lg p-1">
            {['all', 'pending', 'paid', 'processing', 'completed', 'rejected', 'cancelled'].map(status => (
              <button
                key={status}
                onClick={() => setFilterStatus(status)}
                className={`px-4 py-1.5 rounded-md text-sm font-medium transition-colors ${
                  filterStatus === status 
                    ? 'bg-primary text-white shadow-lg glow-primary' 
                    : 'text-muted-foreground hover:text-white hover:bg-white/5'
                }`}
              >
                {status === 'all' ? 'الكل' : orderStatusLabels[status]}
              </button>
            ))}
          </div>
        </div>

        <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">{[{label:'كل الطلبات',value:orderCounts.total,style:'text-white'},{label:'بانتظار الدفع',value:orderCounts.pending,style:'text-amber-300'},{label:'مدفوعة',value:orderCounts.paid,style:'text-[#d7b86f]'},{label:'قيد التنفيذ',value:orderCounts.processing,style:'text-[#d7b86f]'},{label:'مكتملة',value:orderCounts.completed,style:'text-emerald-300'}].map(card => <div key={card.label} className="rounded-2xl border border-white/10 bg-[#11100c] p-4"><p className="text-xs text-[#a99b7e]">{card.label}</p><p className={`mt-2 text-2xl font-black ${card.style}`}>{loading ? '—' : card.value}</p></div>)}</section>

        <div className="bg-card border border-white/10 rounded-2xl overflow-hidden shadow-xl">
          <div className="flex flex-col gap-3 border-b border-white/10 p-4 sm:flex-row sm:items-center sm:justify-between"><div><h2 className="font-bold text-white">سجل الطلبات</h2><p className="mt-1 text-xs text-[#95886e]">{filteredOrders.length} طلب مطابق</p></div><div className="flex items-center gap-2"><label className="flex min-w-0 flex-1 items-center gap-2 rounded-xl border border-white/10 bg-black/20 px-3 py-2.5 sm:w-72"><Search className="h-4 w-4 shrink-0 text-[#95886e]"/><input value={searchTerm} onChange={event => setSearchTerm(event.target.value)} placeholder="ابحث برقم الطلب أو اللاعب..." className="w-full bg-transparent text-sm text-white outline-none placeholder:text-[#756b57]"/></label><button onClick={() => fetchOrders()} disabled={loading} aria-label="تحديث الطلبات" className="rounded-xl border border-white/10 p-2.5 text-slate-300 hover:bg-white/5 disabled:opacity-40"><RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`}/></button></div></div>
          {loading ? (
            <div className="p-12 flex justify-center"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-sm text-right">
                <thead className="bg-white/5 text-muted-foreground uppercase text-xs">
                  <tr>
                    <th className="px-6 py-4">{t('admin.orders.columns.id')}</th>
                    <th className="px-6 py-4">Player / WhatsApp</th>
                    <th className="px-6 py-4">Details</th>
                    <th className="px-6 py-4">Currency</th>
                    <th className="px-6 py-4">{t('admin.orders.columns.date')}</th>
                    <th className="px-6 py-4">{t('admin.orders.columns.status')}</th>
                    <th className="px-6 py-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {visibleOrders.map((order) => (
                    <tr key={order.id} className="hover:bg-white/[0.02]">
                      <td className="px-6 py-4 font-mono text-white/70">#{order.id}</td>
                      <td className="px-6 py-4">
                        <div className="font-mono text-white text-xs">{order.customer_identifier}</div>
                        {order.whatsapp && <div className="text-xs text-muted-foreground mt-0.5">📱 {order.whatsapp}</div>}
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-white font-medium">{order.product_name_snapshot || order.games?.name || '—'}</div>
                        {order.packages && <div className="text-secondary font-mono text-xs mt-1 bg-secondary/10 inline-block px-1.5 rounded">{order.packages.amount} {order.packages.name}</div>}
                        {order.product_category_snapshot && <div className="mt-1 text-xs text-[#95886e]">{order.product_category_snapshot}{order.product_region_snapshot ? ` • ${order.product_region_snapshot}` : ''}</div>}
                      </td>
                      <td className="px-6 py-4 text-white/80">{order.currency}</td>
                      <td className="px-6 py-4 text-muted-foreground text-xs whitespace-nowrap">
                        {format(new Date(order.created_at), 'MMM dd, HH:mm')}
                      </td>
                      <td className="px-6 py-4">
                        <span className={`inline-block px-2 py-1 rounded text-xs font-medium ${
                          order.status === 'pending' ? 'bg-amber-500/20 text-amber-500' :
                          order.status === 'completed' ? 'bg-green-500/20 text-green-500' :
                          order.status === 'cancelled' || order.status === 'rejected' ? 'bg-red-500/20 text-red-500' :
                          order.status === 'paid' ? 'bg-violet-500/20 text-[#d7b86f]' :
                          'bg-blue-500/20 text-blue-500'
                        }`}>
                          {order.status}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <button 
                          onClick={() => openOrderModal(order)}
                          className="px-3 py-1.5 bg-white/5 hover:bg-white/10 text-white rounded transition-colors text-xs font-medium border border-white/10"
                        >
                          Manage
                        </button>
                      </td>
                    </tr>
                  ))}
                  {filteredOrders.length === 0 && (
                    <tr><td colSpan={7} className="px-6 py-8 text-center text-muted-foreground">لا توجد طلبات مطابقة.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
          {!loading && <div className="flex items-center justify-between gap-3 border-t border-white/10 px-4 py-3"><span className="text-xs text-[#95886e]">{filteredOrders.length.toLocaleString('fr-FR')} طلب</span><div className="flex items-center gap-2"><button aria-label="الصفحة السابقة" disabled={page <= 1} onClick={() => setPage(value => Math.max(1, value - 1))} className="rounded-lg border border-white/10 p-2 text-slate-300 disabled:opacity-30"><ChevronRight className="h-4 w-4"/></button><span className="min-w-20 text-center text-xs text-[#a99b7e]">صفحة {page} من {pageCount}</span><button aria-label="الصفحة التالية" disabled={page >= pageCount} onClick={() => setPage(value => Math.min(pageCount, value + 1))} className="rounded-lg border border-white/10 p-2 text-slate-300 disabled:opacity-30"><ChevronLeft className="h-4 w-4"/></button></div></div>}
        </div>
      </div>

      {isModalOpen && selectedOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm">
          <div className="bg-card border border-white/10 rounded-2xl w-full max-w-lg flex flex-col shadow-2xl">
            <div className="flex items-center justify-between p-6 border-b border-white/10">
              <div>
                <h2 className="text-xl font-bold text-white">Order #{selectedOrder.id}</h2>
                <div className="text-sm text-muted-foreground">{format(new Date(selectedOrder.created_at), 'PPP p')}</div>
              </div>
              <button onClick={() => setIsModalOpen(false)} className="p-2 hover:bg-white/10 rounded-lg text-muted-foreground transition-colors"><X className="w-5 h-5" /></button>
            </div>
            
            <div className="p-6 flex flex-col gap-5">
              {/* Player Info */}
              <div className="p-4 rounded-xl bg-white/5 border border-white/10">
                <h3 className="font-medium text-white/50 mb-3 text-xs uppercase tracking-wider">Player Info</h3>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between"><span className="text-muted-foreground">بيانات العميل:</span> <span className="font-mono text-white">{selectedOrder.customer_identifier}</span></div>
                  {selectedOrder.whatsapp && (
                    <div className="flex justify-between"><span className="text-muted-foreground">WhatsApp:</span> <span className="text-white">{selectedOrder.whatsapp}</span></div>
                  )}
                </div>
              </div>

              {/* Package Info */}
              <div className="p-4 rounded-xl bg-white/5 border border-white/10">
                <h3 className="font-medium text-white/50 mb-3 text-xs uppercase tracking-wider">Package</h3>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between"><span className="text-muted-foreground">Product:</span> <span className="text-white font-medium">{selectedOrder.product_name_snapshot || selectedOrder.games?.name || '—'}</span></div>
                  {selectedOrder.packages && <div className="flex justify-between"><span className="text-muted-foreground">Package:</span> <span className="text-secondary font-bold bg-secondary/10 px-2 rounded">{selectedOrder.packages.amount} {selectedOrder.packages.name}</span></div>}
                  {selectedOrder.product_category_snapshot && <div className="flex justify-between"><span className="text-muted-foreground">Category / region:</span> <span className="text-white">{selectedOrder.product_category_snapshot}{selectedOrder.product_region_snapshot ? ` / ${selectedOrder.product_region_snapshot}` : ''}</span></div>}
                  {selectedOrder.product_platform_snapshot && <div className="flex justify-between"><span className="text-muted-foreground">Platform:</span> <span className="text-white">{selectedOrder.product_platform_snapshot}</span></div>}
                  {selectedOrder.fulfillment_method_snapshot && <div className="flex justify-between"><span className="text-muted-foreground">Fulfillment:</span> <span className="text-white">{selectedOrder.fulfillment_method_snapshot}</span></div>}
                  <div className="flex justify-between"><span className="text-muted-foreground">Price:</span> <span className="text-white font-bold">{selectedOrder.total_amount?.toLocaleString('fr-FR')} {selectedOrder.currency}</span></div>
                </div>
              </div>

              {/* Payment Proof */}
              <div className="p-4 rounded-xl bg-white/5 border border-white/10">
                <h3 className="font-medium text-white/50 mb-3 text-xs uppercase tracking-wider">Payment Proof</h3>
                {loadingProofs ? (
                  <div className="flex items-center gap-2 text-muted-foreground text-sm">
                    <Loader2 className="w-4 h-4 animate-spin" /> Loading...
                  </div>
                ) : orderProofs.length === 0 ? (
                  <div className="flex items-center gap-2 text-muted-foreground text-sm">
                    <ImageIcon className="w-4 h-4" /> No proof uploaded yet
                  </div>
                ) : (
                  <div className="flex flex-col gap-4">
                    {orderProofs.map((proof) => (
                      <div key={proof.id} className="flex flex-col gap-3">
                        <a href={proof.signed_url || '#'} target="_blank" rel="noopener noreferrer" className="block rounded-lg overflow-hidden border border-white/10 hover:border-primary/50 transition-colors group relative">
                          <img
                            src={proof.signed_url || ''}
                            alt="Payment proof"
                            className="w-full max-h-48 object-contain bg-black/40"
                            onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = 'none'; }}
                          />
                          <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity bg-black/40">
                            <ExternalLink className="w-6 h-6 text-white" />
                          </div>
                        </a>
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs text-muted-foreground">{format(new Date(proof.created_at), 'MMM dd, HH:mm')}</span>
                          <div className="flex items-center gap-2">
                            <span className={`text-xs px-2 py-1 rounded font-medium ${
                              proof.status === 'approved' ? 'bg-green-500/20 text-green-400' :
                              proof.status === 'rejected' ? 'bg-red-500/20 text-red-400' :
                              'bg-amber-500/20 text-amber-400'
                            }`}>
                              {proof.status}
                            </span>
                            <button
                              onClick={() => handleUpdateProofStatus(proof.id, 'approved')}
                              disabled={proof.status === 'approved' || updatingProofId === proof.id}
                              title="Approve"
                              className="p-1.5 rounded-lg bg-green-500/10 text-green-500 hover:bg-green-500/20 transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                            >
                              {updatingProofId === proof.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
                            </button>
                            <button
                              onClick={() => handleUpdateProofStatus(proof.id, 'rejected')}
                              disabled={proof.status === 'rejected' || updatingProofId === proof.id}
                              title="Reject"
                              className="p-1.5 rounded-lg bg-red-500/10 text-red-500 hover:bg-red-500/20 transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                            >
                              <XCircle className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {selectedOrder.catalog_product_id && (
                <div className="rounded-xl border border-cyan-400/20 bg-cyan-400/[0.04] p-4">
                  <h3 className="mb-3 text-xs font-medium uppercase tracking-wider text-cyan-200">التسليم الرقمي</h3>
                  {loadingDelivery ? (
                    <div className="flex items-center gap-2 text-sm text-[#a99b7e]"><Loader2 className="h-4 w-4 animate-spin" /> تحميل بيانات التسليم...</div>
                  ) : (
                    <div className="flex flex-col gap-3">
                      <div className="text-xs leading-5 text-[#a99b7e]">
                        {delivery?.status === 'delivered'
                          ? 'تم التسليم في ' + (delivery.delivered_at ? format(new Date(delivery.delivered_at), 'dd/MM/yyyy HH:mm') : '—')
                          : 'يمكن حفظ مسودة داخلية، ولا تظهر بيانات التسليم للعميل حتى اعتماد التسليم.'}
                      </div>
                      <label className="flex flex-col gap-2 text-sm text-slate-200">كود أو بيانات التسليم
                        <textarea rows={4} value={deliveryPayload} onChange={event => setDeliveryPayload(event.target.value)} className="w-full rounded-lg border border-white/10 bg-black/20 px-3 py-2 text-white outline-none focus:border-cyan-400" placeholder="أدخل الكود الرقمي أو بيانات الاشتراك هنا..." />
                      </label>
                      <label className="flex flex-col gap-2 text-sm text-slate-200">رسالة تظهر للعميل
                        <textarea rows={2} value={customerMessage} onChange={event => setCustomerMessage(event.target.value)} className="w-full rounded-lg border border-white/10 bg-black/20 px-3 py-2 text-white outline-none focus:border-cyan-400" placeholder="مثال: تم تنفيذ الشحن بنجاح." />
                      </label>
                      <label className="flex flex-col gap-2 text-sm text-slate-200">حالة التسليم
                        <select value={deliveryStatus} onChange={event => setDeliveryStatus(event.target.value as 'draft' | 'delivered')} className="w-full rounded-lg border border-white/10 bg-background px-3 py-2.5 text-white">
                          <option value="draft" disabled={delivery?.status === "delivered"}>مسودة — لا تظهر للعميل</option>
                          <option value="delivered" disabled={!['paid', 'processing', 'completed'].includes(selectedOrder.status) && delivery?.status !== 'delivered'}>تم التسليم — إظهار البيانات للعميل وإكمال الطلب</option>
                        </select>
                      </label>
                      <button onClick={() => void handleSaveDelivery()} disabled={savingDelivery || loadingDelivery} className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-cyan-600 px-4 py-3 font-bold text-white hover:bg-cyan-500 disabled:opacity-40">
                        {savingDelivery ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                        حفظ بيانات التسليم
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* Status & Notes */}
              <div className="flex flex-col gap-3">
                <label className="text-sm font-medium text-white/80">{t('admin.orders.updateStatus')}</label>
                <select 
                  value={updateStatus} 
                  onChange={e => setUpdateStatus(e.target.value)}
                  className="w-full bg-background border border-white/10 rounded-lg px-4 py-3 text-white outline-none focus:border-primary"
                >
                  <option value="pending">بانتظار مراجعة الدفع</option>
                  <option value="paid">تم تأكيد الدفع</option>
                  <option value="processing">قيد التنفيذ</option>
                  <option value="completed" disabled={Boolean(selectedOrder.catalog_product_id && delivery?.status !== "delivered")}>مكتمل</option>
                  <option value="rejected">مرفوض</option>
                  <option value="cancelled">ملغي</option>
                </select>

                <label className="text-sm font-medium text-white/80 mt-2">{t('admin.orders.notes')}</label>
                <textarea 
                  rows={3} 
                  value={updateNotes} 
                  onChange={e => setUpdateNotes(e.target.value)}
                  placeholder="Notes (visible to team)"
                  className="w-full bg-background border border-white/10 rounded-lg px-4 py-2 text-white outline-none focus:border-primary resize-none" 
                />
                
                <button 
                  onClick={handleUpdateStatus}
                  disabled={savingStatus}
                  className="mt-2 w-full py-3 rounded-lg bg-primary hover:bg-primary/90 text-white font-bold transition-all glow-primary flex items-center justify-center gap-2"
                >
                  {savingStatus ? <Loader2 className="w-5 h-5 animate-spin" /> : <Save className="w-5 h-5" />}
                  Save Changes
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
