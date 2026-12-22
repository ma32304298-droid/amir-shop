import { Loader2, ScanText, ShieldCheck, TriangleAlert } from 'lucide-react';
import { BANK_LABELS, detectBank } from '@/lib/payment-audit';

export type ProofAuditFieldsValue = {
  reference: string;
  declaredAmount: string;
  transferDate: string;
};

export type ProofOcrState = {
  status: 'idle' | 'running' | 'done' | 'failed';
  progress: number;
  confidence: number | null;
  /** Fields the OCR filled automatically (customer may correct them). */
  autoFilled: { reference: boolean; amount: boolean; date: boolean; bank: boolean };
};

/**
 * Payment-proof data extracted AUTOMATICALLY from the uploaded screenshot
 * (client-side OCR) and shown for customer confirmation/correction.
 * The screenshot alone never approves an order; admin review decides.
 */
export function PaymentProofFields({
  value, onChange, methodName, expectedAmount, ocr,
}: {
  value: ProofAuditFieldsValue;
  onChange: (value: ProofAuditFieldsValue) => void;
  methodName: string | null;
  expectedAmount: number | null;
  ocr?: ProofOcrState;
}) {
  const bank = detectBank(methodName);
  const declared = Number(value.declaredAmount);
  const amountMismatch = expectedAmount !== null && value.declaredAmount.trim() !== '' &&
    Number.isFinite(declared) && Math.abs(declared - expectedAmount) > 0.01;
  const lowConfidence = ocr?.status === 'done' && ocr.confidence !== null && ocr.confidence < 55;

  const inputCls = 'rounded-xl border border-white/10 bg-black/20 px-4 py-3 text-white outline-none focus:border-sky-400/60';
  const autoBadge = (
    <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/30 bg-emerald-400/10 px-2 py-0.5 text-[10px] font-black text-emerald-300">
      <ScanText className="h-3 w-3" />مستخرج من الصورة
    </span>
  );

  return (
    <fieldset className="rounded-2xl border border-sky-400/20 bg-sky-400/[.04] p-4">
      <legend className="inline-flex items-center gap-2 px-1 text-sm font-black text-sky-200">
        <ShieldCheck className="h-4 w-4" />بيانات التحقق من الدفع
      </legend>

      {ocr?.status === 'running' && (
        <p role="status" className="mb-4 flex items-center gap-2 rounded-xl border border-sky-400/25 bg-sky-400/10 px-3 py-2.5 text-[12px] font-bold text-sky-100">
          <Loader2 className="h-4 w-4 animate-spin" />
          نقرأ بيانات التحويل من صورتك تلقائياً{ocr.progress > 0 ? `… ${ocr.progress}%` : '…'} الصورة لا تغادر جهازك.
        </p>
      )}
      {ocr?.status === 'done' && !lowConfidence && (
        <p role="status" className="mb-4 rounded-xl border border-emerald-400/25 bg-emerald-400/10 px-3 py-2.5 text-[12px] font-bold leading-6 text-emerald-100">
          استخرجنا بيانات التحويل من الصورة وملأنا الحقول. راجعها وصحّح أي خطأ قبل الإرسال، والاعتماد النهائي بعد مراجعة الإدارة.
        </p>
      )}
      {lowConfidence && (
        <p role="alert" className="mb-4 flex items-start gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2.5 text-[12px] font-bold leading-6 text-amber-100">
          <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" />
          قراءة الصورة غير واضحة بما يكفي. تأكد من الحقول بنفسك أو ارفع صورة أوضح لإشعار {bank !== 'unknown' ? BANK_LABELS[bank] : 'البنك'}.
        </p>
      )}
      {ocr?.status === 'failed' && (
        <p role="alert" className="mb-4 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2.5 text-[12px] font-bold leading-6 text-amber-100">
          تعذّرت القراءة التلقائية هذه المرة. املأ الحقول كما تظهر في إشعار التحويل.
        </p>
      )}
      {(!ocr || ocr.status === 'idle') && (
        <p className="mb-4 text-[11px] leading-6 text-sky-100/60">
          ارفع صورة إثبات التحويل وسنستخرج الرقم المرجعي والمبلغ والتاريخ منها تلقائياً.
        </p>
      )}

      <div className="grid gap-4 sm:grid-cols-3">
        <label className="flex flex-col gap-2 text-sm font-semibold text-sky-100/90">
          <span className="flex flex-wrap items-center gap-2">الرقم المرجعي للتحويل *{ocr?.autoFilled.reference && autoBadge}</span>
          <input required value={value.reference} onChange={event => onChange({ ...value, reference: event.target.value })}
            placeholder="يُملأ من الصورة تلقائياً" autoComplete="off" dir="ltr" className={`${inputCls} text-left`} />
        </label>
        <label className="flex flex-col gap-2 text-sm font-semibold text-sky-100/90">
          <span className="flex flex-wrap items-center gap-2">المبلغ المحوّل (MRU) *{ocr?.autoFilled.amount && autoBadge}</span>
          <input required type="number" min="0" step="any" inputMode="decimal" value={value.declaredAmount}
            onChange={event => onChange({ ...value, declaredAmount: event.target.value })}
            placeholder={expectedAmount !== null ? String(expectedAmount) : ''} className={inputCls} />
        </label>
        <label className="flex flex-col gap-2 text-sm font-semibold text-sky-100/90">
          <span className="flex flex-wrap items-center gap-2">تاريخ التحويل{ocr?.autoFilled.date && autoBadge}</span>
          <input type="date" value={value.transferDate} onChange={event => onChange({ ...value, transferDate: event.target.value })} className={inputCls} />
        </label>
      </div>
      {amountMismatch && (
        <p role="alert" className="mt-3 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-[11px] font-semibold text-amber-200">
          تنبيه: المبلغ لا يطابق إجمالي الطلب ({expectedAmount?.toLocaleString('fr-FR')} MRU). تأكد قبل الإرسال.
        </p>
      )}
    </fieldset>
  );
}
