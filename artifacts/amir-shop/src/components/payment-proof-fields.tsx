import { ShieldCheck } from 'lucide-react';
import { BANK_LABELS, detectBank } from '@/lib/payment-audit';

export type ProofAuditFieldsValue = {
  reference: string;
  declaredAmount: string;
  transferDate: string;
};

/**
 * Structured payment-proof data the customer fills alongside the screenshot,
 * so the admin audit can match amount + reference + bank automatically.
 * The screenshot alone never approves an order.
 */
export function PaymentProofFields({
  value, onChange, methodName, expectedAmount,
}: {
  value: ProofAuditFieldsValue;
  onChange: (value: ProofAuditFieldsValue) => void;
  methodName: string | null;
  expectedAmount: number | null;
}) {
  const bank = detectBank(methodName);
  const declared = Number(value.declaredAmount);
  const amountMismatch = expectedAmount !== null && value.declaredAmount.trim() !== '' &&
    Number.isFinite(declared) && Math.abs(declared - expectedAmount) > 0.01;

  const inputCls = 'rounded-xl border border-white/10 bg-black/20 px-4 py-3 text-white outline-none focus:border-[#d7b86f]';
  return (
    <fieldset className="rounded-2xl border border-[#c6a15b]/20 bg-[#c6a15b]/[.04] p-4">
      <legend className="inline-flex items-center gap-2 px-1 text-sm font-black text-[#ecd28f]">
        <ShieldCheck className="h-4 w-4" />بيانات التحقق من الدفع
      </legend>
      <p className="mb-4 text-[11px] leading-6 text-[#a99b7e]">
        املأ بيانات التحويل كما تظهر في إشعار {bank !== 'unknown' ? BANK_LABELS[bank] : 'البنك'}.
        تساعدنا على مطابقة دفعتك بسرعة، ويبقى الاعتماد النهائي بعد مراجعة الإدارة.
      </p>
      <div className="grid gap-4 sm:grid-cols-3">
        <label className="flex flex-col gap-2 text-sm font-semibold text-[#d4c6a9]">
          الرقم المرجعي للتحويل *
          <input required value={value.reference} onChange={event => onChange({ ...value, reference: event.target.value })}
            placeholder="رقم العملية في الإشعار" autoComplete="off" className={inputCls} />
        </label>
        <label className="flex flex-col gap-2 text-sm font-semibold text-[#d4c6a9]">
          المبلغ المحوّل (MRU) *
          <input required type="number" min="0" step="any" inputMode="decimal" value={value.declaredAmount}
            onChange={event => onChange({ ...value, declaredAmount: event.target.value })}
            placeholder={expectedAmount !== null ? String(expectedAmount) : ''} className={inputCls} />
        </label>
        <label className="flex flex-col gap-2 text-sm font-semibold text-[#d4c6a9]">
          تاريخ التحويل
          <input type="date" value={value.transferDate} onChange={event => onChange({ ...value, transferDate: event.target.value })} className={inputCls} />
        </label>
      </div>
      {amountMismatch && (
        <p role="alert" className="mt-3 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-[11px] font-semibold text-amber-200">
          تنبيه: المبلغ الذي أدخلته لا يطابق إجمالي الطلب ({expectedAmount?.toLocaleString('fr-FR')} MRU). تأكد قبل الإرسال.
        </p>
      )}
    </fieldset>
  );
}
