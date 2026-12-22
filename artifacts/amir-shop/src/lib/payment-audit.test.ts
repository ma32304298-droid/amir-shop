import { describe, expect, it } from 'vitest';
import { auditProof, detectBank, hashDistance, normalizeProofDate, parseAmount, parseProofText } from './payment-audit';

describe('payment proof audit', () => {
  it('detects Mauritanian banks from Arabic and Latin names', () => {
    expect(detectBank('تم التحويل عبر بنكيلي')).toBe('bankily');
    expect(detectBank('Masrivi transfer')).toBe('masrivi');
    expect(detectBank('السداد')).toBe('sedad');
    expect(detectBank('something else')).toBe('unknown');
    expect(detectBank(null)).toBe('unknown');
  });

  it('parses Arabic-Indic digits and thousand separators', () => {
    expect(parseAmount('١٬٢٥٠')).toBe(1250);
    expect(parseAmount('2,500')).toBe(2500);
    expect(parseAmount('')).toBeNull();
  });

  it('extracts bank, amount and reference without inventing missing fields', () => {
    const proof = parseProofText('Bankily المبلغ 250 MRU المرجع ABC-123456');
    expect(proof.bank).toBe('bankily');
    expect(proof.amount).toBe(250);
    expect(proof.reference).toBe('ABC123456');

    const empty = parseProofText('hello');
    expect(empty).toEqual({ bank: 'unknown', amount: null, reference: null, date: null });
  });

  it('extracts Sedad OCR text: amount, long reference and DMY date', () => {
    const proof = parseProofText('السداد\nتم التحويل بنجاح\nالمبلغ: 60 MRU\nرقم العملية: 123456789012\nالتاريخ: 21/12/2026');
    expect(proof.bank).toBe('sedad');
    expect(proof.amount).toBe(60);
    expect(proof.reference).toBe('123456789012');
    expect(proof.date).toBe('2026-12-21');
  });

  it('normalizes dates and rejects impossible ones', () => {
    expect(normalizeProofDate('2026-12-21')).toBe('2026-12-21');
    expect(normalizeProofDate('21.12.2026')).toBe('2026-12-21');
    expect(normalizeProofDate('31/02/2026')).toBeNull();
    expect(normalizeProofDate('hello')).toBeNull();
  });

  it('flags duplicates, bank mismatch, old date and low OCR confidence', () => {
    const result = auditProof({
      orderTotal: 60, declaredAmount: 60, reference: '123456789012',
      transferDate: '2020-01-01', methodName: 'Bankily', fileHash: 'abc',
      ocrBank: 'sedad', ocrConfidence: 40, editedSuspect: true,
      duplicateFile: true, duplicateReference: true, duplicateImage: true,
    });
    expect(result.flags).toContain('duplicate_file');
    expect(result.flags).toContain('duplicate_reference');
    expect(result.flags).toContain('duplicate_image');
    expect(result.flags).toContain('bank_mismatch');
    expect(result.flags).toContain('date_old');
    expect(result.flags).toContain('ocr_low_confidence');
    expect(result.flags).toContain('image_edited_suspect');
    expect(result.score).toBeLessThan(55);
  });

  it('measures perceptual hash distance', () => {
    expect(hashDistance('0000000000000000', '0000000000000000')).toBe(0);
    expect(hashDistance('0000000000000000', '000000000000000f')).toBe(4);
    expect(hashDistance('ffffffffffffffff', '0000000000000000')).toBe(64);
  });
});
