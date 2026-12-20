import { supabase } from '@/lib/supabase';
import { auditProof, fingerprintFile, normalizeReference, parseAmount } from '@/lib/payment-audit';
import type { ProofAuditFieldsValue } from '@/components/payment-proof-fields';

/**
 * Insert a payment proof with its audit data. If the audit migration has not
 * been applied yet, fall back to the base columns so checkout never breaks;
 * the admin audit page still computes flags from reference/amount live.
 */
export async function submitPaymentProof(args: {
  orderId: number;
  paymentMethodId: number;
  methodName: string | null;
  orderTotal: number;
  proofPath: string;
  proofFile: File;
  fields: ProofAuditFieldsValue;
}): Promise<void> {
  const declaredAmount = parseAmount(args.fields.declaredAmount);
  const reference = normalizeReference(args.fields.reference) || null;
  const fileHash = await fingerprintFile(args.proofFile);
  const audit = auditProof({
    orderTotal: args.orderTotal,
    declaredAmount,
    reference,
    transferDate: args.fields.transferDate || null,
    methodName: args.methodName,
    fileHash,
  });

  const base = {
    order_id: args.orderId,
    payment_method_id: args.paymentMethodId,
    amount: args.orderTotal,
    proof_url: args.proofPath,
    reference_id: reference,
    status: 'pending',
  };
  const extended = {
    ...base,
    declared_amount: declaredAmount,
    transfer_date: args.fields.transferDate || null,
    detected_bank: audit.bank,
    file_hash: fileHash,
    audit_flags: audit.flags,
    audit_score: audit.score,
  };

  const { error } = await supabase.from('payment_proofs').insert(extended as never);
  if (!error) return;
  const message = error.message || '';
  const missingAuditColumns = /declared_amount|transfer_date|detected_bank|file_hash|audit_flags|audit_score|column/i.test(message);
  if (!missingAuditColumns) throw error;
  const { error: fallbackError } = await supabase.from('payment_proofs').insert(base);
  if (fallbackError) throw fallbackError;
}
