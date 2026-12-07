import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AdminLayout } from '@/components/admin-layout';
import { useAdminAuth } from '@/hooks/use-admin-auth';
import { supabase } from '@/lib/supabase';
import { toast } from 'sonner';
import { CheckCircle2, Clock3, ExternalLink, Loader2, RefreshCw, ShieldCheck, Wallet, XCircle } from 'lucide-react';

type DepositRequest = {
  id: number; user_id: string; amount_mru: number; payment_method_id: number; payment_account_id: number;
  proof_path: string; reference_id: string | null; status: string; admin_note: string | null; created_at: string; proofUrl?: string;
};
type PaymentMethod = { id: number; name: string; code: string };
type PaymentAccount = { id: number; account_name: string; account_number: string | null };

export default function AdminWallet() {
  const { i18n } = useTranslation();
  useAdminAuth();
  const language = (i18n.resolvedLanguage || i18n.language || 'ar').split('-')[0];
  const copy = language === 'en'
    ? { title: 'Wallet management', subtitle: 'Review manual top-ups and audit customer balance adjustments.', requests: 'Top-up requests', noRequests: 'No wallet top-up requests yet.', loading: 'Loading wallet requests…', approve: 'Approve & credit', reject: 'Reject', pending: 'Pending', approved: 'Approved', rejected: 'Rejected', method: 'Payment method', account: 'Destination', proof: 'Open proof', user: 'Customer ID', amount: 'Amount', note: 'Admin note (optional)', refresh: 'Refresh', adjustment: 'Manual wallet adjustment', userId: 'Customer user ID', direction: 'Direction', credit: 'Credit', debit: 'Debit', reason: 'Reason', submit: 'Post adjustment', success: 'Wallet request reviewed.', adjustmentSuccess: 'Wallet adjustment posted.', failed: 'Operation failed. Check the request and try again.', setupPending: 'Wallet migration is not applied to this Preview database yet.' }
    : language === 'fr'
      ? { title: 'Gestion du portefeuille', subtitle: 'Vérifiez les recharges manuelles et les ajustements de solde.', requests: 'Demandes de recharge', noRequests: 'Aucune demande de recharge.', loading: 'Chargement des demandes…', approve: 'Approuver et créditer', reject: 'Refuser', pending: 'En attente', approved: 'Approuvée', rejected: 'Refusée', method: 'Moyen de paiement', account: 'Destination', proof: 'Voir la preuve', user: 'ID client', amount: 'Montant', note: 'Note admin (facultative)', refresh: 'Actualiser', adjustment: 'Ajustement manuel', userId: 'ID utilisateur client', direction: 'Sens', credit: 'Crédit', debit: 'Débit', reason: 'Motif', submit: 'Enregistrer', success: 'Demande traitée.', adjustmentSuccess: 'Ajustement enregistré.', failed: 'Échec de l’opération.', setupPending: 'La migration du portefeuille n’est pas encore appliquée à cette base Preview.' }
      : { title: 'إدارة المحفظة', subtitle: 'مراجعة طلبات الشحن اليدوية وتسجيل تعديلات الأرصدة.', requests: 'طلبات شحن المحفظة', noRequests: 'لا توجد طلبات شحن حتى الآن.', loading: 'جارٍ تحميل طلبات المحفظة…', approve: 'اعتماد وإضافة الرصيد', reject: 'رفض', pending: 'بانتظار المراجعة', approved: 'معتمد', rejected: 'مرفوض', method: 'طريقة الدفع', account: 'حساب الاستقبال', proof: 'فتح الإثبات', user: 'معرّف العميل', amount: 'المبلغ', note: 'ملاحظة إدارية (اختياري)', refresh: 'تحديث', adjustment: 'تعديل رصيد يدوي', userId: 'معرّف المستخدم', direction: 'نوع العملية', credit: 'إضافة رصيد', debit: 'خصم رصيد', reason: 'سبب التعديل', submit: 'تسجيل التعديل', success: 'تمت مراجعة طلب المحفظة.', adjustmentSuccess: 'تم تسجيل تعديل الرصيد.', failed: 'فشلت العملية. تحقق من البيانات وحاول مجددًا.', setupPending: 'ترحيل المحفظة غير مطبّق على قاعدة بيانات المعاينة حتى الآن.' };

  const [requests, setRequests] = useState<DepositRequest[]>([]);
  const [methods, setMethods] = useState<PaymentMethod[]>([]);
  const [accounts, setAccounts] = useState<PaymentAccount[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [reviewingId, setReviewingId] = useState<number | null>(null);
  const [note, setNote] = useState('');
  const [userId, setUserId] = useState('');
  const [amount, setAmount] = useState('');
  const [direction, setDirection] = useState('credit');
  const [reason, setReason] = useState('');
  const [adjusting, setAdjusting] = useState(false);
  const [error, setError] = useState('');

  const loadData = useCallback(async (quiet = false) => {
    if (quiet) setRefreshing(true); else setLoading(true);
    setError('');
    try {
      const [requestResult, methodResult, accountResult] = await Promise.all([
        supabase.from('wallet_deposit_requests').select('id,user_id,amount_mru,payment_method_id,payment_account_id,proof_path,reference_id,status,admin_note,created_at').order('created_at', { ascending: false }).limit(100),
        supabase.from('payment_methods').select('id,name,code'),
        supabase.from('payment_accounts').select('id,account_name,account_number'),
      ]);
      if (requestResult.error) throw requestResult.error;
      if (methodResult.error) throw methodResult.error;
      if (accountResult.error) throw accountResult.error;
      const signedRequests = await Promise.all((requestResult.data || []).map(async request => {
        const { data } = await supabase.storage.from('wallet-proofs').createSignedUrl(request.proof_path, 300);
        return { ...request, proofUrl: data?.signedUrl };
      }));
      setRequests(signedRequests);
      setMethods(methodResult.data || []);
      setAccounts(accountResult.data || []);
    } catch (cause) {
      console.error('Wallet admin load failed:', cause);
      const message = cause instanceof Error ? cause.message : '';
      setError(/wallet_deposit_requests|wallet_accounts|PGRST205|42P01/i.test(message) ? copy.setupPending : copy.failed);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [copy.failed, copy.setupPending]);

  useEffect(() => { void loadData(); }, [loadData]);

  const review = async (requestId: number, decision: 'approved' | 'rejected') => {
    setReviewingId(requestId);
    try {
      const { error: rpcError } = await supabase.rpc('admin_review_wallet_deposit', {
        p_request_id: requestId,
        p_decision: decision,
        p_admin_note: note.trim() || null,
      });
      if (rpcError) throw rpcError;
      toast.success(copy.success);
      setNote('');
      await loadData(true);
    } catch (cause) {
      console.error('Wallet deposit review failed:', cause);
      toast.error(copy.failed);
    } finally {
      setReviewingId(null);
    }
  };

  const adjust = async () => {
    if (!userId.trim() || !Number.isInteger(Number(amount)) || Number(amount) <= 0 || !reason.trim()) {
      toast.error(copy.failed);
      return;
    }
    if (direction === 'debit' && !window.confirm(language === 'ar' ? 'سيتم خصم المبلغ من رصيد العميل. هل تريد المتابعة؟' : language === 'fr' ? 'Cette opération débitera le portefeuille du client. Continuer ?' : 'This will debit the customer wallet. Continue?')) return;
    setAdjusting(true);
    try {
      const { error: rpcError } = await supabase.rpc('admin_adjust_wallet', {
        p_user_id: userId.trim(),
        p_amount_mru: Number(amount),
        p_direction: direction,
        p_reason: reason.trim(),
      });
      if (rpcError) throw rpcError;
      toast.success(copy.adjustmentSuccess);
      setAmount(''); setReason('');
    } catch (cause) {
      console.error('Wallet adjustment failed:', cause);
      toast.error(copy.failed);
    } finally {
      setAdjusting(false);
    }
  };

  const methodName = (id: number) => methods.find(method => method.id === id)?.name || `#${id}`;
  const accountName = (id: number) => {
    const account = accounts.find(item => item.id === id);
    return account ? `${account.account_name}${account.account_number ? ` · ${account.account_number}` : ''}` : `#${id}`;
  };
  const statusLabel = (status: string) => status === 'approved' ? copy.approved : status === 'rejected' ? copy.rejected : copy.pending;

  return (
    <AdminLayout>
      <div className="space-y-8" dir={language === 'ar' ? 'rtl' : 'ltr'}>
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><div className="mb-2 flex items-center gap-2 text-[#d7b86f]"><Wallet className="h-5 w-5" /><span className="text-xs font-bold tracking-[.18em] uppercase">{language === 'ar' ? 'المحفظة' : language === 'fr' ? 'PORTEFEUILLE' : 'WALLET'}</span></div><h1 className="text-3xl font-black text-foreground">{copy.title}</h1><p className="mt-2 text-sm text-muted-foreground">{copy.subtitle}</p></div><button onClick={() => void loadData(true)} disabled={refreshing} className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#c6a15b]/25 bg-[#c6a15b]/[.07] px-4 py-3 text-xs font-bold text-[#e0c27b]"><RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />{copy.refresh}</button></div>
        {error && <div role="alert" className="rounded-xl border border-amber-500/20 bg-amber-500/[.06] p-4 text-sm text-amber-200">{error}</div>}
        <section className="rounded-2xl border border-[#c6a15b]/15 bg-card p-5 sm:p-6"><div className="mb-5 flex items-center gap-2"><ShieldCheck className="h-5 w-5 text-[#d7b86f]" /><h2 className="text-lg font-extrabold text-foreground">{copy.adjustment}</h2></div><div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4"><input value={userId} onChange={event => setUserId(event.target.value)} placeholder={copy.userId} className="rounded-xl border border-border bg-background px-4 py-3 text-xs text-foreground outline-none focus:border-[#c6a15b]/60" /><input value={amount} onChange={event => setAmount(event.target.value)} type="number" min="1" step="1" placeholder={copy.amount + ' (MRU)'} className="rounded-xl border border-border bg-background px-4 py-3 text-xs text-foreground outline-none focus:border-[#c6a15b]/60" /><select value={direction} onChange={event => setDirection(event.target.value)} className="rounded-xl border border-border bg-background px-4 py-3 text-xs text-foreground"><option value="credit">{copy.credit}</option><option value="debit">{copy.debit}</option></select><input value={reason} onChange={event => setReason(event.target.value)} placeholder={copy.reason} className="rounded-xl border border-border bg-background px-4 py-3 text-xs text-foreground outline-none focus:border-[#c6a15b]/60" /></div><div className="mt-4 flex justify-end"><button onClick={() => void adjust()} disabled={adjusting || !userId || !amount || !reason} className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#e4c77f] to-[#b78b43] px-5 py-3 text-xs font-black text-[#17130b] disabled:opacity-50">{adjusting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Wallet className="h-4 w-4" />}{copy.submit}</button></div></section>
        <section className="overflow-hidden rounded-2xl border border-[#c6a15b]/15 bg-card"><div className="border-b border-border px-5 py-4"><h2 className="font-extrabold text-foreground">{copy.requests}</h2></div>{loading ? <div className="flex items-center justify-center gap-2 py-12 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" />{copy.loading}</div> : requests.length === 0 ? <p className="py-12 text-center text-sm text-muted-foreground">{copy.noRequests}</p> : <div className="divide-y divide-border">{requests.map(request => <div key={request.id} className="space-y-4 p-5"><div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start"><div className="min-w-0"><p className="font-bold text-foreground">#{request.id} · {request.amount_mru.toLocaleString()} MRU</p><p className="mt-1 break-all text-[10px] text-muted-foreground">{copy.user}: {request.user_id}</p><p className="mt-1 text-xs text-muted-foreground">{methodName(request.payment_method_id)} · {accountName(request.payment_account_id)}</p><p className="mt-1 text-[10px] text-muted-foreground">{request.reference_id || '—'} · {new Date(request.created_at).toLocaleString()}</p></div><span className={`inline-flex items-center gap-1.5 self-start rounded-full border px-3 py-1.5 text-[10px] font-bold ${request.status === 'approved' ? 'border-emerald-500/20 bg-emerald-500/10 text-emerald-300' : request.status === 'rejected' ? 'border-red-500/20 bg-red-500/10 text-red-300' : 'border-[#c6a15b]/20 bg-[#c6a15b]/10 text-[#e0c27b]'}`}>{request.status === 'approved' ? <CheckCircle2 className="h-3.5 w-3.5" /> : request.status === 'rejected' ? <XCircle className="h-3.5 w-3.5" /> : <Clock3 className="h-3.5 w-3.5" />}{statusLabel(request.status)}</span></div><div className="flex flex-wrap items-center gap-3">{request.proofUrl && <a href={request.proofUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-lg border border-[#c6a15b]/20 px-3 py-2 text-xs font-bold text-[#d7b86f]"><ExternalLink className="h-3.5 w-3.5" />{copy.proof}</a>}{request.status === 'pending' && <><input value={note} onChange={event => setNote(event.target.value)} placeholder={copy.note} className="min-w-[180px] flex-1 rounded-lg border border-border bg-background px-3 py-2 text-xs text-foreground" /><button onClick={() => void review(request.id, 'approved')} disabled={reviewingId === request.id} className="rounded-lg bg-gradient-to-r from-[#e4c77f] to-[#b78b43] px-4 py-2.5 text-xs font-black text-[#17130b] disabled:opacity-50">{reviewingId === request.id ? <Loader2 className="inline h-3.5 w-3.5 animate-spin" /> : null}{copy.approve}</button><button onClick={() => void review(request.id, 'rejected')} disabled={reviewingId === request.id} className="rounded-lg border border-red-500/20 bg-red-500/10 px-4 py-2.5 text-xs font-bold text-red-300 disabled:opacity-50">{copy.reject}</button></>}</div></div>)}</div>}</section>
      </div>
    </AdminLayout>
  );
}
