import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'wouter';
import { useAdminAuth } from '@/hooks/use-admin-auth';
import { AdminLayout } from '@/components/admin-layout';
import { supabase } from '@/lib/supabase';
import { storeConfig } from '@/lib/store-config';
import {
  BANK_LABELS, FLAG_LABELS, auditProof, detectBank, matchNotificationToOrders,
  normalizeReference, parseProofText, type AuditFlag, type BankKey,
} from '@/lib/payment-audit';
import {
  AlertTriangle, BellRing, CheckCircle2, Clock3, ExternalLink, Loader2,
  RefreshCw, ScanSearch, Search, Send, ShieldCheck, XCircle,
} from 'lucide-react';
import { toast } from 'sonner';

type Proof = {
  id: number; order_id: number; payment_method_id: number; amount: number;
  proof_url: string | null; reference_id: string | null; status: string; created_at: string;
  declared_amount?: number | null; transfer_date?: string | null; detected_bank?: string | null;
  file_hash?: string | null; audit_flags?: string[] | null; audit_score?: number | null;
  signed_url?: string;
};
type Order = { id: number; total_amount: number; status: string; customer_identifier: string | null; whatsapp: string | null; product_name_snapshot: string | null; created_at: string };
type Method = { id: number; name: string; code: string };

export default function AdminPaymentAudit() {
  useAdminAuth();
  const [proofs, setProofs] = useState<Proof[]>([]);
  const [orders, setOrders] = useState<Map<number, Order>>(new Map());
  const [methods, setMethods] = useState<Map<number, Method>>(new Map());
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('pending');
  const [bankFilter, setBankFilter] = useState<'all' | BankKey>('all');
  const [onlyFlagged, setOnlyFlagged] = useState(false);
  const [reviewingId, setReviewingId] = useState<number | null>(null);
  const [ocrText, setOcrText] = useState<Record<number, string>>({});
  const [notificationText, setNotificationText] = useState('');
  const [notificationResult, setNotificationResult] = useState<string>('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [proofResult, orderResult, methodResult] = await Promise.all([
        supabase.from('payment_proofs').select('*').order('created_at', { ascending: false }).limit(500),
        supabase.from('orders').select('id,total_amount,status,customer_identifier,whatsapp,product_name_snapshot,created_at').order('created_at', { ascending: false }).limit(500),
        supabase.from('payment_methods').select('id,name,code'),
      ]);
      if (proofResult.error) throw proofResult.error;
      if (orderResult.error) throw orderResult.error;
      if (methodResult.error) throw methodResult.error;
      const rawProofs = (proofResult.data || []) as Proof[];
      const withUrls = await Promise.all(rawProofs.map(async proof => {
        if (!proof.proof_url) return proof;
        const { data } = await supabase.storage.from('payment-proofs').createSignedUrl(proof.proof_url, 60 * 30);
        return { ...proof, signed_url: data?.signedUrl };
      }));
      setProofs(withUrls);
      setOrders(new Map(((orderResult.data || []) as Order[]).map(order => [order.id, order])));
      setMethods(new Map(((methodResult.data || []) as Method[]).map(method => [method.id, method])));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'تعذر تحميل قائمة التدقيق');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  /** Live audit per proof, including cross-order duplicate detection. */
  const audited = useMemo(() => proofs.map(proof => {
    const order = orders.get(proof.order_id);
    const method = methods.get(proof.payment_method_id);
    const otherHashes = new Set(proofs.filter(p => p.order_id !== proof.order_id && p.file_hash).map(p => p.file_hash as string));
    const otherReferences = new Set(proofs.filter(p => p.order_id !== proof.order_id && p.reference_id).map(p => normalizeReference(p.reference_id)));
    const result = auditProof({
      orderTotal: order?.total_amount ?? proof.amount,
      declaredAmount: proof.declared_amount ?? null,
      reference: proof.reference_id,
      transferDate: proof.transfer_date ?? null,
      methodName: method?.name ?? null,
      fileHash: proof.file_hash ?? null,
      knownFileHashes: otherHashes,
      knownReferences: otherReferences,
    });
    const ocr = ocrText[proof.id] ? parseProofText(ocrText[proof.id]) : null;
    const flags = [...result.flags];
    if (ocr && ocr.bank !== 'unknown' && result.bank !== 'unknown' && ocr.bank !== result.bank && !flags.includes('bank_mismatch')) flags.push('bank_mismatch');
    if (ocr && ocr.amount !== null && order && Math.abs(ocr.amount - order.total_amount) > 0.01 && !flags.includes('amount_mismatch')) flags.push('amount_mismatch');
    return { proof, order, method, flags, score: result.score, bank: result.bank, ocr };
  }), [proofs, orders, methods, ocrText]);

  const filtered = useMemo(() => audited.filter(({ proof, order, flags, bank }) => {
    if (statusFilter !== 'all' && proof.status !== statusFilter) return false;
    if (bankFilter !== 'all' && bank !== bankFilter) return false;
    if (onlyFlagged && flags.length === 0) return false;
    const term = search.trim().toLowerCase();
    if (!term) return true;
    return [String(proof.order_id), proof.reference_id || '', order?.customer_identifier || '', order?.whatsapp || '', order?.product_name_snapshot || '']
      .some(value => value.toLowerCase().includes(term));
  }), [audited, statusFilter, bankFilter, onlyFlagged, search]);

  const stats = useMemo(() => ({
    pending: audited.filter(item => item.proof.status === 'pending').length,
    flagged: audited.filter(item => item.proof.status === 'pending' && item.flags.length > 0).length,
    duplicates: audited.filter(item => item.flags.includes('duplicate_file') || item.flags.includes('duplicate_reference')).length,
    approved: audited.filter(item => item.proof.status === 'approved').length,
  }), [audited]);

  const review = async (proof: Proof, flags: AuditFlag[], newStatus: 'approved' | 'rejected') => {
    if (newStatus === 'approved' && flags.length > 0 &&
      !confirm(`تنبيه تدقيق: ${flags.map(flag => FLAG_LABELS[flag]).join('، ')}. الاعتماد رغم ذلك؟`)) return;
    setReviewingId(proof.id);
    try {
      const { error } = await supabase.from('payment_proofs')
        .update({ status: newStatus, updated_at: new Date().toISOString() }).eq('id', proof.id);
      if (error) throw error;
      toast.success(newStatus === 'approved' ? 'تم اعتماد إثبات الدفع' : 'تم رفض إثبات الدفع');
      await load();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'تعذر تحديث الإثبات');
    } finally {
      setReviewingId(null);
    }
  };

  const matchNotification = () => {
    const pending = [...orders.values()].filter(order => order.status === 'pending');
    const references = new Map(proofs.map(proof => [proof.order_id, proof.reference_id]));
    const { extracted, candidateOrderIds } = matchNotificationToOrders(
      notificationText,
      pending.map(order => ({ id: order.id, total_amount: order.total_amount, reference: references.get(order.id) ?? null })),
    );
    setNotificationResult(
      `استُخرج: البنك ${BANK_LABELS[extracted.bank]}، المبلغ ${extracted.amount ?? 'غير مذكور'}، المرجع ${extracted.reference ?? 'غير مذكور'}. ` +
      (candidateOrderIds.length
        ? `طلبات مرشحة للمطابقة: ${candidateOrderIds.map(id => `#${id}`).join('، ')} — راجع الإثبات يدوياً قبل الاعتماد.`
        : 'لا طلبات معلقة مطابقة بالمبلغ أو المرجع.'),
    );
  };

  const telegramEnabled = storeConfig.features.ownerOrderNotification.enabled;

  return (
    <AdminLayout>
      <div className="flex flex-col gap-6" dir="rtl">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="mb-2 text-xs tracking-[.2em] text-[#d7b86f]">AMIR SHOP • PAYMENT AUDIT</p>
            <h1 className="text-2xl font-black text-white md:text-3xl">تدقيق المدفوعات</h1>
            <p className="mt-2 max-w-2xl text-sm leading-7 text-[#a99b7e]">
              مطابقة إثباتات بنكيلي ومصرفي والسداد وBinance مع الطلب والمبلغ والرقم المرجعي، وكشف التكرار وعلامات الاشتباه قبل الاعتماد. لا اعتماد تلقائياً أبداً.
            </p>
          </div>
          <button onClick={() => void load()} disabled={loading} className="inline-flex items-center gap-2 self-start rounded-xl border border-white/10 px-4 py-2.5 text-xs font-bold text-slate-200 hover:bg-white/5 disabled:opacity-40">
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />تحديث
          </button>
        </div>

        <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {[
            { label: 'بانتظار المراجعة', value: stats.pending, icon: Clock3, style: 'text-amber-300' },
            { label: 'معلقة مع علامات اشتباه', value: stats.flagged, icon: AlertTriangle, style: 'text-red-300' },
            { label: 'تكرار مكتشف', value: stats.duplicates, icon: ScanSearch, style: 'text-violet-300' },
            { label: 'معتمدة', value: stats.approved, icon: CheckCircle2, style: 'text-emerald-300' },
          ].map(({ label, value, icon: Icon, style }) => (
            <div key={label} className="rounded-2xl border border-[#c6a15b]/15 bg-[#100e14] p-4">
              <Icon className={`h-5 w-5 ${style}`} />
              <p className="mt-3 text-2xl font-black text-white">{loading ? '—' : value}</p>
              <p className="mt-1 text-xs text-[#a99b7e]">{label}</p>
            </div>
          ))}
        </section>

        {/* Telegram instant notifications + future phone-notification reader */}
        <section className="grid gap-4 lg:grid-cols-2">
          <div className="rounded-2xl border border-[#c6a15b]/15 bg-[#100e14] p-5">
            <h2 className="flex items-center gap-2 font-black text-white"><Send className="h-5 w-5 text-[#d7b86f]" />إشعارات تيليجرام الفورية</h2>
            <p className="mt-2 text-xs leading-7 text-[#a99b7e]">
              نظام إشعار صاحب المتجر بكل طلب جديد وإجراءات سريعة عبر تيليجرام يعمل من الخادم (Edge Function) حتى لا يظهر توكن البوت في المتصفح.
            </p>
            <span className={`mt-3 inline-flex rounded-full border px-3 py-1.5 text-[11px] font-black ${telegramEnabled ? 'border-emerald-400/35 bg-emerald-400/10 text-emerald-200' : 'border-[#d7b86f]/35 bg-[#d7b86f]/10 text-[#ecd28f]'}`}>
              {telegramEnabled ? 'مفعّلة' : 'ستتوفر قريباً — بانتظار ربط البوت من الخادم'}
            </span>
          </div>
          <div className="rounded-2xl border border-violet-400/20 bg-gradient-to-br from-[#170f2e] to-[#0d0c10] p-5">
            <h2 className="flex items-center gap-2 font-black text-white"><BellRing className="h-5 w-5 text-violet-300" />مطابقة إشعارات الدفع الواصلة لهاتفك</h2>
            <p className="mt-2 text-xs leading-7 text-[#b7aa8e]">
              مدخل النظام جاهز: الصق نص إشعار الدفع الآن للمطابقة الفورية مع الطلبات المعلقة. القراءة التلقائية من الهاتف ستتوفر قريباً، ولا تُعتمد أي دفعة دون مراجعتك.
            </p>
            <textarea value={notificationText} onChange={event => setNotificationText(event.target.value)} rows={3}
              placeholder="الصق نص إشعار بنكيلي / مصرفي / السداد هنا…"
              className="mt-3 w-full rounded-xl border border-white/10 bg-black/30 px-3 py-2.5 text-xs text-white outline-none placeholder:text-[#756b57] focus:border-violet-400" />
            <button onClick={matchNotification} disabled={!notificationText.trim()}
              className="mt-3 rounded-xl bg-gradient-to-r from-[#e4c77f] to-[#b78b43] px-5 py-2.5 text-xs font-black text-[#17130b] transition hover:brightness-110 disabled:opacity-40">
              مطابقة مع الطلبات المعلقة
            </button>
            {notificationResult && <p role="status" className="mt-3 rounded-xl border border-violet-400/25 bg-violet-400/[.07] px-3 py-2.5 text-[11px] leading-6 text-violet-100">{notificationResult}</p>}
          </div>
        </section>

        {/* Filters */}
        <section className="flex flex-col gap-3 rounded-2xl border border-white/10 bg-card p-4 lg:flex-row lg:items-center">
          <label className="flex min-w-0 flex-1 items-center gap-2 rounded-xl border border-white/10 bg-black/20 px-3 py-2.5">
            <Search className="h-4 w-4 shrink-0 text-[#95886e]" />
            <input value={search} onChange={event => setSearch(event.target.value)} placeholder="ابحث برقم الطلب أو المرجع أو العميل…"
              className="w-full bg-transparent text-sm text-white outline-none placeholder:text-[#756b57]" />
          </label>
          <div className="flex flex-wrap gap-2">
            {[['pending', 'بانتظار المراجعة'], ['approved', 'معتمدة'], ['rejected', 'مرفوضة'], ['all', 'الكل']].map(([value, label]) => (
              <button key={value} onClick={() => setStatusFilter(value)}
                className={`rounded-lg px-3.5 py-2 text-xs font-bold transition ${statusFilter === value ? 'bg-[#c6a15b] text-[#17130b]' : 'border border-white/10 text-slate-300 hover:bg-white/5'}`}>{label}</button>
            ))}
            <select value={bankFilter} onChange={event => setBankFilter(event.target.value as 'all' | BankKey)}
              aria-label="تصفية حسب البنك" className="rounded-lg border border-white/10 bg-background px-3 py-2 text-xs font-bold text-white">
              <option value="all">كل البنوك</option>
              {(Object.keys(BANK_LABELS) as BankKey[]).map(key => <option key={key} value={key}>{BANK_LABELS[key]}</option>)}
            </select>
            <button onClick={() => setOnlyFlagged(value => !value)} aria-pressed={onlyFlagged}
              className={`rounded-lg px-3.5 py-2 text-xs font-bold transition ${onlyFlagged ? 'bg-red-500/20 text-red-200 border border-red-400/40' : 'border border-white/10 text-slate-300 hover:bg-white/5'}`}>
              علامات اشتباه فقط
            </button>
          </div>
        </section>

        {/* Queue */}
        {loading ? (
          <div className="flex justify-center py-16"><Loader2 className="h-8 w-8 animate-spin text-[#d7b86f]" /></div>
        ) : filtered.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#c6a15b]/20 bg-[#100e14] py-16 text-center">
            <ShieldCheck className="mx-auto h-10 w-10 text-[#d7b86f]" />
            <p className="mt-4 text-sm font-bold text-white">لا إثباتات مطابقة</p>
            <p className="mt-1 text-xs text-[#a99b7e]">ستظهر هنا إثباتات الدفع فور رفعها من العملاء.</p>
          </div>
        ) : (
          <div className="grid gap-4">
            {filtered.map(({ proof, order, method, flags, score, bank, ocr }) => (
              <article key={proof.id} className={`rounded-3xl border bg-[#100e14] p-5 shadow-[0_16px_40px_rgba(0,0,0,.3)] ${flags.length ? 'border-red-400/25' : 'border-[#c6a15b]/15'}`}>
                <div className="grid gap-5 lg:grid-cols-[220px_1fr]">
                  <div>
                    {proof.signed_url ? (
                      <a href={proof.signed_url} target="_blank" rel="noreferrer" className="group relative block overflow-hidden rounded-2xl border border-white/10">
                        <img src={proof.signed_url} alt={`إثبات دفع الطلب ${proof.order_id}`} className="max-h-64 w-full bg-black/40 object-contain" />
                        <span className="absolute inset-0 flex items-center justify-center bg-black/45 opacity-0 transition group-hover:opacity-100"><ExternalLink className="h-6 w-6 text-white" /></span>
                      </a>
                    ) : <div className="flex h-40 items-center justify-center rounded-2xl border border-dashed border-white/10 text-xs text-[#95886e]">لا صورة مرفقة</div>}
                    <p className="mt-2 text-center text-[10px] text-[#756b57]">{new Date(proof.created_at).toLocaleString('fr-FR')}</p>
                  </div>

                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link href="/admin/orders" className="text-base font-black text-white hover:text-[#ecd28f]">طلب #{proof.order_id}</Link>
                      <span className="rounded-full border border-[#c6a15b]/30 bg-[#c6a15b]/10 px-2.5 py-1 text-[10px] font-black text-[#ecd28f]">{BANK_LABELS[bank]}</span>
                      <span className={`rounded-full border px-2.5 py-1 text-[10px] font-black ${score >= 85 ? 'border-emerald-400/35 bg-emerald-400/10 text-emerald-200' : score >= 55 ? 'border-amber-400/35 bg-amber-400/10 text-amber-200' : 'border-red-400/35 bg-red-400/10 text-red-200'}`}>
                        مطابقة {score}٪
                      </span>
                      <span className="rounded-full border border-white/10 px-2.5 py-1 text-[10px] font-bold text-slate-300">{proof.status}</span>
                    </div>

                    <dl className="mt-4 grid grid-cols-2 gap-3 text-xs sm:grid-cols-4">
                      <div><dt className="text-[#95886e]">إجمالي الطلب</dt><dd className="mt-1 font-black text-white">{(order?.total_amount ?? proof.amount).toLocaleString('fr-FR')} MRU</dd></div>
                      <div><dt className="text-[#95886e]">المبلغ المصرّح</dt><dd className="mt-1 font-black text-white">{proof.declared_amount != null ? `${Number(proof.declared_amount).toLocaleString('fr-FR')} MRU` : 'غير مذكور'}</dd></div>
                      <div><dt className="text-[#95886e]">الرقم المرجعي</dt><dd className="mt-1 break-all font-mono font-bold text-white">{proof.reference_id || 'غير مذكور'}</dd></div>
                      <div><dt className="text-[#95886e]">وسيلة الدفع</dt><dd className="mt-1 font-bold text-white">{method?.name || '—'}</dd></div>
                      <div><dt className="text-[#95886e]">العميل</dt><dd className="mt-1 break-all font-mono text-white">{order?.customer_identifier || '—'}</dd></div>
                      <div><dt className="text-[#95886e]">المنتج</dt><dd className="mt-1 font-bold text-white">{order?.product_name_snapshot || '—'}</dd></div>
                      <div><dt className="text-[#95886e]">تاريخ التحويل</dt><dd className="mt-1 font-bold text-white">{proof.transfer_date || 'غير مذكور'}</dd></div>
                      <div><dt className="text-[#95886e]">بصمة الصورة</dt><dd className="mt-1 break-all font-mono text-[10px] text-[#b7aa8e]">{proof.file_hash ? `${proof.file_hash.slice(0, 16)}…` : 'غير محسوبة'}</dd></div>
                    </dl>

                    {flags.length > 0 ? (
                      <ul className="mt-4 flex flex-wrap gap-2" aria-label="علامات الاشتباه">
                        {flags.map(flag => (
                          <li key={flag} className="inline-flex items-center gap-1.5 rounded-full border border-red-400/30 bg-red-400/[.08] px-3 py-1.5 text-[11px] font-bold text-red-200">
                            <AlertTriangle className="h-3.5 w-3.5" />{FLAG_LABELS[flag]}
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-400/[.08] px-3 py-1.5 text-[11px] font-bold text-emerald-200">
                        <CheckCircle2 className="h-3.5 w-3.5" />لا علامات اشتباه — راجع الصورة ثم اعتمد يدوياً
                      </p>
                    )}

                    <details className="mt-4 rounded-xl border border-white/[.07] bg-black/20 p-3">
                      <summary className="cursor-pointer text-xs font-bold text-[#d8c9a3]">استخراج من نص الإثبات (OCR / لصق نص)</summary>
                      <textarea value={ocrText[proof.id] || ''} onChange={event => setOcrText(prev => ({ ...prev, [proof.id]: event.target.value }))}
                        rows={3} placeholder="الصق نص الإثبات المستخرج بـ OCR هنا للمقارنة التلقائية…"
                        className="mt-3 w-full rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-xs text-white outline-none placeholder:text-[#756b57] focus:border-[#d7b86f]" />
                      {ocr && <p className="mt-2 text-[11px] leading-6 text-[#b7aa8e]">المستخرج: البنك {BANK_LABELS[ocr.bank]}، المبلغ {ocr.amount ?? 'غير مذكور'}، المرجع {ocr.reference ?? 'غير مذكور'}، التاريخ {ocr.date ?? 'غير مذكور'}.</p>}
                    </details>

                    {proof.status === 'pending' && (
                      <div className="mt-5 flex flex-wrap gap-3">
                        <button onClick={() => void review(proof, flags, 'approved')} disabled={reviewingId === proof.id}
                          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#e4c77f] to-[#b78b43] px-6 py-3 text-xs font-black text-[#17130b] transition hover:brightness-110 disabled:opacity-40">
                          {reviewingId === proof.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}اعتماد الدفع
                        </button>
                        <button onClick={() => void review(proof, flags, 'rejected')} disabled={reviewingId === proof.id}
                          className="inline-flex items-center gap-2 rounded-xl border border-red-400/30 bg-red-400/10 px-6 py-3 text-xs font-black text-red-200 transition hover:bg-red-400/20 disabled:opacity-40">
                          <XCircle className="h-4 w-4" />رفض الإثبات
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
