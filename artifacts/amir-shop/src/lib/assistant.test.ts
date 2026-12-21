import { describe, expect, it } from 'vitest';
import { answerAssistant } from './assistant';

describe('store assistant', () => {
  it('answers top-up questions with the games section', () => {
    const answer = answerAssistant('كيف أشحن ببجي؟');
    expect(answer.text).toContain('قسم شحن الألعاب');
    expect(answer.links.some((link) => link.href === '/games')).toBe(true);
  });

  it('explains manual local payment without promising auto approval', () => {
    const answer = answerAssistant('كيف أدفع ببنكيلي؟');
    expect(answer.text).toContain('بنكيلي');
    expect(answer.text).toContain('لا يُعتمد الطلب تلقائياً');
  });

  it('hands off honestly when it does not know', () => {
    const answer = answerAssistant('ما هو الطقس غداً؟');
    expect(answer.handoff).toBe(true);
    expect(answer.text).toContain('ما أخترع إجابة');
  });
});
