import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useParams } from 'wouter';
import { supabase } from '@/lib/supabase';
import type { Database } from '@/lib/database.types';
import { AlertCircle, ArrowRight, CheckCircle2, Loader2, Upload, X } from 'lucide-react';
import { toast } from 'sonner';
import { PaymentProofFields, type ProofAuditFieldsValue } from '@/components/payment-proof-fields';
import { PaymentMethodPicker } from '@/components/payment-method-picker';
import { useProofOcr } from '@/lib/use-proof-ocr';
import { submitPaymentProof } from '@/lib/submit-payment-proof';
import { LoginGate } from '@/components/login-gate';
import { officialArtworkFor } from '@/lib/official-art';

type Product = Database['public']['Tables']['catalog_products']['Row'];
type PaymentMethod = Pick<Database['public']['Tables']['payment_methods']['Row'], 'id' | 'name' | 'code'>;
type PaymentAccount = Pick<Database['public']['Tables']['payment_accounts']['Row'], 'payment_method_id' | 'account_name' | 'account_number' | 'qr_image'>;

const inputLabels: Record<string, string> = {
  player_id: 'معرّف اللاعب',
  email: 'البريد الإلكتروني المرتبط بالحساب',
  username: 'اسم المستخدم',
  phone: 'رقم الهاتف',
  other: 'البيانات المطلوبة',
};

function inputType(type: string) {
  if (type === 'email') return 'email';
  if (type === 'phone') return 'tel';
  return 'text';
}

function safeImage(value: string | null) {
  if (!value) return null;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' ? url.toString() : null;
  } catch {
    return null;
  }
}

export default function CatalogOrderForm() {
  const { id } = useParams<{ id: string }>();
  const [, setLocation] = useLocation();
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [currentUser, setCurrentUser] = useState<{ id: string } | null>(null);
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>([]);
  const [accounts, setAccounts] = useState<PaymentAccount[]>([]);
  const [paymentMethodId, setPaymentMethodId] = useState('');
  const [customerInput, setCustomerInput] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [notes, setNotes] = useState('');
  const [proofFile, setProofFile] = useState<File | null>(null);
  const [proofPreview, setProofPreview] = useState<string | null>(null);
  const [orderId, setOrderId] = useState<number | null>(null);
  const [proofUploaded, setProofUploaded] = useState(false);
  const [orderTotal, setOrderTotal] = useState<number | null>(null);
  const [pendingProofPath, setPendingProofPath] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [proofFields, setProofFields] = useState<ProofAuditFieldsValue>({ reference: '', declaredAmount: '', transferDate: '' });
  const fileInput = useRef<HTMLInputElement>(null);
  const { ocr, ocrResult, runOcr, resetOcr } = useProofOcr(setProofFields);

  useEffect(() => {
    let alive = true;
    async function load() {
      try {
        const productId = Number(id);
        if (!Number.isSafeInteger(productId) || productId <= 0) throw new Error('رابط المنتج غير صالح.');
        const sessionResult = await supabase.auth.getSession();
        if (!sessionResult.data.session?.user) {
          if (alive) { setCurrentUser(null); setLoading(false); }
          return;
        }
        const [productResult, methodsResult, accountsResult] = await Promise.all([
          supabase.from('catalog_products').select('*').eq('id', productId).eq('active', true).not('source_verified_at', 'is', null).maybeSingle(),
          supabase.from('payment_methods').select('id,name,code').eq('active', true).order('name'),
          supabase.from('payment_accounts').select('payment_method_id,account_name,account_number,qr_image').eq('is_active', true),
        ]);
        if (productResult.error) throw productResult.error;
        if (methodsResult.error) throw methodsResult.error;
        if (accountsResult.error) throw accountsResult.error;
        if (!productResult.data) throw new Error('هذا المنتج غير متاح أو لم يعد سعره معتمدًا.');
        if (!alive) return;
        setProduct(productResult.data);
        setCurrentUser(sessionResult.data.session?.user ? { id: sessionResult.data.session.user.id } : null);
        const paymentAccounts = accountsResult.data || [];
        setAccounts(paymentAccounts);
        const configuredIds = new Set(paymentAccounts.map(account => account.payment_method_id).filter((value): value is number => typeof value === 'number'));
        const allMethods = methodsResult.data || [];
        setPaymentMethods(allMethods);
        const firstAvailable = allMethods.find(method => configuredIds.has(method.id));
        if (firstAvailable) setPaymentMethodId(String(firstAvailable.id));
        const { data: profile } = await supabase.from('profiles')
          .select('whatsapp, phone, preferred_payment_method')
          .eq('user_id', sessionResult.data.session.user.id).maybeSingle();
        if (!alive) return;
        const pref = profile as { whatsapp?: string | null; phone?: string | null; preferred_payment_method?: string | null } | null;
        if (pref?.whatsapp || pref?.phone) setWhatsapp(pref.whatsapp || pref.phone || '');
        if (pref?.preferred_payment_method) {
          const { detectBank } = await import('@/lib/payment-audit');
          const preferred = allMethods.find(method => detectBank(`${method.code} ${method.name}`) === pref.preferred_payment_method && configuredIds.has(method.id));
          if (preferred) setPaymentMethodId(String(preferred.id));
        }
      } catch (cause) {
        console.error('Could not load catalog checkout:', cause);
        if (alive) setLoadError(cause instanceof Error ? cause.message : 'تعذر تحميل صفحة الطلب.');
      } finally {
        if (alive) setLoading(false);
      }
    }
    void load();
    return () => { alive = false; };
  }, [id]);

  const selectedAccount = useMemo(() => accounts.find(account => account.payment_method_id === Number(paymentMethodId)) || null, [accounts, paymentMethodId]);
  const needsCustomerInput = product?.customer_input_type !== 'none';
  const customerLabel = product?.customer_input_label || inputLabels[product?.customer_input_type || ''] || 'البيانات المطلوبة';

  const selectProof = (file?: File) => {
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 5 * 1024 * 1024) {
      toast.error('اختر صورة JPG أو PNG أو WebP بحجم لا يتجاوز 5 ميغابايت');
      return;
    }
    setProofFile(file);
    const reader = new FileReader();
    reader.onload = event => setProofPreview(typeof event.target?.result === 'string' ? event.target.result : null);
    reader.readAsDataURL(file);
    runOcr(file);
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!product || !currentUser || !paymentMethodId || !selectedAccount || !proofFile) return;
    if (needsCustomerInput && !customerInput.trim()) {
      toast.error(`أدخل ${customerLabel} أولًا`);
      return;
    }
    setSubmitting(true);
    try {
      let activeOrderId = orderId;
      let amount = orderTotal;
      if (!activeOrderId || amount === null) {
        const { data, error } = await supabase.from('orders').insert({
          user_id: currentUser.id,
          catalog_product_id: product.id,
          customer_identifier: needsCustomerInput ? customerInput.trim() : null,
          quantity: 1,
          whatsapp: whatsapp.trim() || null,
          notes: notes.trim() || null,
        }).select('id,total_amount,currency').single();
        if (error) throw error;
        activeOrderId = data.id;
        amount = Number(data.total_amount);
        setOrderId(activeOrderId);
        setOrderTotal(amount);
      }

      let proofPath = pendingProofPath;
      if (!proofPath) {
        const extension = proofFile.type === 'image/jpeg' ? 'jpg' : proofFile.type === 'image/png' ? 'png' : 'webp';
        proofPath = `${currentUser.id}/${activeOrderId}/${crypto.randomUUID()}.${extension}`;
        const { error: uploadError } = await supabase.storage.from('payment-proofs').upload(proofPath, proofFile, { upsert: false, contentType: proofFile.type });
        if (uploadError) throw uploadError;
        setPendingProofPath(proofPath);
      }

      const { data: existingProof, error: existingError } = await supabase
        .from('payment_proofs').select('id').eq('order_id', activeOrderId).eq('proof_url', proofPath).maybeSingle();
      if (existingError) throw existingError;
      if (!existingProof) {
        await submitPaymentProof({
          orderId: activeOrderId,
          paymentMethodId: Number(paymentMethodId),
          methodName: paymentMethods.find(method => method.id === Number(paymentMethodId))?.name ?? null,
          orderTotal: amount,
          proofPath,
          proofFile,
          fields: proofFields,
          ocr: ocrResult,
        });
      }
      setProofUploaded(true);
      toast.success('تم استلام الطلب وإثبات الدفع للمراجعة');
      void import('@/components/heavy-fx').then(m => m.fireGoldConfetti()).catch(() => {});
      setLocation(`/orders/${activeOrderId}`);
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : 'تعذر إرسال الطلب. حاول مرة أخرى.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <div className="flex flex-1 items-center justify-center"><Loader2 className="h-8 w-8 animate-spin text-[#d7b86f]" /></div>;
  if (!currentUser) return <main dir="rtl" className="mx-auto flex w-full max-w-xl flex-1 flex-col justify-center px-4 py-16"><LoginGate title="إتمام الطلب للمسجلين" /><Link href="/catalog" className="mt-6 text-center text-sm font-bold text-[#d9b96e] hover:underline">العودة للكتالوج</Link></main>;
  if (loadError || !product) return <main dir="rtl" className="mx-auto flex flex-1 max-w-xl flex-col items-center justify-center px-4 py-16 text-center"><AlertCircle className="mb-4 h-10 w-10 text-amber-300" /><h1 className="text-xl font-bold text-white">تعذر فتح صفحة الطلب</h1><p className="mt-3 text-sm leading-7 text-[#c7baa0]">{loadError || 'المنتج غير متاح.'}</p><Link href="/catalog" className="mt-6 rounded-xl bg-[#c6a15b] px-5 py-3 font-black text-[#17130b]">العودة للكتالوج</Link></main>;

  const officialArt = officialArtworkFor(product.brand || product.name);
  const image = safeImage(product.image_url)
    || (officialArt ? `${import.meta.env.BASE_URL}${officialArt}` : null);
  return (
    <main dir="rtl" className="mx-auto grid w-full max-w-5xl flex-1 gap-6 px-4 py-10 md:grid-cols-[.85fr_1.15fr]">
      <aside className="h-fit rounded-2xl border border-white/10 bg-[#11111b] p-5 md:sticky md:top-24">
        {image && <img src={image} alt="" className="mb-4 aspect-video w-full rounded-xl object-cover" />}
        <p className="text-xs text-[#d7b86f]">{product.brand || 'منتج رقمي'}</p>
        <h1 className="mt-2 text-2xl font-black text-white">{product.name}</h1>
        {product.description && <p className="mt-3 text-sm leading-6 text-[#a99b7e]">{product.description}</p>}
        <div className="mt-5 space-y-2 border-t border-white/10 pt-4 text-sm text-[#c7baa0]">
          {product.region && <p>المنطقة: {product.region}</p>}
          {product.platform && <p>المنصة: {product.platform}</p>}
          <p>طريقة التنفيذ: {product.fulfillment_method === 'direct_topup' ? 'شحن مباشر' : product.fulfillment_method === 'subscription' ? 'اشتراك' : product.fulfillment_method === 'digital_code' ? 'كود رقمي' : 'تنفيذ يدوي'}</p>
        </div>
        <div className="mt-5 flex items-center justify-between border-t border-white/10 pt-4"><span className="text-sm text-[#a99b7e]">الإجمالي</span><strong className="text-2xl font-black text-[#e0c27b]">{Number(product.price_mru).toLocaleString('fr-FR')} MRU</strong></div>
      </aside>

      <section className="rounded-2xl border border-white/10 bg-[#11111b] p-5 sm:p-7">
        <Link href="/catalog" className="mb-6 inline-flex items-center gap-2 text-sm text-[#a99b7e] hover:text-[#f4ead6]"><ArrowRight className="h-4 w-4" /> العودة للكتالوج</Link>
        {proofUploaded && orderId ? (
          <div className="py-8 text-center"><CheckCircle2 className="mx-auto mb-4 h-10 w-10 text-emerald-300" /><h2 className="text-xl font-bold text-white">تم تسجيل طلبك</h2><p className="mt-2 text-sm text-[#a99b7e]">رقم الطلب #{orderId}. إثبات الدفع قيد المراجعة.</p><Link href={`/orders/${orderId}`} className="mt-5 inline-flex rounded-xl bg-[#c6a15b] px-5 py-3 font-black text-[#17130b]">متابعة الطلب</Link></div>
        ) : (
          <>
            <h2 className="text-2xl font-black text-white">إكمال الطلب</h2>
            {!currentUser && <div className="mt-5 rounded-xl border border-amber-500/25 bg-amber-500/10 p-4 text-sm leading-6 text-amber-100">سجّل الدخول أولًا لإكمال الطلب. <Link href="/account" className="font-bold underline">تسجيل الدخول أو إنشاء حساب</Link></div>}
            {(
              <form onSubmit={submit} className="mt-6 flex flex-col gap-5">
                {needsCustomerInput && <label className="flex flex-col gap-2 text-sm font-semibold text-[#d4c6a9]">{customerLabel} *<input required type={inputType(product.customer_input_type)} value={customerInput} onChange={event => setCustomerInput(event.target.value)} className="rounded-xl border border-white/10 bg-black/20 px-4 py-3 text-white outline-none focus:border-violet-400" /></label>}
                <label className="flex flex-col gap-2 text-sm font-semibold text-[#d4c6a9]">رقم واتساب (اختياري)<input type="tel" value={whatsapp} onChange={event => setWhatsapp(event.target.value)} className="rounded-xl border border-white/10 bg-black/20 px-4 py-3 text-white outline-none focus:border-violet-400" /></label>
                <label className="flex flex-col gap-2 text-sm font-semibold text-[#d4c6a9]">ملاحظات (اختياري)<textarea rows={3} value={notes} onChange={event => setNotes(event.target.value)} className="rounded-xl border border-white/10 bg-black/20 px-4 py-3 text-white outline-none focus:border-violet-400" /></label>
                <PaymentMethodPicker methods={paymentMethods} accounts={accounts} value={paymentMethodId} onChange={setPaymentMethodId} />
                <div className="flex flex-col gap-2"><span className="text-sm font-semibold text-[#d4c6a9]">إثبات التحويل *</span><input ref={fileInput} type="file" accept="image/jpeg,image/png,image/webp" onChange={event => selectProof(event.target.files?.[0])} className="block w-full text-sm text-[#c7baa0] file:ml-3 file:rounded-lg file:border-0 file:bg-[#c6a15b] file:px-4 file:py-2 file:font-bold file:text-white" />{proofPreview && <div className="relative w-fit"><img src={proofPreview} alt="معاينة إثبات التحويل" className="max-h-48 rounded-xl border border-white/10" /><button type="button" aria-label="إزالة الصورة" onClick={() => { setProofFile(null); setProofPreview(null); resetOcr(); if (fileInput.current) fileInput.current.value = ''; }} className="absolute -left-2 -top-2 rounded-full bg-red-600 p-1 text-white"><X className="h-4 w-4" /></button></div>}<p className="text-xs text-[#8f836c]">JPG أو PNG أو WebP، بحد أقصى 5 ميغابايت.</p></div>
                <PaymentProofFields value={proofFields} onChange={setProofFields} methodName={paymentMethods.find(method => method.id === Number(paymentMethodId))?.name ?? null} expectedAmount={Number(product.price_mru) || null} ocr={ocr} />
                <button type="submit" disabled={submitting || !currentUser || !selectedAccount || !proofFile} className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#c6a15b] px-5 py-3.5 font-black text-[#17130b] transition hover:bg-[#b78b43] disabled:cursor-not-allowed disabled:opacity-40">{submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}تأكيد الطلب وإرسال الإثبات</button>
              </form>
            )}
          </>
        )}
      </section>
    </main>
  );
}
