import { CheckCircle2, Clock3, Copy } from 'lucide-react';
import { toast } from 'sonner';
import { detectBank, type BankKey } from '@/lib/payment-audit';

export type PickerMethod = { id: number; name: string; code: string };
export type PickerAccount = {
  payment_method_id: number | null;
  account_name: string;
  account_number: string | null;
  qr_image: string | null;
};

/**
 * The four payment rails the store supports. They are ALWAYS shown so the
 * customer sees the full picture; a rail is selectable only when the owner
 * has configured an active receiving account for it. Account numbers are
 * never invented here — they come from payment_accounts only.
 */
const PAYMENT_RAILS: { key: Exclude<BankKey, 'unknown'>; label: string; latin: string; badge: string; badgeCls: string }[] = [
  { key: 'bankily', label: 'بنكيلي', latin: 'Bankily', badge: 'B', badgeCls: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/30' },
  { key: 'masrivi', label: 'مصرفي', latin: 'Masrivi', badge: 'M', badgeCls: 'bg-sky-500/15 text-sky-300 border-sky-400/30' },
  { key: 'sedad', label: 'السداد', latin: 'Sedad', badge: 'S', badgeCls: 'bg-teal-500/15 text-teal-300 border-teal-400/30' },
  { key: 'binance', label: 'بينانس', latin: 'Binance', badge: '◆', badgeCls: 'bg-amber-500/15 text-amber-300 border-amber-400/30' },
];

function railForMethod(method: PickerMethod): BankKey {
  return detectBank(`${method.code} ${method.name}`);
}

export function PaymentMethodPicker({
  methods, accounts, value, onChange,
}: {
  methods: PickerMethod[];
  accounts: PickerAccount[];
  value: string;
  onChange: (methodId: string) => void;
}) {
  const selectedAccount = accounts.find(a => a.payment_method_id === Number(value)) ?? null;

  return (
    <div className="flex flex-col gap-2">
      <span className="text-sm font-medium text-white/80" id="payment-method-label">طريقة الدفع *</span>
      <div role="radiogroup" aria-labelledby="payment-method-label" className="grid grid-cols-2 gap-2.5">
        {PAYMENT_RAILS.map(rail => {
          const method = methods.find(m => railForMethod(m) === rail.key) ?? null;
          const account = method ? accounts.find(a => a.payment_method_id === method.id) ?? null : null;
          const enabled = Boolean(method && account);
          const selected = enabled && value === String(method!.id);
          return (
            <button
              key={rail.key}
              type="button"
              role="radio"
              aria-checked={selected}
              disabled={!enabled}
              onClick={() => enabled && onChange(String(method!.id))}
              className={`relative flex items-center gap-2.5 rounded-2xl border px-3 py-3 text-right transition ${
                selected
                  ? 'border-sky-400/60 bg-sky-400/10 shadow-[0_0_18px_rgba(56,189,248,.18)]'
                  : enabled
                    ? 'border-white/12 bg-black/20 hover:border-white/30'
                    : 'cursor-not-allowed border-white/[.07] bg-black/10 opacity-55'
              }`}
            >
              <span aria-hidden className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border text-base font-black ${rail.badgeCls}`}>{rail.badge}</span>
              <span className="min-w-0">
                <span className="block text-sm font-black leading-5 text-white">{rail.label} <span dir="ltr" className="hidden text-[11px] font-bold text-white/50 min-[420px]:inline">{rail.latin}</span></span>
                {enabled ? (
                  <span className="mt-0.5 flex items-center gap-1 text-[11px] font-bold text-emerald-300"><CheckCircle2 className="h-3.5 w-3.5" />متاحة الآن</span>
                ) : (
                  <span className="mt-0.5 flex items-center gap-1 text-[11px] font-bold text-white/45"><Clock3 className="h-3.5 w-3.5" />ستتوفر قريباً</span>
                )}
              </span>
              {selected && <CheckCircle2 aria-hidden className="absolute left-2.5 top-2.5 h-4 w-4 text-sky-300" />}
            </button>
          );
        })}
      </div>

      {selectedAccount ? (
        <div className="rounded-2xl border border-sky-400/25 bg-sky-400/[.06] p-4 text-sm text-sky-100">
          <p className="text-[11px] font-bold text-sky-300/80">حوّل إلى حساب المتجر التالي ثم ارفع صورة الإثبات:</p>
          <p className="mt-1 font-black text-white">{selectedAccount.account_name}</p>
          {selectedAccount.account_number && (
            <div className="mt-1.5 flex flex-wrap items-center gap-2">
              <p dir="ltr" className="font-mono text-lg font-black tracking-wide">{selectedAccount.account_number}</p>
              <button type="button" aria-label="نسخ رقم الحساب"
                onClick={() => { void navigator.clipboard?.writeText(selectedAccount.account_number ?? '').then(() => toast.success('تم نسخ رقم الحساب')).catch(() => toast.error('تعذر النسخ، انسخه يدوياً')); }}
                className="inline-flex items-center gap-1 rounded-lg border border-sky-300/30 px-2 py-1 text-[11px] font-bold hover:bg-sky-400/10">
                <Copy className="h-3.5 w-3.5" />نسخ
              </button>
            </div>
          )}
          {selectedAccount.qr_image && (
            <a href={selectedAccount.qr_image} target="_blank" rel="noreferrer" aria-label="تكبير رمز QR الدفع" className="mt-2 inline-block">
              <img src={selectedAccount.qr_image} alt="QR الدفع" loading="lazy" className="max-h-40 rounded-xl bg-white p-1.5 object-contain" />
            </a>
          )}
        </div>
      ) : (
        <p role="status" className="rounded-2xl border border-amber-500/25 bg-amber-500/10 px-4 py-3 text-[13px] leading-6 text-amber-100">
          وسائل الدفع تظهر أمامك كاملة، والمفعّلة منها بحساب استقبال تصبح قابلة للاختيار فوراً. لن نطلب منك تحويل أي مبلغ قبل تفعيل وسيلة دفع.
        </p>
      )}
    </div>
  );
}
