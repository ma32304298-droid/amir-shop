import { describe, expect, it } from 'vitest';
import { USD_TO_MRU_RATE, usdToMru } from './pricing';

describe('Amir Shop pricing policy', () => {
  it('uses exactly 50 new ouguiya per USD', () => {
    expect(USD_TO_MRU_RATE).toBe(50);
    expect(usdToMru(1)).toBe(50);
    expect(usdToMru(10)).toBe(500);
  });

  it('rounds fractional MRU amounts up to a whole ouguiya', () => {
    expect(usdToMru(4.99)).toBe(250);
    expect(usdToMru(0.01)).toBe(1);
  });

  it('rejects non-positive or non-finite USD prices', () => {
    expect(() => usdToMru(0)).toThrow(RangeError);
    expect(() => usdToMru(-1)).toThrow(RangeError);
    expect(() => usdToMru(Number.NaN)).toThrow(RangeError);
  });
});
