import { describe, expect, it } from 'vitest';
import { detectBank, parseAmount, parseProofText } from './payment-audit';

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
});
