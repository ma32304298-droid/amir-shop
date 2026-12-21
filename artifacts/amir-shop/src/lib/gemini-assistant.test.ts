import { describe, expect, it } from 'vitest';
import { shouldAskGemini } from './gemini-assistant';

describe('shouldAskGemini', () => {
  it('never sends store topics (prices/orders/payment) to Gemini', () => {
    for (const topic of ['price', 'payment', 'tracking', 'paid-stuck', 'wallet', 'sensitive']) {
      expect(shouldAskGemini(topic, 0.2, 'سؤال عام'), topic).toBe(false);
    }
  });

  it('never sends sensitive-looking input', () => {
    expect(shouldAskGemini('unknown', 0.2, 'رقمي 44556677')).toBe(false);
    expect(shouldAskGemini('unknown', 0.2, 'بريدي a@b.com')).toBe(false);
    expect(shouldAskGemini('unknown', 0.2, 'دفعت ببنكيلي')).toBe(false);
  });

  it('allows short general questions the local assistant missed', () => {
    expect(shouldAskGemini('unknown', 0.3, 'ما عاصمة اليابان؟')).toBe(true);
    expect(shouldAskGemini('chat', 0.5, 'احكي لي معلومة غريبة')).toBe(true);
  });

  it('routes explicit general questions to Gemini before chat fallback', () => {
    expect(shouldAskGemini('chat', 0.5, 'من هو رئيس موريتانيا')).toBe(true);
    expect(shouldAskGemini('chat', 0.9, 'من هو رئيس موريتانيا؟')).toBe(true);
    expect(shouldAskGemini('unknown', 0.2, 'اشرح لي الجاذبية ببساطة')).toBe(true);
    expect(shouldAskGemini('unknown', 0.2, 'متى استقلت موريتانيا؟')).toBe(true);
  });

  it('keeps greetings, store prices and sensitive input local', () => {
    expect(shouldAskGemini('chat', 0.5, 'مرحبا كيفك')).toBe(false);
    expect(shouldAskGemini('price', 0.9, 'كم سعر باقة ببجي؟')).toBe(false);
    expect(shouldAskGemini('unknown', 0.2, 'ما كلمة المرور الخاصة بي؟')).toBe(false);
  });

  it('skips confident local answers and overlong input', () => {
    expect(shouldAskGemini('chat', 0.9, 'مرحبا')).toBe(false);
    expect(shouldAskGemini('unknown', 0.2, 'س'.repeat(501))).toBe(false);
  });
});
