import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'wouter';
import { supabase } from '@/lib/supabase';
import { toast } from 'sonner';
import { ArrowDownLeft, ArrowUpRight, Coins, CreditCard, FileImage, Loader2, RefreshCw, ShieldCheck, Sparkles, Wallet as WalletIcon } from 'lucide-react';
import { storeConfig } from '@/lib/store-config';

type PaymentMethod = { id: number; name: string; code: string };
type PaymentAccount = { id: number; payment_method_id: number | null; account_name: string; account_number: string | null; qr_image: string | null };
type WalletTransaction = { id: number; kind: string; direction: string; amount_mru: number; balance_after_mru: number; reference: string; description: string; created_at: string };
type DepositRequest = { id: number; amount_mru: number; status: string; admin_note: string | null; reference_id: string | null; created_at: string };

export default function WalletPage() {
  const { i18n } = useTranslation();
  const language = (i18n.resolvedLanguage || i18n.language || 'ar').split('-')[0];
  const isArabic = language === 'ar';
  const copy = language === 'en'
    ? { title: 'My wallet', subtitle: 'Top up your MRU balance using an active local payment destination.', balance: 'Available balance', topup: 'Request a top-up', amount: 'Amount in MRU', method: 'Payment method', account: 'Receiving account', reference: 'Transfer reference (optional)', proof: 'Payment proof', submit: 'Submit top-up request', setupPending: 'Wallet setup is being prepared. The wallet database migration has not been applied to this environment yet.', noMethods: 'No active receiving account is configured yet. Payment methods stay hidden until the store admin activates a destination.', note: 'Your balance is credited only after an administrator verifies the transfer proof.', history: 'Wallet activity', requests: 'Top-up requests', loading: 'Loading wallet…', login: 'Sign in to view your wallet', noHistory: 'No wallet transactions yet.', noRequests: 'No top-up requests yet.', pending: 'Pending review', approved: 'Approved', rejected: 'Rejected', credit: 'Credit', debit: 'Debit', success: 'Top-up request submitted. It will be credited after review.', failed: 'Could not submit the request. Check the proof and try again.', fileError: 'Choose a JPG, PNG, WebP, or PDF file up to 5 MB.', minimum: 'Minimum top-up is 50 MRU.', refresh: 'Refresh', signIn: 'Sign in' }
    : language === 'fr'
      ? { title: 'Mon portefeuille', subtitle: 'Rechargez votre solde MRU avec un moyen de paiement local actif.', balance: 'Solde disponible', topup: 'Demander une recharge', amount: 'Montant en MRU', method: 'Moyen de paiement', account: 'Compte destinataire', reference: 'Référence du transfert (facultatif)', proof: 'Preuve de paiement', submit: 'Envoyer la demande', setupPending: 'La configuration du portefeuille est en cours. La migration de base de données n’a pas encore été appliquée.', noMethods: 'Aucun compte de réception actif n’est configuré. Les moyens de paiement restent masqués jusqu’à leur activation.', note: 'Le solde est crédité uniquement après vérification du transfert par un administrateur.', history: 'Activité du portefeuille', requests: 'Demandes de recharge', loading: 'Chargement du portefeuille…', login: 'Connectez-vous pour voir votre portefeuille', noHistory: 'Aucune transaction pour le moment.', noRequests: 'Aucune demande pour le moment.', pending: 'En attente', approved: 'Approuvée', rejected: 'Refusée', credit: 'Crédit', debit: 'Débit', success: 'Demande envoyée. Le solde sera crédité après vérification.', failed: 'Impossible d’envoyer la demande. Vérifiez la preuve.', fileError: 'Choisissez un fichier JPG, PNG, WebP ou PDF de 5 Mo maximum.', minimum: 'La recharge minimale est de 50 MRU.', refresh: 'Actualiser', signIn: 'Connexion' }
      : { title: 'محفظتي الرقمية', subtitle: 'اشحن رصيدك بالأوقية الجديدة عبر وسائل الدفع المحلية النشطة.', balance: 'الرصيد المتاح', topup: 'طلب شحن المحفظة', amount: 'المبلغ بالأوقية الجديدة', method: 'طريقة الدفع', account: 'حساب الاستقبال', reference: 'رقم مرجع التحويل (اختياري)', proof: 'إثبات التحويل', submit: 'إرسال طلب الشحن', setupPending: 'نظام المحفظة جاهز في الكود، لكن ترحيل قاعدة البيانات لم يُطبّق على هذه البيئة بعد.', noMethods: 'لا يوجد حساب استقبال نشط حاليًا. لن تظهر وسائل الدفع حتى يفعّل المشرف حساب استقبال.', note: 'لا يُضاف الرصيد إلا بعد مراجعة إثبات التحويل واعتماده من الإدارة.', history: 'حركة المحفظة', requests: 'طلبات الشحن', loading: 'جارٍ تحميل المحفظة…', login: 'سجّل الدخول لعرض محفظتك', noHistory: 'لا توجد معاملات في المحفظة بعد.', noRequests: 'لا توجد طلبات شحن بعد.', pending: 'بانتظار المراجعة', approved: 'تم الاعتماد', rejected: 'مرفوض', credit: 'إيداع', debit: 'خصم', success: 'تم إرسال طلب الشحن، وسيُضاف الرصيد بعد المراجعة.', failed: 'تعذر إرسال الطلب. تحقق من إثبات التحويل وحاول مجددًا.', fileError: 'اختر ملف JPG أو PNG أو WebP أو PDF بحجم لا يتجاوز 5 ميغابايت.', minimum: 'الحد الأدنى للشحن 50 أوقية جديدة.', refresh: 'تحديث', signIn: 'تسجيل الدخول' };

  const [userId, setUserId] = useState<string | null>(null);
  const [balance, setBalance] = useState(0);
  const [transactions, setTransactions] = useState<WalletTransaction[]>([]);
  const [requests, setRequests] = useState<DepositRequest[]>([]);
  const [methods, setMethods] = useState<PaymentMethod[]>([]);
  const [accounts, setAccounts] = useState<PaymentAccount[]>([]);
  const [amount, setAmount] = useState('');
  const [methodId, setMethodId] = useState('');
  const [accountId, setAccountId] = useState('');
  const [reference, setReference] = useState('');
  const [proofFile, setProofFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const activeAccounts = useMemo(() => accounts.filter(account => account.payment_method_id === Number(methodId)), [accounts, methodId]);

  const loadWallet = async (quiet = false) => {
    if (quiet) setRefreshing(true); else setLoading(true);
    setError('');
    try {
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      if (authError) throw authError;
      setUserId(user?.id || null);
      if (!user) {
        setBalance(0); setTransactions([]); setRequests([]); setMethods([]); setAccounts([]);
        return;
      }
      const [accountResult, transactionResult, requestResult, methodResult, paymentAccountResult] = await Promise.all([
        supabase.from('wallet_accounts').select('balance_mru,status').eq('user_id', user.id).maybeSingle(),
        supabase.from('wallet_transactions').select('id,kind,direction,amount_mru,balance_after_mru,reference,description,created_at').eq('user_id', user.id).order('created_at', { ascending: false }).limit(50),
        supabase.from('wallet_deposit_requests').select('id,amount_mru,status,admin_note,reference_id,created_at').eq('user_id', user.id).order('created_at', { ascending: false }).limit(30),
        supabase.from('payment_methods').select('id,name,code').eq('active', true).order('name'),
        supabase.from('payment_accounts').select('id,payment_method_id,account_name,account_number,qr_image').eq('is_active', true).not('payment_method_id', 'is', null),
      ]);
      if (accountResult.error) throw accountResult.error;
      if (transactionResult.error) throw transactionResult.error;
      if (requestResult.error) throw requestResult.error;
      if (methodResult.error) throw methodResult.error;
      if (paymentAccountResult.error) throw paymentAccountResult.error;
      const activeMethodIds = new Set((methodResult.data || []).map(method => method.id));
      const activePaymentAccounts = (paymentAccountResult.data || []).filter(account => account.payment_method_id !== null && activeMethodIds.has(account.payment_method_id));
      const availableMethodIds = new Set(activePaymentAccounts.map(account => account.payment_method_id));
      setBalance(accountResult.data?.balance_mru || 0);
      setTransactions(transactionResult.data || []);
      setRequests(requestResult.data || []);
      setMethods((methodResult.data || []).filter(method => availableMethodIds.has(method.id)));
      setAccounts(activePaymentAccounts);
      if (!methodId && (methodResult.data || []).length) {
        const first = (methodResult.data || []).find(method => availableMethodIds.has(method.id));
        if (first) setMethodId(String(first.id));
      }
    } catch (cause) {
      console.error('Wallet load failed:', cause);
      const message = cause instanceof Error ? cause.message : '';
      setError(/wallet_accounts|wallet_transactions|wallet_deposit_requests|PGRST205|42P01/i.test(message) ? copy.setupPending : (isArabic ? 'تعذر تحميل المحفظة الآن.' : 'Could not load your wallet.'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => { void loadWallet(); }, []);

  useEffect(() => {
    const first = activeAccounts[0];
    setAccountId(first ? String(first.id) : '');
  }, [methodId, accounts]);

  const submitTopup = async () => {
    const numericAmount = Number(amount);
    if (!userId) { toast.error(copy.login); return; }
    if (!Number.isInteger(numericAmount) || numericAmount < 50) { toast.error(copy.minimum); return; }
    if (!methodId || !accountId || !proofFile) { toast.error(copy.fileError); return; }
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];
    if (!allowedTypes.includes(proofFile.type) || proofFile.size > 5 * 1024 * 1024) { toast.error(copy.fileError); return; }

    setSubmitting(true);
    let uploadedPath = '';
    try {
      const extension = proofFile.name.split('.').pop()?.toLowerCase() || 'bin';
      uploadedPath = `${userId}/${crypto.randomUUID()}.${extension}`;
      const { error: uploadError } = await supabase.storage.from('wallet-proofs').upload(uploadedPath, proofFile, { upsert: false, contentType: proofFile.type });
      if (uploadError) throw uploadError;
      const { error: requestError } = await supabase.rpc('submit_wallet_deposit_request', {
        p_amount_mru: numericAmount,
        p_payment_method_id: Number(methodId),
        p_payment_account_id: Number(accountId),
        p_proof_path: uploadedPath,
        p_reference_id: reference.trim() || null,
      });
      if (requestError) throw requestError;
      setAmount(''); setReference(''); setProofFile(null);
      const fileInput = document.getElementById('wallet-proof-file') as HTMLInputElement | null;
      if (fileInput) fileInput.value = '';
      toast.success(copy.success);
      await loadWallet(true);
    } catch (cause) {
      console.error('Wallet top-up request failed:', cause);
      if (uploadedPath) await supabase.storage.from('wallet-proofs').remove([uploadedPath]);
      toast.error(copy.failed);
    } finally {
      setSubmitting(false);
    }
  };

  const statusText = (status: string) => status === 'approved' ? copy.approved : status === 'rejected' ? copy.rejected : copy.pending;

  if (loading) return <div className="mx-auto flex min-h-[65vh] max-w-6xl items-center justify-center gap-3 px-4 text-sm text-[#a99b7e]"><Loader2 className="h-5 w-5 animate-spin text-[#d7b86f]" />{copy.loading}</div>;
  if (!userId) return <div className="mx-auto flex min-h-[65vh] max-w-xl flex-col items-center justify-center px-5 text-center" dir={isArabic ? 'rtl' : 'ltr'}><WalletIcon className="mb-4 h-10 w-10 text-[#d7b86f]" /><h1 className="text-2xl font-black text-[#f3ead8]">{copy.title}</h1><p className="mt-3 text-sm text-[#a99b7e]">{copy.login}</p><Link href="/account" className="mt-6 rounded-xl bg-gradient-to-r from-[#e4c77f] to-[#b78b43] px-6 py-3 text-xs font-black text-[#17130b]">{copy.signIn}</Link></div>;

  return (
    <div className="mx-auto max-w-[1180px] px-4 py-10 sm:px-6 lg:py-14" dir={isArabic ? 'rtl' : 'ltr'}>
      <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><div className="mb-3 inline-flex items-center gap-2 text-xs font-bold tracking-[.18em] text-[#d7b86f]"><WalletIcon className="h-4 w-4" />{copy.title}</div><h1 className="text-3xl font-black text-[#f3ead8] sm:text-4xl">{copy.title}</h1><p className="mt-3 text-sm text-[#a99b7e]">{copy.subtitle}</p></div><button onClick={() => void loadWallet(true)} disabled={refreshing} className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#c6a15b]/25 bg-[#c6a15b]/[.07] px-4 py-3 text-xs font-bold text-[#e0c27b]"><RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />{copy.refresh}</button></div>

      {error && <div role="alert" className="mb-6 rounded-xl border border-red-500/20 bg-red-500/[.06] p-4 text-sm text-red-200">{error}</div>}

      <div className="mb-7 grid gap-4 md:grid-cols-[.8fr_1.2fr]">
        <div className="rounded-2xl border border-[#c6a15b]/25 bg-[radial-gradient(circle_at_top_right,rgba(198,161,91,.16),transparent_60%),#11100c] p-6 shadow-[0_20px_50px_rgba(0,0,0,.25)]"><div className="flex items-center gap-2 text-xs font-bold text-[#d7b86f]"><WalletIcon className="h-4 w-4" />{copy.balance}</div><div className="mt-5 flex items-baseline gap-2"><span className="text-4xl font-black tabular-nums text-[#f3ead8]">{balance.toLocaleString(language === 'ar' ? 'ar-MR' : language === 'fr' ? 'fr-FR' : 'en-US')}</span><span className="text-sm font-bold text-[#d7b86f]">MRU</span></div><p className="mt-4 text-xs leading-6 text-[#a99b7e]">{copy.note}</p></div>
        <div className="rounded-2xl border border-[#c6a15b]/15 bg-[#11100c] p-6"><div className="mb-5 flex items-center gap-2"><ShieldCheck className="h-5 w-5 text-[#d7b86f]" /><h2 className="text-lg font-extrabold text-[#f3ead8]">{copy.topup}</h2></div>
          {methods.length === 0 || accounts.length === 0 ? <div className="rounded-xl border border-dashed border-[#c6a15b]/20 bg-black/20 p-5 text-sm leading-7 text-[#a99b7e]">{copy.noMethods}</div> : <div className="space-y-4">
            <div><label htmlFor="wallet-amount" className="mb-2 block text-xs font-bold text-[#c7baa0]">{copy.amount}</label><input id="wallet-amount" type="number" min="50" step="1" value={amount} onChange={event => setAmount(event.target.value)} className="w-full rounded-xl border border-[#c6a15b]/20 bg-[#080807] px-4 py-3 text-sm text-[#f3ead8] outline-none focus:border-[#c6a15b]/60" placeholder="500" /></div>
            <div><label htmlFor="wallet-method" className="mb-2 block text-xs font-bold text-[#c7baa0]">{copy.method}</label><select id="wallet-method" value={methodId} onChange={event => setMethodId(event.target.value)} className="w-full rounded-xl border border-[#c6a15b]/20 bg-[#080807] px-4 py-3 text-sm text-[#f3ead8]">{methods.map(method => <option key={method.id} value={method.id}>{method.name}</option>)}</select></div>
            <div><label htmlFor="wallet-account" className="mb-2 block text-xs font-bold text-[#c7baa0]">{copy.account}</label><select id="wallet-account" value={accountId} onChange={event => setAccountId(event.target.value)} className="w-full rounded-xl border border-[#c6a15b]/20 bg-[#080807] px-4 py-3 text-sm text-[#f3ead8]">{activeAccounts.map(account => <option key={account.id} value={account.id}>{account.account_name}{account.account_number ? ` · ${account.account_number}` : ''}</option>)}</select>{activeAccounts.find(account => String(account.id) === accountId)?.qr_image && <img src={activeAccounts.find(account => String(account.id) === accountId)?.qr_image || ''} alt={copy.account} className="mt-3 max-h-40 rounded-xl border border-[#c6a15b]/15 object-contain" />}</div>
            <div><label htmlFor="wallet-reference" className="mb-2 block text-xs font-bold text-[#c7baa0]">{copy.reference}</label><input id="wallet-reference" value={reference} onChange={event => setReference(event.target.value)} className="w-full rounded-xl border border-[#c6a15b]/20 bg-[#080807] px-4 py-3 text-sm text-[#f3ead8] outline-none focus:border-[#c6a15b]/60" /></div>
            <div><label htmlFor="wallet-proof-file" className="mb-2 block text-xs font-bold text-[#c7baa0]">{copy.proof}</label><input id="wallet-proof-file" type="file" accept="image/jpeg,image/png,image/webp,application/pdf" onChange={event => setProofFile(event.target.files?.[0] || null)} className="w-full rounded-xl border border-[#c6a15b]/20 bg-[#080807] p-3 text-xs text-[#c7baa0] file:me-3 file:rounded-lg file:border-0 file:bg-[#c6a15b] file:px-3 file:py-2 file:text-xs file:font-bold file:text-[#17130b]" />{proofFile && <p className="mt-2 flex items-center gap-2 text-[11px] text-[#a99b7e]"><FileImage className="h-4 w-4" />{proofFile.name}</p>}</div>
            <button onClick={() => void submitTopup()} disabled={submitting || !amount || !proofFile || !accountId} className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#e4c77f] to-[#b78b43] px-5 py-3.5 text-sm font-black text-[#17130b] disabled:opacity-50">{submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <CreditCard className="h-4 w-4" />}{copy.submit}</button>
          </div>}
        </div>
      </div>

      <section aria-label="محفظة النقاط" className="relative mb-7 overflow-hidden rounded-3xl border border-violet-300/25 bg-[radial-gradient(circle_at_top_left,rgba(124,92,255,.22),transparent_55%),radial-gradient(circle_at_bottom_right,rgba(198,161,91,.16),transparent_55%),#100d18] p-6 shadow-[0_24px_60px_rgba(0,0,0,.4)] sm:p-8">
        <div className="hero-aurora" aria-hidden="true" />
        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center">
          <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-3xl border border-[#c6a15b]/40 bg-black/40 text-[#e6ca83] shadow-[0_0_36px_rgba(198,161,91,.4)]"><Coins className="h-8 w-8" /></span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-xl font-black text-[#f6efdf]">محفظة النقاط</h2>
              <span className="inline-flex items-center gap-1 rounded-full border border-violet-300/35 bg-violet-400/10 px-2.5 py-1 text-[10px] font-black text-violet-200"><Sparkles className="h-3 w-3" />{storeConfig.features.pointsWallet.enabled ? 'متاحة الآن' : 'ستتوفر قريباً'}</span>
            </div>
            <p className="mt-2 max-w-2xl text-xs leading-7 text-[#c9bda2]">اشحن نقاطاً في محفظتك داخل الموقع، وادفع بها شحن الألعاب والاشتراكات مباشرة دون تحويل كل مرة. النظام جاهز وسيُفعَّل مع الشحن الآلي، وسجل حركات نقاطك سيظهر هنا.</p>
          </div>
          <div className="shrink-0 rounded-2xl border border-white/10 bg-black/40 px-5 py-4 text-center">
            <span className="block text-[10px] font-bold text-[#a99b7e]">رصيد النقاط</span>
            <span className="mt-1 block text-2xl font-black tabular-nums text-[#f3ead8]">0 <span className="text-xs font-bold text-[#d7b86f]">نقطة</span></span>
          </div>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="overflow-hidden rounded-2xl border border-[#c6a15b]/15 bg-[#11100c]"><div className="border-b border-[#c6a15b]/10 px-5 py-4"><h2 className="font-extrabold text-[#f3ead8]">{copy.requests}</h2></div>{requests.length === 0 ? <p className="px-5 py-10 text-center text-sm text-[#a99b7e]">{copy.noRequests}</p> : <div className="divide-y divide-white/[.05]">{requests.map(request => <div key={request.id} className="flex items-center justify-between gap-3 px-5 py-4"><div><p className="text-sm font-bold text-[#f3ead8]">#{request.id} · {request.amount_mru.toLocaleString()} MRU</p><p className="mt-1 text-[11px] text-[#94876e]">{new Date(request.created_at).toLocaleDateString(language === 'ar' ? 'ar-MR' : language === 'fr' ? 'fr-FR' : 'en-US')}{request.admin_note ? ` · ${request.admin_note}` : ''}</p></div><span className={`rounded-full border px-3 py-1 text-[10px] font-bold ${request.status === 'approved' ? 'border-emerald-500/20 bg-emerald-500/10 text-emerald-300' : request.status === 'rejected' ? 'border-red-500/20 bg-red-500/10 text-red-300' : 'border-[#c6a15b]/20 bg-[#c6a15b]/10 text-[#e0c27b]'}`}>{statusText(request.status)}</span></div>)}</div>}</section>
        <section className="overflow-hidden rounded-2xl border border-[#c6a15b]/15 bg-[#11100c]"><div className="border-b border-[#c6a15b]/10 px-5 py-4"><h2 className="font-extrabold text-[#f3ead8]">{copy.history}</h2></div>{transactions.length === 0 ? <p className="px-5 py-10 text-center text-sm text-[#a99b7e]">{copy.noHistory}</p> : <div className="divide-y divide-white/[.05]">{transactions.map(transaction => <div key={transaction.id} className="flex items-center justify-between gap-3 px-5 py-4"><div className="flex min-w-0 items-center gap-3"><span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${transaction.direction === 'credit' ? 'bg-emerald-500/10 text-emerald-300' : 'bg-red-500/10 text-red-300'}`}>{transaction.direction === 'credit' ? <ArrowDownLeft className="h-4 w-4" /> : <ArrowUpRight className="h-4 w-4" />}</span><div className="min-w-0"><p className="truncate text-xs font-bold text-[#f3ead8]">{transaction.description}</p><p className="mt-1 truncate text-[10px] text-[#94876e]">{transaction.reference}</p></div></div><div className="shrink-0 text-end"><p className={`text-sm font-black tabular-nums ${transaction.direction === 'credit' ? 'text-emerald-300' : 'text-red-300'}`}>{transaction.direction === 'credit' ? '+' : '−'}{transaction.amount_mru.toLocaleString()} MRU</p><p className="mt-1 text-[10px] text-[#94876e]">{transaction.balance_after_mru.toLocaleString()} MRU</p></div></div>)}</div>}</section>
      </div>
    </div>
  );
}
