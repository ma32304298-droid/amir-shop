import { supabase } from '@/lib/supabase';
import {
  auditProof, editedSuspect, fingerprintFile, normalizeReference, parseAmount, perceptualHash,
} from '@/lib/payment-audit';
import type { ProofAuditFieldsValue } from '@/components/payment-proof-fields';
import type { ProofOcrResult } from '@/lib/proof-ocr';

type DuplicateCheck = {
  duplicate_file?: boolean;
  duplicate_reference?: boolean;
  duplicate_image?: boolean;
};

/**
 * Insert a payment proof with its OCR + antifraud audit data.
 * Duplicate detection runs server-side (booleans only, other customers'
 * proofs stay private under RLS). Nothing here auto-approves: flags and
 * risk level only prioritise the admin review queue.
 */
export async function submitPaymentProof(args: {
  orderId: number;
  paymentMethodId: number;
  methodName: string | null;
  orderTotal: number;
  proofPath: string;
  proofFile: File;
  fields: ProofAuditFieldsValue;
  ocr?: ProofOcrResult | null;
}): Promise<void> {
  const declaredAmount = parseAmount(args.fields.declaredAmount);
  const reference = normalizeReference(args.fields.reference) || null;
  const [fileHash, phash, edited] = await Promise.all([
    fingerprintFile(args.proofFile),
    perceptualHash(args.proofFile),
    editedSuspect(args.proofFile),
  ]);

  let duplicates: DuplicateCheck = {};
  try {
    const { data } = await supabase.rpc('check_proof_duplicate' as never, {
      p_file_hash: fileHash,
      p_perceptual_hash: phash,
      p_reference: reference,
      p_exclude_order_id: args.orderId,
    } as never);
    if (data && typeof data === 'object') duplicates = data as DuplicateCheck;
  } catch {
    // Duplicate RPC not deployed yet: local audit still applies.
  }

  const audit = auditProof({
    orderTotal: args.orderTotal,
    declaredAmount,
    reference,
    transferDate: args.fields.transferDate || null,
    methodName: args.methodName,
    fileHash,
    ocrBank: args.ocr?.bank ?? null,
    ocrConfidence: args.ocr?.confidence ?? null,
    editedSuspect: edited,
    duplicateFile: duplicates.duplicate_file,
    duplicateReference: duplicates.duplicate_reference,
    duplicateImage: duplicates.duplicate_image,
  });
  const riskLevel = audit.score >= 85 ? 'low' : audit.score >= 55 ? 'medium' : 'high';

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
    ocr_bank: args.ocr?.bank ?? null,
    ocr_amount: args.ocr?.amount ?? null,
    ocr_reference: args.ocr?.reference ?? null,
    ocr_date: args.ocr?.date ?? null,
    ocr_confidence: args.ocr?.confidence ?? null,
    perceptual_hash: phash,
    risk_level: riskLevel,
  };

  const { error } = await supabase.from('payment_proofs').insert(extended as never);
  if (!error) return;
  const message = error.message || '';
  const missingColumns = /declared_amount|transfer_date|detected_bank|file_hash|audit_flags|audit_score|ocr_|perceptual_hash|risk_level|column/i.test(message);
  if (!missingColumns) throw error;
  const { error: fallbackError } = await supabase.from('payment_proofs').insert(base);
  if (fallbackError) throw fallbackError;
}
