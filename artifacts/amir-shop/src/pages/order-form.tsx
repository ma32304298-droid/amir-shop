import { useTranslation } from 'react-i18next';
import { useEffect, useState, useRef } from 'react';
import { useParams, Link } from 'wouter';
import { supabase } from '@/lib/supabase';
import { Database } from '@/lib/database.types';
import { motion } from 'framer-motion';
import { ArrowLeft, CheckCircle2, AlertCircle, Copy, Loader2, Upload, ImageIcon, X } from 'lucide-react';
import { toast } from 'sonner';
import { PaymentProofFields, type ProofAuditFieldsValue } from '@/components/payment-proof-fields';
import { submitPaymentProof } from '@/lib/submit-payment-proof';
import { compressProofImage } from '@/lib/compress-proof';
import { LoginGate } from '@/components/login-gate';

type Game = Database['public']['Tables']['games']['Row'];
type Package = Database['public']['Tables']['packages']['Row'];

export default function OrderForm() {
  const { gameId, packageId } = useParams<{ gameId: string; packageId: string }>();
  const { t } = useTranslation();

  const [game, setGame] = useState<Game | null>(null);
  const [pkg, setPkg] = useState<Package | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  // Order form fields
  const [userId, setUserId] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [orderId, setOrderId] = useState<number | null>(null);
  const [orderTotal, setOrderTotal] = useState<number | null>(null);
  const [pendingProofPath, setPendingProofPath] = useState<string | null>(null);

  // Proof upload fields
  const [proofFile, setProofFile] = useState<File | null>(null);
  const [proofPreview, setProofPreview] = useState<string | null>(null);
  const [proofUploaded, setProofUploaded] = useState(false);
  const [paymentMethods, setPaymentMethods] = useState<Array<{id:number; name:string; code:string}>>([]);
  const [paymentMethodId, setPaymentMethodId] = useState('');
  const [proofFields, setProofFields] = useState<ProofAuditFieldsValue>({ reference: '', declaredAmount: '', transferDate: '' });
  const [accounts, setAccounts] = useState<Array<{payment_method_id:number|null; account_name:string; account_number:string|null; qr_image:string|null}>>([]);
  const [currentUser, setCurrentUser] = useState<{id:string}|null>(null);
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let alive = true;
    async function loadData() {
      if (!gameId || !packageId) {
        setLoadError('رابط الباقة غير صالح.');
        setLoading(false);
        return;
      }
      try {
        const gameNumber = Number(gameId);
        const packageNumber = Number(packageId);
        if (!Number.isSafeInteger(gameNumber) || !Number.isSafeInteger(packageNumber) || gameNumber <= 0 || packageNumber <= 0) {
          throw new Error('رابط اللعبة أو الباقة غير صالح.');
        }
        const userResult = await supabase.auth.getUser();
        if (!userResult.data.user) {
          if (alive) { setCurrentUser(null); setLoading(false); }
          return;
        }
        const [gameResult, packageResult, methodsResult, accountsResult] = await Promise.all([
          supabase.from('games').select('*').eq('id', gameNumber).eq('active', true).maybeSingle(),
          supabase.from('packages').select('*').eq('id', packageNumber).eq('game_id', gameNumber).eq('active', true).eq('currency', 'MRU').gt('price', 0).maybeSingle(),
          supabase.from('payment_methods').select('id,name,code').eq('active', true).order('name'),
          supabase.from('payment_accounts').select('payment_method_id,account_name,account_number,qr_image').eq('is_active', true),
        ]);
        if (gameResult.error) throw gameResult.error;
        if (packageResult.error) throw packageResult.error;
        if (userResult.error) throw userResult.error;
        if (methodsResult.error) throw methodsResult.error;
        if (accountsResult.error) throw accountsResult.error;
        if (!alive) return;
        setCurrentUser(userResult.data.user ? { id: userResult.data.user.id } : null);
        const paymentAccounts = accountsResult.data || [];
        setAccounts(paymentAccounts);
        const configuredIds = new Set(paymentAccounts.map(account => account.payment_method_id).filter((id): id is number => typeof id === 'number'));
        const availableMethods = (methodsResult.data || []).filter(method => configuredIds.has(method.id));
        setPaymentMethods(availableMethods);
        if (availableMethods.length) setPaymentMethodId(String(availableMethods[0].id));
        setGame(gameResult.data);
        setPkg(packageResult.data);
      } catch (error) {
        console.error('Could not load checkout data:', error);
        if (alive) setLoadError('تعذر تحميل بيانات الطلب. تحقق من الاتصال ثم حاول مرة أخرى.');
      } finally {
        if (alive) setLoading(false);
      }
    }
    void loadData();
    return () => { alive = false; };
  }, [gameId, packageId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!game || !pkg) return;
    if (!currentUser) { toast.error('سجّل دخولك أولًا لإكمال الطلب'); return; }
    if (!userId.trim()) { toast.error('أدخل معرّف اللاعب بشكل صحيح.'); return; }
    if (pkg.currency !== 'MRU' || typeof pkg.price !== 'number' || !Number.isFinite(pkg.price) || pkg.price <= 0) { toast.error('السعر غير متوفر حاليًا بالأوقية الجديدة. تواصل مع المتجر.'); return; }
    if (!paymentMethodId) { toast.error('اختر طريقة الدفع'); return; }
    if (!accounts.some(a => a.payment_method_id === Number(paymentMethodId))) { toast.error('طريقة الدفع هذه غير مجهزة بحساب استقبال حاليًا'); return; }
    if (!proofFile) {
      toast.error('أرفق صورة إثبات التحويل قبل إرسال الطلب.');
      return;
    }


    setSubmitting(true);
    try {
      let activeOrderId = orderId;
      let activeOrderTotal = orderTotal;
      if (!activeOrderId) {
        const combinedNotes = notes.trim() || null;
        const { data: orderData, error: orderError } = await supabase.from('orders').insert({
          user_id: currentUser.id,
          customer_identifier: userId.trim(),
          game_id: game.id,
          package_id: pkg.id,
          quantity: 1,
          whatsapp: whatsapp.trim() || null,
          notes: combinedNotes,
          currency: 'MRU',
          status: 'pending',
        }).select('id,total_amount').single();
        if (orderError) throw orderError;
        activeOrderId = orderData.id;
        setOrderId(activeOrderId);
        activeOrderTotal = Number(orderData.total_amount);
        setOrderTotal(activeOrderTotal);
      }

      if (activeOrderTotal === null || !Number.isFinite(activeOrderTotal) || activeOrderTotal <= 0) {
        throw new Error('تعذر التحقق من إجمالي الطلب من الخادم. أعد المحاولة.');
      }

      let filePath = pendingProofPath;
      if (!filePath) {
        // Compress large phone photos first (text stays legible);
        // falls back to the original file on any failure.
        const uploadFile = await compressProofImage(proofFile);
        const ext = uploadFile.name.split('.').pop()?.toLowerCase() || 'png';
        filePath = `${currentUser.id}/${activeOrderId}/${crypto.randomUUID()}.${ext}`;
        const { error: uploadError } = await supabase.storage.from('payment-proofs').upload(filePath, uploadFile, { upsert: false, contentType: uploadFile.type });
        if (uploadError) throw uploadError;
        setPendingProofPath(filePath);
      }

      const { data: existingProof, error: existingProofError } = await supabase
        .from('payment_proofs').select('id').eq('order_id', activeOrderId).eq('proof_url', filePath).maybeSingle();
      if (existingProofError) throw existingProofError;
      if (!existingProof) {
        await submitPaymentProof({
          orderId: activeOrderId,
          paymentMethodId: Number(paymentMethodId),
          methodName: paymentMethods.find(m => m.id === Number(paymentMethodId))?.name ?? null,
          orderTotal: activeOrderTotal,
          proofPath: filePath,
          proofFile,
          fields: proofFields,
        });
      }
      setProofUploaded(true);
      toast.success(t('order.success'));
      void import('@/components/heavy-fx').then(m => m.fireGoldConfetti()).catch(() => {});
    } catch (err: any) {
      toast.error(err.message || t('common.error'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleFileSelect = (file: File) => {
    if (!['image/jpeg','image/png','image/webp'].includes(file.type) || file.size > 5 * 1024 * 1024) {
      toast.error('اختر صورة JPG أو PNG أو WebP بحجم لا يتجاوز 5 ميغابايت');
      return;
    }
    setProofFile(file);
    const reader = new FileReader();
    reader.onload = (e) => setProofPreview(e.target?.result as string);
    reader.readAsDataURL(file);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFileSelect(file);
  };


  if (loading) return (
    <div className="flex-1 w-full flex items-center justify-center">
      <Loader2 className="w-8 h-8 animate-spin text-primary" />
    </div>
  );
  if (!loading && !currentUser) return <main dir="rtl" className="mx-auto flex w-full max-w-xl flex-1 flex-col justify-center px-4 py-16"><LoginGate title="إتمام الطلب للمسجلين" /><Link href="/games" className="mt-6 text-center text-sm font-bold text-[#d9b96e] hover:underline">العودة لقسم الألعاب</Link></main>;
  if (loadError || !game || !pkg) return <div dir="rtl" className="mx-auto flex w-full max-w-xl flex-1 flex-col items-center justify-center px-4 py-16 text-center"><AlertCircle className="mb-4 h-10 w-10 text-amber-300" /><h2 className="text-xl font-bold text-white">{loadError ? 'تعذر فتح صفحة الطلب' : 'هذه الباقة غير متاحة حاليًا'}</h2><p className="mt-3 text-sm leading-7 text-muted-foreground">{loadError || 'قد تكون الباقة غير معتمدة أو تم إيقافها مؤقتًا. لن نعرض سعرًا غير مؤكد.'}</p><Link href="/" className="mt-6 rounded-xl bg-primary px-5 py-3 font-bold text-white">العودة إلى المتجر</Link></div>;

  return (
    <div className="flex-1 w-full max-w-4xl mx-auto px-4 py-8">
      {!orderId && (
        <div className="mb-8">
          <Link href={`/games/${game.id}`} className="text-muted-foreground hover:text-primary flex items-center gap-2 w-fit">
            <ArrowLeft className="w-4 h-4" />
            {t('common.cancel')}
          </Link>
        </div>
      )}

      <div className="grid md:grid-cols-5 gap-8">
        {/* Summary sidebar */}
        <div className="md:col-span-2 flex flex-col gap-4">
          <div className="p-6 rounded-2xl bg-card border border-white/10 sticky top-24">
            <h3 className="font-bold text-lg mb-6 border-b border-white/10 pb-4">{t('order.package')}</h3>
            <div className="flex items-center gap-4 mb-6">
              <div className="w-16 h-16 rounded-lg overflow-hidden bg-muted flex-shrink-0">
                {game.image && <img src={game.image.startsWith('http') ? game.image : `${import.meta.env.BASE_URL}${game.image.startsWith('/') ? game.image.slice(1) : game.image}`} alt={game.name} loading="lazy" decoding="async" className="w-full h-full object-cover" />}
              </div>
              <div>
                <div className="text-sm text-muted-foreground">{game.name}</div>
                <div className="font-bold text-white">{pkg.amount} {pkg.name}</div>
              </div>
            </div>
            <div className="pt-4 border-t border-white/10 flex justify-between items-center text-lg">
              <span className="text-muted-foreground">{t('order.total')}</span>
              <span className="font-black text-secondary">{pkg.currency === 'MRU' && typeof pkg.price === 'number' && pkg.price > 0 ? `${pkg.price.toLocaleString('fr-FR')} MRU` : 'السعر غير متوفر بالأوقية'}</span>
            </div>
          </div>
        </div>

        {/* Main content area */}
        <div className="md:col-span-3">

          {/* ── Step 1: Order form ── */}
          {!orderId && (
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              className="p-6 sm:p-8 rounded-2xl bg-card border border-white/10 shadow-2xl"
            >
              <h2 className="text-2xl font-bold mb-8 text-white">{t('order.title')}</h2>
              {!currentUser && <div className="mb-5 p-4 rounded-xl border border-amber-500/30 bg-amber-500/10 text-amber-200 text-sm">يجب تسجيل الدخول أولًا لإتمام الطلب. <Link href="/account" className="underline font-bold">تسجيل الدخول أو إنشاء حساب</Link></div>}
              {(pkg.currency !== 'MRU' || typeof pkg.price !== 'number' || pkg.price <= 0) && <div className="mb-5 rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-200">هذه الباقة لا تحتوي سعرًا معتمدًا بالأوقية الجديدة، لذلك لن نستقبل طلبًا بسعر غير واضح.</div>}
              {paymentMethods.length === 0 && <div role="status" className="mb-5 rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm leading-6 text-amber-100">الدفع غير متاح مؤقتًا: لم يضف المتجر حساب استقبال مفعّلًا بعد. لن يتم إنشاء طلب أو طلب تحويل منك حتى تجهيز وسيلة الدفع.</div>}
              <form onSubmit={handleSubmit} className="flex flex-col gap-6">
                <div className="flex flex-col gap-2">
                  <label htmlFor="userId" className="text-sm font-medium text-white/80">{t('order.playerId')} *</label>
                  <input
                    id="userId"
                    type="text"
                    required
                    value={userId}
                    onChange={(e) => setUserId(e.target.value)}
                    placeholder={t('order.playerIdPlaceholder')}
                    className="w-full bg-background border border-white/10 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all placeholder:text-white/20"
                  />
                </div>

                <div className="flex flex-col gap-2">
                  <label htmlFor="whatsapp" className="text-sm font-medium text-white/80">رقم واتساب (اختياري)</label>
                  <input
                    id="whatsapp"
                    type="tel"
                    value={whatsapp}
                    onChange={(e) => setWhatsapp(e.target.value)}
                    placeholder="مثال: 222..."
                    className="w-full bg-background border border-white/10 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all placeholder:text-white/20"
                  />
                </div>

                <div className="flex flex-col gap-2">
                  <label htmlFor="notes" className="text-sm font-medium text-white/80">ملاحظات إضافية (اختياري)</label>
                  <textarea
                    id="notes"
                    rows={3}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="أي تفاصيل تساعد في تنفيذ الطلب..."
                    className="w-full bg-background border border-white/10 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all placeholder:text-white/20 resize-none"
                  />
                </div>

                <div className="p-4 rounded-lg bg-secondary/10 border border-secondary/20 flex gap-3 text-sm text-secondary/90 mt-4">
                  <AlertCircle className="w-5 h-5 flex-shrink-0" />
                  <p>تأكد من صحة معرّف اللاعب قبل الإرسال. لا يمكن استرجاع الطلب إذا تم شحنه إلى معرّف خاطئ.</p>
                </div>

                {/* Payment method selector */}
                <div className="flex flex-col gap-2">
                  <label className="text-sm font-medium text-white/80">طريقة الدفع *</label>
                  <select value={paymentMethodId} onChange={e=>setPaymentMethodId(e.target.value)} required className="w-full rounded-xl bg-background border border-white/10 px-4 py-3 text-white">
                    {paymentMethods.map(m=><option key={m.id} value={m.id}>{m.name}</option>)}
                  </select>
                  {accounts.filter(a=>a.payment_method_id===Number(paymentMethodId)).map((a,i)=><div key={i} className="p-3 rounded-xl bg-secondary/10 border border-secondary/20 text-sm text-secondary"><p className="font-semibold">{a.account_name}</p>{a.account_number && <div className="mt-1 flex items-center gap-2"><p dir="ltr" className="font-mono text-base font-bold tracking-wide">{a.account_number}</p><button type="button" aria-label="نسخ رقم الحساب" onClick={() => { void navigator.clipboard?.writeText(a.account_number ?? '').then(() => toast.success('تم نسخ رقم الحساب')).catch(() => toast.error('تعذر النسخ، انسخه يدوياً')); }} className="inline-flex items-center gap-1 rounded-lg border border-secondary/30 px-2 py-1 text-[11px] font-bold hover:bg-secondary/10"><Copy className="h-3.5 w-3.5" />نسخ</button></div>}{a.qr_image && <a href={a.qr_image} target="_blank" rel="noreferrer" aria-label="تكبير رمز QR الدفع"><img src={a.qr_image} alt="QR الدفع" loading="lazy" className="mt-2 max-h-36 object-contain"/></a>}</div>)}
                </div>
                <PaymentProofFields value={proofFields} onChange={setProofFields} methodName={paymentMethods.find(m => m.id === Number(paymentMethodId))?.name ?? null} expectedAmount={typeof pkg.price === 'number' ? pkg.price : null} />
                {/* ── Payment proof upload ── */}
                <div className="flex flex-col gap-2 mt-2">
                  <label className="text-sm font-medium text-white/80">
                    {t('order.uploadProof')} *
                  </label>
                  <p className="text-xs text-muted-foreground -mt-1">{t('order.uploadProofDesc')}</p>

                  <div
                    onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
                    onDragLeave={() => setDragOver(false)}
                    onDrop={handleDrop}
                    onClick={() => fileInputRef.current?.click()}
                    className={`relative border-2 border-dashed rounded-xl cursor-pointer transition-all ${
                      dragOver
                        ? 'border-primary bg-primary/10 scale-[1.01]'
                        : proofFile
                        ? 'border-green-500/50 bg-green-500/5'
                        : 'border-white/20 bg-white/[0.02] hover:border-primary/50 hover:bg-primary/5'
                    }`}
                  >
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="sr-only"
                      onChange={(e) => e.target.files?.[0] && handleFileSelect(e.target.files[0])}
                    />

                    {proofFile && proofPreview ? (
                      <div className="relative p-4">
                        <img
                          src={proofPreview}
                          alt="Payment proof preview"
                          className="w-full max-h-56 object-contain rounded-lg"
                        />
                        <button
                          type="button"
                          onClick={(e) => { e.stopPropagation(); setProofFile(null); setProofPreview(null); }}
                          className="absolute top-6 right-6 w-7 h-7 rounded-full bg-red-500/80 text-white flex items-center justify-center hover:bg-red-500 transition-colors"
                        >
                          <X className="w-4 h-4" />
                        </button>
                        <div className="mt-3 text-center text-sm text-green-400 font-medium">{proofFile.name}</div>
                      </div>
                    ) : (
                      <div className="flex flex-col items-center justify-center py-12 px-4 text-center">
                        <div className="w-14 h-14 rounded-2xl bg-white/5 flex items-center justify-center mb-4 text-muted-foreground">
                          <ImageIcon className="w-7 h-7" />
                        </div>
                        <p className="text-sm text-white/60 mb-1">{t('order.uploadProofDrag')}</p>
                        <p className="text-xs text-muted-foreground">JPG, PNG أو WebP — حتى 5 MB</p>
                      </div>
                    )}
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting || !proofFile || !currentUser || pkg.currency !== 'MRU' || !paymentMethodId || !accounts.some(a=>a.payment_method_id===Number(paymentMethodId))}
                  className="w-full mt-4 py-4 rounded-xl bg-primary text-white font-bold text-lg hover:bg-primary/90 transition-all glow-primary flex justify-center items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {submitting ? (
                    <><Loader2 className="w-5 h-5 animate-spin" />{t('order.uploading')}</>
                  ) : (
                    <><Upload className="w-5 h-5" />{t('order.placeOrder')}</>
                  )}
                </button>
              </form>
            </motion.div>
          )}

          {orderId && !proofUploaded && (
            <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
              className="rounded-2xl border border-amber-500/25 bg-amber-500/10 p-6 text-center">
              <AlertCircle className="mx-auto mb-3 h-8 w-8 text-amber-300" />
              <h2 className="text-lg font-bold text-white">تم حفظ الطلب رقم #{orderId}، لكن إرسال إثبات الدفع لم يكتمل</h2>
              <p className="mt-2 text-sm leading-7 text-amber-100/80">لا تنشئ طلبًا جديدًا. اضغط إعادة المحاولة لإكمال رفع الإثبات وربطه بنفس الطلب.</p>
              <button type="button" onClick={() => void handleSubmit({ preventDefault: () => {} } as React.FormEvent)}
                disabled={submitting || !proofFile || !currentUser}
                className="mt-5 inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-6 py-3 font-bold text-white disabled:opacity-50">
                {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />} إعادة المحاولة
              </button>
            </motion.div>
          )}

          {/* ── Step 2: Final confirmation ── */}
          {orderId && proofUploaded && (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="p-6 sm:p-10 rounded-2xl bg-card border border-primary/30 shadow-[0_0_40px_rgba(124,58,237,0.15)] flex flex-col items-center text-center"
            >
              <div className="w-20 h-20 rounded-full bg-green-500/20 text-green-500 flex items-center justify-center mb-6">
                <CheckCircle2 className="w-10 h-10" />
              </div>

              <h2 className="text-2xl font-bold mb-3 text-white">{t('order.uploadSuccess')}</h2>
              <div className="font-mono text-3xl font-black text-primary mb-3">#{orderId}</div>
              <p className="text-muted-foreground mb-8">{t('order.uploadSuccessDesc')}</p>

              <div className="flex gap-4">
                <Link
                  href="/orders"
                  className="px-6 py-3 rounded-xl bg-primary text-white font-semibold hover:bg-primary/90 transition-colors glow-primary"
                >
                  متابعة طلباتي
                </Link>
                <Link
                  href="/"
                  className="px-6 py-3 rounded-xl bg-white/5 border border-white/10 text-white font-semibold hover:bg-white/10 transition-colors"
                >
                  العودة للمتجر
                </Link>
              </div>
            </motion.div>
          )}

        </div>
      </div>
    </div>
  );
}
