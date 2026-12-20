/**
 * Payment-proof audit for Mauritanian banks (Bankily, Masrivi, Sedad, Binance).
 *
 * Pure, dependency-free logic so it runs anywhere (browser today, an Edge
 * Function tomorrow) and stays free/light. It NEVER approves a payment:
 * it only extracts, matches, and raises suspicion flags for the admin.
 */

export type BankKey = 'bankily' | 'masrivi' | 'sedad' | 'binance' | 'unknown';

export const BANK_LABELS: Record<BankKey, string> = {
  bankily: 'بنكيلي Bankily',
  masrivi: 'مصرفي Masrivi',
  sedad: 'السداد Sedad',
  binance: 'Binance',
  unknown: 'غير معروف',
};

const BANK_PATTERNS: { key: BankKey; patterns: RegExp[] }[] = [
  { key: 'bankily', patterns: [/bankily/i, /بنكيلي/, /بنك[يى]لي/] },
  { key: 'masrivi', patterns: [/masrivi/i, /مصرفي/, /masrifi/i] },
  { key: 'sedad', patterns: [/sedad/i, /السداد/, /سداد/] },
  { key: 'binance', patterns: [/binance/i, /بينانس/, /باينانس/] },
];

export function detectBank(text: string | null | undefined): BankKey {
  if (!text) return 'unknown';
  for (const { key, patterns } of BANK_PATTERNS) {
    if (patterns.some(pattern => pattern.test(text))) return key;
  }
  return 'unknown';
}

/** Normalize Arabic-Indic digits and thousand separators to a plain number. */
export function parseAmount(raw: string | null | undefined): number | null {
  if (!raw) return null;
  const normalized = raw
    .replace(/[٠-٩]/g, digit => String('٠١٢٣٤٥٦٧٨٩'.indexOf(digit)))
    .replace(/[٬,\s]/g, '')
    .replace(/[^\d.]/g, '');
  if (!normalized) return null;
  const value = Number(normalized);
  return Number.isFinite(value) && value > 0 ? value : null;
}

export function normalizeReference(raw: string | null | undefined): string {
  return (raw ?? '').trim().toUpperCase().replace(/[\s-]/g, '');
}

export type ExtractedProof = {
  bank: BankKey;
  amount: number | null;
  reference: string | null;
  date: string | null;
};

/**
 * Parse OCR text from a payment-proof screenshot (or a pasted bank
 * notification). Best-effort extraction; missing fields stay null and
 * become audit flags instead of guesses.
 */
export function parseProofText(text: string): ExtractedProof {
  const bank = detectBank(text);

  const amountMatch =
    text.match(/(?:المبلغ|amount|montant|total|قيمة|تم تحويل|حولت|استلمت)[^\d٠-٩]{0,24}([\d٠-٩][\d٠-٩٬,\s.]*)/i) ||
    text.match(/([\d٠-٩][\d٠-٩٬,\s.]*)\s*(?:MRU|أوقية|اوقية|ouguiya|UM\b)/i);
  const amount = parseAmount(amountMatch?.[1]);

  const referenceMatch =
    text.match(/(?:المرجع|رقم العملية|رقم التحويل|reference|ref\.?|transaction(?:\s*id)?|txid|id)[^\w]{0,12}([A-Za-z0-9][A-Za-z0-9-]{4,})/i) ||
    text.match(/\b([A-Z]{2,}[-]?\d{6,})\b/);
  const reference = referenceMatch ? normalizeReference(referenceMatch[1]) : null;

  const dateMatch = text.match(/(\d{4}[-/]\d{1,2}[-/]\d{1,2}|\d{1,2}[-/]\d{1,2}[-/]\d{4})/);
  const date = dateMatch ? dateMatch[1] : null;

  return { bank, amount, reference, date };
}

/** SHA-256 fingerprint of the proof file, for duplicate detection. */
export async function fingerprintFile(file: File): Promise<string | null> {
  try {
    const buffer = await file.arrayBuffer();
    const digest = await crypto.subtle.digest('SHA-256', buffer);
    return Array.from(new Uint8Array(digest)).map(byte => byte.toString(16).padStart(2, '0')).join('');
  } catch {
    return null;
  }
}

export type AuditFlag =
  | 'amount_mismatch'
  | 'amount_missing'
  | 'reference_missing'
  | 'duplicate_file'
  | 'duplicate_reference'
  | 'bank_mismatch'
  | 'bank_unknown'
  | 'date_missing'
  | 'date_in_future';

export const FLAG_LABELS: Record<AuditFlag, string> = {
  amount_mismatch: 'المبلغ لا يطابق إجمالي الطلب',
  amount_missing: 'المبلغ غير مذكور',
  reference_missing: 'الرقم المرجعي غير مذكور',
  duplicate_file: 'نفس صورة الإثبات مستخدمة في طلب آخر',
  duplicate_reference: 'نفس الرقم المرجعي مستخدم في طلب آخر',
  bank_mismatch: 'البنك لا يطابق وسيلة الدفع المختارة',
  bank_unknown: 'لم يتم التعرف على البنك',
  date_missing: 'تاريخ التحويل غير مذكور',
  date_in_future: 'تاريخ التحويل في المستقبل',
};

export type AuditInput = {
  orderTotal: number;
  declaredAmount: number | null;
  reference: string | null;
  transferDate: string | null;
  methodName: string | null;
  fileHash: string | null;
  /** Hashes/references already seen on OTHER orders. */
  knownFileHashes?: ReadonlySet<string>;
  knownReferences?: ReadonlySet<string>;
};

export type AuditResult = {
  flags: AuditFlag[];
  /** 0–100 match confidence for display only; never auto-approves. */
  score: number;
  bank: BankKey;
};

export function auditProof(input: AuditInput): AuditResult {
  const flags: AuditFlag[] = [];
  const bank = detectBank(input.methodName);

  if (input.declaredAmount === null) flags.push('amount_missing');
  else if (Math.abs(input.declaredAmount - input.orderTotal) > 0.01) flags.push('amount_mismatch');

  const reference = normalizeReference(input.reference);
  if (!reference) flags.push('reference_missing');
  else if (input.knownReferences?.has(reference)) flags.push('duplicate_reference');

  if (input.fileHash && input.knownFileHashes?.has(input.fileHash)) flags.push('duplicate_file');
  if (bank === 'unknown') flags.push('bank_unknown');

  if (!input.transferDate) flags.push('date_missing');
  else {
    const parsed = new Date(input.transferDate);
    if (!Number.isNaN(parsed.getTime()) && parsed.getTime() > Date.now() + 24 * 3600 * 1000) {
      flags.push('date_in_future');
    }
  }

  const weights: Record<AuditFlag, number> = {
    amount_mismatch: 45, duplicate_file: 45, duplicate_reference: 40,
    bank_mismatch: 25, amount_missing: 20, reference_missing: 15,
    bank_unknown: 10, date_in_future: 15, date_missing: 5,
  };
  const score = Math.max(0, 100 - flags.reduce((sum, flag) => sum + weights[flag], 0));
  return { flags, score, bank };
}

/**
 * Match a pasted/forwarded bank notification against pending orders.
 * Prepared interface for the future phone-notification reader: today the
 * admin can paste a notification; later the same matcher consumes the
 * automated inbox. Returns candidate order ids, never auto-approves.
 */
export function matchNotificationToOrders(
  notificationText: string,
  orders: { id: number; total_amount: number; reference?: string | null }[],
): { extracted: ExtractedProof; candidateOrderIds: number[] } {
  const extracted = parseProofText(notificationText);
  const candidateOrderIds = orders
    .filter(order => {
      const amountMatches = extracted.amount !== null && Math.abs(order.total_amount - extracted.amount) <= 0.01;
      const referenceMatches = Boolean(
        extracted.reference && order.reference &&
        normalizeReference(order.reference) === extracted.reference,
      );
      return amountMatches || referenceMatches;
    })
    .map(order => order.id);
  return { extracted, candidateOrderIds };
}
