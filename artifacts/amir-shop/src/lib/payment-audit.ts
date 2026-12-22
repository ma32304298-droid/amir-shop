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
/** Normalize OCR digits (Arabic-Indic + common OCR confusions inside numbers). */
function normalizeOcrDigits(text: string): string {
  return text.replace(/[٠-٩]/g, digit => String('٠١٢٣٤٥٦٧٨٩'.indexOf(digit)));
}

/** Normalize a date found in OCR text to ISO yyyy-mm-dd, or null. */
export function normalizeProofDate(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const text = normalizeOcrDigits(raw).trim();
  let year = 0; let month = 0; let day = 0;
  const iso = text.match(/(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/);
  const dmy = text.match(/(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})/);
  if (iso) { year = +iso[1]; month = +iso[2]; day = +iso[3]; }
  else if (dmy) { day = +dmy[1]; month = +dmy[2]; year = +dmy[3]; }
  else return null;
  if (month > 12 && day <= 12) { const swap = month; month = day; day = swap; }
  if (year < 2020 || year > 2100 || month < 1 || month > 12 || day < 1 || day > 31) return null;
  const parsed = new Date(Date.UTC(year, month - 1, day));
  if (parsed.getUTCFullYear() !== year || parsed.getUTCMonth() !== month - 1 || parsed.getUTCDate() !== day) return null;
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export function parseProofText(rawText: string): ExtractedProof {
  const text = normalizeOcrDigits(rawText);
  const bank = detectBank(text);

  const amountMatch =
    text.match(/(?:المبلغ|amount|montant|total|قيمة|تم تحويل|حولت|استلمت|دفعت|payé|recu|reçu)[^\d]{0,24}([\d][\d٬,\s.]*)/i) ||
    text.match(/([\d][\d٬,\s.]*)\s*(?:MRU|أوقية|اوقية|ouguiya|UM\b)/i) ||
    text.match(/(?:MRU|UM)\s*([\d][\d٬,\s.]*)/i);
  const amount = parseAmount(amountMatch?.[1]);

  const referenceMatch =
    text.match(/(?:المرجع|رقم العملية|رقم التحويل|رقم المعاملة|reference|ref\.?|transaction(?:\s*id)?|txid|opération|operation)[^\w]{0,16}([A-Za-z0-9][A-Za-z0-9-]{4,})/i) ||
    text.match(/\b([A-Z]{2,}[-]?\d{6,})\b/) ||
    text.match(/\b(\d{10,})\b/);
  const reference = referenceMatch ? normalizeReference(referenceMatch[1]) : null;

  const dateMatch = text.match(/(\d{4}[-/.]\d{1,2}[-/.]\d{1,2}|\d{1,2}[-/.]\d{1,2}[-/.]\d{4})/);
  const date = normalizeProofDate(dateMatch?.[1]);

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
  | 'duplicate_image'
  | 'bank_mismatch'
  | 'bank_unknown'
  | 'date_missing'
  | 'date_in_future'
  | 'date_old'
  | 'ocr_low_confidence'
  | 'image_edited_suspect';

export const FLAG_LABELS: Record<AuditFlag, string> = {
  amount_mismatch: 'المبلغ لا يطابق إجمالي الطلب',
  amount_missing: 'المبلغ غير مذكور',
  reference_missing: 'الرقم المرجعي غير مذكور',
  duplicate_file: 'نفس صورة الإثبات مستخدمة في طلب آخر',
  duplicate_reference: 'نفس الرقم المرجعي مستخدم في طلب آخر',
  duplicate_image: 'صورة إثبات شبه مطابقة لصورة في طلب آخر',
  bank_mismatch: 'البنك لا يطابق وسيلة الدفع المختارة',
  bank_unknown: 'لم يتم التعرف على البنك',
  date_missing: 'تاريخ التحويل غير مذكور',
  date_in_future: 'تاريخ التحويل في المستقبل',
  date_old: 'تاريخ التحويل قديم (أكثر من 7 أيام)',
  ocr_low_confidence: 'استخراج OCR بثقة منخفضة — راجع الصورة يدوياً',
  image_edited_suspect: 'الصورة تحمل أثر برنامج تحرير — راجعها يدوياً',
};

export type AuditInput = {
  orderTotal: number;
  declaredAmount: number | null;
  reference: string | null;
  transferDate: string | null;
  methodName: string | null;
  fileHash: string | null;
  /** Bank detected by OCR from the image itself, if any. */
  ocrBank?: BankKey | null;
  /** Mean OCR confidence 0–100, if OCR ran. */
  ocrConfidence?: number | null;
  /** EXIF Software tag suggested the image passed through an editor. */
  editedSuspect?: boolean;
  /** Server duplicate check (other orders) results. */
  duplicateFile?: boolean;
  duplicateReference?: boolean;
  duplicateImage?: boolean;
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
  else if (input.duplicateReference || input.knownReferences?.has(reference)) flags.push('duplicate_reference');

  if (input.duplicateFile || (input.fileHash && input.knownFileHashes?.has(input.fileHash))) flags.push('duplicate_file');
  if (input.duplicateImage) flags.push('duplicate_image');
  if (bank === 'unknown') flags.push('bank_unknown');
  if (input.ocrBank && input.ocrBank !== 'unknown' && bank !== 'unknown' && input.ocrBank !== bank) flags.push('bank_mismatch');
  if (typeof input.ocrConfidence === 'number' && input.ocrConfidence < 55) flags.push('ocr_low_confidence');
  if (input.editedSuspect) flags.push('image_edited_suspect');

  if (!input.transferDate) flags.push('date_missing');
  else {
    const parsed = new Date(input.transferDate);
    if (!Number.isNaN(parsed.getTime())) {
      if (parsed.getTime() > Date.now() + 24 * 3600 * 1000) flags.push('date_in_future');
      else if (parsed.getTime() < Date.now() - 7 * 24 * 3600 * 1000) flags.push('date_old');
    }
  }

  const weights: Record<AuditFlag, number> = {
    amount_mismatch: 45, duplicate_file: 45, duplicate_reference: 40,
    duplicate_image: 40, bank_mismatch: 25, amount_missing: 20,
    reference_missing: 15, bank_unknown: 10, date_in_future: 15,
    date_old: 15, date_missing: 5, ocr_low_confidence: 10,
    image_edited_suspect: 20,
  };
  const score = Math.max(0, 100 - flags.reduce((sum, flag) => sum + weights[flag], 0));
  return { flags, score, bank };
}

/**
 * 64-bit difference hash (dHash) of an image, computed locally on a 9×8
 * grayscale downscale. Near-identical screenshots (recompressed/cropped
 * slightly) collide within a small Hamming distance, unlike SHA-256.
 * Returns 16 hex chars, or null when canvas is unavailable.
 */
export async function perceptualHash(file: File): Promise<string | null> {
  try {
    const bitmap = await createImageBitmap(file);
    const canvas = document.createElement('canvas');
    canvas.width = 9; canvas.height = 8;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return null;
    ctx.drawImage(bitmap, 0, 0, 9, 8);
    bitmap.close();
    const { data } = ctx.getImageData(0, 0, 9, 8);
    const gray: number[] = [];
    for (let i = 0; i < data.length; i += 4) {
      gray.push(0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]);
    }
    let bits = '';
    for (let row = 0; row < 8; row++) {
      for (let col = 0; col < 8; col++) {
        bits += gray[row * 9 + col] > gray[row * 9 + col + 1] ? '1' : '0';
      }
    }
    let hex = '';
    for (let i = 0; i < 64; i += 4) hex += parseInt(bits.slice(i, i + 4), 2).toString(16);
    return hex;
  } catch {
    return null;
  }
}

/** Hamming distance between two 16-hex dHashes (0 = identical look). */
export function hashDistance(a: string, b: string): number {
  if (a.length !== b.length) return 64;
  let distance = 0;
  for (let i = 0; i < a.length; i++) {
    let xor = parseInt(a[i], 16) ^ parseInt(b[i], 16);
    while (xor) { distance += xor & 1; xor >>= 1; }
  }
  return distance;
}

const EDITOR_SOFTWARE = /photoshop|gimp|snapseed|picsart|canva|lightroom|pixlr|photopea|affinity|paint\.net/i;

/**
 * Minimal JPEG EXIF scan for a Software tag naming an image editor.
 * Screenshots normally carry no EXIF at all, so absence proves nothing;
 * presence of an editor tag is only a review flag, never a rejection.
 */
export async function editedSuspect(file: File): Promise<boolean> {
  try {
    if (file.type !== 'image/jpeg') return false;
    const head = new Uint8Array(await file.slice(0, 128 * 1024).arrayBuffer());
    const text = new TextDecoder('latin1').decode(head);
    return EDITOR_SOFTWARE.test(text);
  } catch {
    return false;
  }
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
