import { describe, expect, it } from 'vitest';
import { scaledDimensions } from './compress-proof';

describe('scaledDimensions', () => {
  it('keeps small images untouched', () => {
    expect(scaledDimensions(1080, 2400, 2400)).toEqual({ width: 1080, height: 2400 });
    expect(scaledDimensions(800, 600)).toEqual({ width: 800, height: 600 });
  });
  it('caps the long edge at 1600 keeping aspect (receipt text legible)', () => {
    expect(scaledDimensions(3000, 4000)).toEqual({ width: 1200, height: 1600 });
    expect(scaledDimensions(4000, 3000)).toEqual({ width: 1600, height: 1200 });
  });
});
