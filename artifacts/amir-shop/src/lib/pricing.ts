/**
 * Amir Shop pricing policy.
 * The store sells in MRU only; official source prices are recorded in USD.
 */
export const USD_TO_MRU_RATE = 50;

export function usdToMru(usd: number): number {
  if (!Number.isFinite(usd) || usd <= 0) {
    throw new RangeError('USD price must be a positive finite number');
  }

  // Round up so the customer-facing MRU amount is always a whole ouguiya.
  return Math.ceil((usd * USD_TO_MRU_RATE) - Number.EPSILON);
}
