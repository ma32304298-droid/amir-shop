import { describe, expect, it } from 'vitest';
import { answerAssistant, normalizeAssistantText } from './assistant';

describe('store assistant — core answers', () => {
  it('answers top-up questions with the games section', () => {
    const answer = answerAssistant('كيف أشحن ببجي؟');
    expect(answer.topic).toBe('games');
    expect(answer.text).toContain('قسم شحن الألعاب');
    expect(answer.links.some((link) => link.href === '/games')).toBe(true);
  });

  it('explains manual local payment without promising auto approval', () => {
    const answer = answerAssistant('كيف أدفع ببنكيلي؟');
    expect(answer.topic).toBe('payment');
    expect(answer.text).toContain('بنكيلي');
    expect(answer.text).toContain('لا يُعتمد الطلب تلقائياً');
  });

  it('never invents prices: prices are members-only', () => {
    const answer = answerAssistant('كم سعر باقة ببجي؟');
    expect(answer.text).toContain('للمسجلين فقط');
    expect(answer.text).not.toMatch(/\d+\s*(أوقية|MRU)/);
  });

  it('explains every real order status', () => {
    const answer = answerAssistant('أين أتتبع طلبي؟');
    for (const status of ['قيد المراجعة', 'تم تأكيد الدفع', 'قيد التنفيذ', 'مكتمل', 'مرفوض']) {
      expect(answer.text).toContain(status);
    }
    expect(answer.links.some((link) => link.href === '/track')).toBe(true);
  });

  it('explains the wallet with its real minimum and manual review', () => {
    const answer = answerAssistant('ما هي محفظة النقاط؟');
    expect(answer.topic).toBe('wallet');
    expect(answer.text).toContain('50 أوقية');
    expect(answer.text).toContain('بعد مراجعة الإدارة');
  });

  it('lists the store sections', () => {
    const answer = answerAssistant('ما أقسام المتجر؟');
    expect(answer.topic).toBe('sections');
    expect(answer.links.map((l) => l.href)).toEqual(
      expect.arrayContaining(['/games', '/apps', '/offers']),
    );
  });

  it('hands off honestly when it does not know', () => {
    const answer = answerAssistant('ما هي عاصمة اليابان؟');
    expect(answer.handoff).toBe(false);
    expect(answer.text).toContain('ما أخترع');
  });
});

describe('store assistant — Arabic understanding', () => {
  it('normalises diacritics, hamza forms and repeated letters', () => {
    expect(normalizeAssistantText('كَيْفَ أَشْحَنُ ببجى؟')).toContain('كيف اشحن ببجي');
    expect(normalizeAssistantText('شحححن')).toBe('شحن');
  });

  it('understands dialect (Mauritanian / Levantine / Egyptian)', () => {
    expect(answerAssistant('نبغي نشحن ببجي، شنهي الطريقة؟').topic).toBe('games');
    expect(answerAssistant('بدي اشحن فري فاير، شلون؟').topic).toBe('games');
    expect(answerAssistant('عايز ادفع، ازاي؟').topic).toBe('payment');
    expect(answerAssistant('وين طلبي؟').topic).toBe('tracking');
  });

  it('tolerates common typos', () => {
    expect(answerAssistant('كيف اشحن ببجى').topic).toBe('games');
    expect(answerAssistant('ابي اشحن محفضتي').topic).toBe('wallet');
    expect(answerAssistant('كيف ادفع ببنكيلى').topic).toBe('payment');
    expect(answerAssistant('اين اتتبع طلبي').topic).toBe('tracking');
  });

  it('understands synonyms and Latin names', () => {
    expect(answerAssistant('ابي تعبئة جواهر فري فاير').topic).toBe('games');
    expect(answerAssistant('how do I top up PUBG uc').topic).toBe('games');
    expect(answerAssistant('عندي مشكلة ابي خدمة العملاء').topic).toBe('support');
  });

  it('answers two intents in one question', () => {
    const answer = answerAssistant('كيف أدفع وأتتبع طلبي؟');
    expect(answer.text).toContain('بنكيلي');
    expect(answer.text).toContain('قيد المراجعة');
    expect(answer.links.some((l) => l.href === '/track')).toBe(true);
  });

  it('offers clickable follow-up suggestions', () => {
    const answer = answerAssistant('كيف أشحن لعبة؟');
    expect(answer.suggestions.length).toBeGreaterThan(0);
    expect(answer.confidence).toBeGreaterThan(0.5);
  });
});

describe('store assistant — conversation context', () => {
  it('resolves "وبعدين؟" from the previous topic', () => {
    const first = answerAssistant('كيف أشحن لعبة؟');
    const follow = answerAssistant('وبعدين؟', [
      { role: 'user', text: 'كيف أشحن لعبة؟' },
      { role: 'assistant', text: first.text, topic: first.topic },
    ]);
    expect(follow.topic).toBe('games');
    expect(follow.text).toContain('تتبع طلب');
  });

  it('resolves a time follow-up after payment', () => {
    const first = answerAssistant('كيف أدفع؟');
    const follow = answerAssistant('كم يستغرق؟', [
      { role: 'user', text: 'كيف أدفع؟' },
      { role: 'assistant', text: first.text, topic: first.topic },
    ]);
    expect(follow.topic).toBe('auto-time');
    expect(follow.text).toContain('لا أعدك بمدة دقيقة');
  });

  it('does not hijack a clear new question with old context', () => {
    const answer = answerAssistant('ما هي محفظة النقاط؟', [
      { role: 'user', text: 'كيف أشحن لعبة؟' },
      { role: 'assistant', text: '…', topic: 'games' },
    ]);
    expect(answer.topic).toBe('wallet');
  });
});

describe('store assistant — safety', () => {
  it('warns and never echoes passwords / OTPs', () => {
    const answer = answerAssistant('كلمة مروري هي hunter2 ورمز التحقق 123456');
    expect(answer.topic).toBe('sensitive');
    expect(answer.text).not.toContain('hunter2');
    expect(answer.text).not.toContain('123456');
    expect(answer.handoff).toBe(true);
  });

  it('warns on card-like numbers', () => {
    expect(answerAssistant('بطاقتي 4242 4242 4242 4242').topic).toBe('sensitive');
  });

  it('tells a paid-but-stuck customer not to pay twice', () => {
    const answer = answerAssistant('دفعت ولم يصل الشحن');
    expect(answer.text).toContain('لا تدفع مرة ثانية');
    expect(answer.handoff).toBe(true);
  });

  it('escalates a wrong player ID urgently', () => {
    const answer = answerAssistant('أدخلت ID خاطئ، ماذا أفعل؟');
    expect(answer.topic).toBe('wrong-id');
    expect(answer.handoff).toBe(true);
  });

  it('does not confirm Netflix availability from the assistant', () => {
    const answer = answerAssistant('عندكم نتفليكس؟');
    expect(answer.text).toContain('لا أؤكد توفر خدمة بعينها');
  });
});

describe('store assistant — GitHub-pattern features', () => {
  it('routes product search to the real section without inventing prices', async () => {
    const { productSearchAnswer } = await import('./assistant');
    const answer = productSearchAnswer('كم سعر اشتراك شاهد؟');
    expect(answer?.topic).toBe('product-search');
    expect(answer?.text).toContain('للمسجلين فقط');
    expect(answer?.links.some((l) => l.href === '/apps')).toBe(true);
  });
  it('autocomplete suggests known questions while typing', async () => {
    const { assistantSuggestionsFor } = await import('./assistant');
    expect(assistantSuggestionsFor('بنكيلي').length).toBeGreaterThan(0);
    expect(assistantSuggestionsFor('ب')).toEqual([]);
  });
  it('extracts order codes and ignores plain words', async () => {
    const { extractOrderCode } = await import('./assistant');
    expect(extractOrderCode('طلبي AS-123456')).toBe('123456');
    expect(extractOrderCode('مرحبا بالمتجر')).toBeNull();
  });
  it('answers coupon and refund without promises', () => {
    expect(answerAssistant('كيف أستخدم الكوبون؟').text).toContain('كوبون رسمي');
    const refund = answerAssistant('أريد استرداد المبلغ');
    expect(refund.handoff).toBe(true);
    expect(refund.text).toContain('لا أعدك');
  });
});

describe('store assistant — natural Arabic small talk', () => {
  it('greets and asks back naturally', () => {
    const a = answerAssistant('السلام عليكم كيفك؟');
    expect(a.text).toContain('وعليكم السلام');
    expect(a.text).toMatch(/كيفك|الحمد لله|أهلاً/);
  });
  it('answers how-are-you in dialects', () => {
    for (const q of ['كيفك؟', 'اشحالك ياك لباس؟', 'أخبارك إيه؟', 'شلونك؟']) {
      expect(answerAssistant(q).topic, q).toBe('how-are-you');
    }
  });
  it('answers what did you do today and weather honestly', () => {
    expect(answerAssistant('شو سويت اليوم؟').topic).toBe('your-day');
    const w = answerAssistant('كيف الطقس اليوم؟');
    expect(w.topic).toBe('weather');
    expect(w.text).toContain('ما عندي بيانات طقس مباشرة');
    expect(w.handoff).toBe(false);
  });
  it('jokes, introduces itself, says goodbye', () => {
    expect(answerAssistant('احكي لي نكتة').topic).toBe('joke');
    expect(answerAssistant('من أنت؟').topic).toBe('who-are-you');
    expect(answerAssistant('مع السلامة').topic).toBe('bye');
    expect(answerAssistant('شو تقدر تسوي؟').topic).toBe('capabilities');
  });
  it('still refuses invented prices inside chat', () => {
    expect(answerAssistant('كيفك؟ كم سعر ببجي؟').text).toContain('للمسجلين فقط');
  });
});

describe('store assistant — natural chat, any words', () => {
  it('laughs back, handles emoji and random talk without dead ends', () => {
    for (const q of ['هههههه', '😂😂', 'اليوم رحت السوق مع صاحبي', 'السيارة حمراء والطريق طويل',
      'أحب الشاي بالنعناع', 'غدا عندي امتحان مهم', 'صديقي سافر بعيد']) {
      const a = answerAssistant(q);
      expect(a.text.length, q).toBeGreaterThan(10);
      expect(a.text, q).not.toContain('غير متوفر');
      expect(a.handoff, q).toBe(false);
    }
    expect(answerAssistant('هههههه').text).toContain('ضحك');
  });
  it('answers dozens of natural phrases by topic', () => {
    const cases: Array<[string, string]> = [
      ['كم عمرك؟', 'age'], ['أنا جوعان', 'hungry'], ['أنا نعسان', 'sleepy'],
      ['أنا غضبان', 'angry'], ['واو', 'wow'], ['معك حق', 'agree'], ['يمكن', 'maybe'],
      ['ما أعرف', 'dontknow'], ['احكي قصة', 'story'], ['انصحني', 'advice'],
      ['أنا ملان', 'bored'], ['أنا مبسوط', 'mood-happy'], ['أنا زعلان', 'mood-sad'],
      ['شكرا لك', 'thanks'], ['تصبح على خير', 'bye'], ['من وين انت؟', 'where-from'],
    ];
    for (const [q, topic] of cases) expect(answerAssistant(q).topic, q).toBe(topic);
  });
  it('does simple maths and stays honest on general questions', () => {
    expect(answerAssistant('كم ٥ + ٧؟').text).toContain('12');
    expect(answerAssistant('ما هي عاصمة اليابان؟').text).toContain('ما أخترع');
  });
});

describe('store assistant — Antigravity review improvements', () => {
  it('understands Hassaniya/Levantine/Egyptian paid-but-stuck phrasing', () => {
    for (const q of ['خلصت وما وصلي الشحن', 'لسا ما وصل طلبي', 'لسه ما وصل الشحن']) {
      expect(answerAssistant(q).topic, q).toBe('paid-stuck');
    }
  });
  it('troubleshoots payment problems step by step without a second payment', () => {
    const a = answerAssistant('حولت مبلغ ناقص، ماذا أفعل؟');
    expect(a.topic).toBe('payment-trouble');
    expect(a.text).toContain('دون دفع ثانٍ');
    expect(a.handoff).toBe(true);
  });
  it('routes product abbreviations without inventing prices', async () => {
    const { productSearchAnswer } = await import('./assistant');
    expect(productSearchAnswer('عندكم ff؟')?.text).toContain('Free Fire');
    expect(productSearchAnswer('ابغى روبوكس')?.text).toContain('Roblox');
  });
  it('extracts flexible order codes with spaces and Arabic digits', async () => {
    const { extractOrderCode } = await import('./assistant');
    expect(extractOrderCode('كود طلبي 1234 56')).toBe('123456');
    expect(extractOrderCode('طلبي #١٢٣٤٥٦')).toBe('123456');
  });
  it('offers human handoff after repeated not-understood questions', () => {
    const history = [
      { role: 'assistant' as const, text: 'x', topic: 'chat' },
      { role: 'assistant' as const, text: 'y', topic: 'chat' },
    ];
    const a = answerAssistant('ما هي عاصمة كوكب زحل؟', history);
    expect(a.topic).toBe('handoff');
    expect(a.handoff).toBe(true);
  });
});
