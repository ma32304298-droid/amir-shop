import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useLocation } from 'wouter';
import { Bot, Check, Copy, Eraser, Headphones, Lock, Mic, MicOff, Send, Sparkles, ThumbsDown, ThumbsUp, Volume2, VolumeX, X } from 'lucide-react';
import {
  ASSISTANT_ACTIONS,
  ASSISTANT_GREETING,
  ASSISTANT_QUICK_QUESTIONS,
  answerAssistant,
  assistantSuggestionsFor,
  type AssistantTurn,
} from '@/lib/assistant';
import { askGemini, shouldAskGemini } from '@/lib/gemini-assistant';

type Message = AssistantTurn & {
  links?: Array<{ href: string; label: string }>;
  suggestions?: string[];
  feedback?: 'up' | 'down';
};

const GREETING: Message = {
  role: 'assistant',
  text: ASSISTANT_GREETING,
  topic: 'greeting',
  links: [
    { href: '/games', label: 'قسم شحن الألعاب' },
    { href: '/support', label: 'الدعم البشري' },
  ],
  suggestions: [...ASSISTANT_QUICK_QUESTIONS],
};

/**
 * Free on-site assistant: answers in the browser from store knowledge,
 * no API key and no customer data leaves the page. Understands Arabic
 * dialect, typos and follow-up questions; unknown questions hand off to
 * human support instead of inventing an answer.
 */
const CONTEXTUAL_CHIPS: Array<{ match: (path: string) => boolean; chips: string[] }> = [
  { match: (p) => p.startsWith('/track') || p.startsWith('/orders'), chips: ['أين أتتبع طلبي؟', 'دفعت ولم يتغير وضع طلبي', 'كم يستغرق التنفيذ؟'] },
  { match: (p) => p.startsWith('/support'), chips: ['عندي مشكلة في طلب', 'أدخلت ID خاطئ، ماذا أفعل؟', 'كيف أدفع؟'] },
  { match: (p) => p.startsWith('/order'), chips: ['كيف أدفع ببنكيلي؟', 'ماذا أكتب في إثبات التحويل؟', 'أدخلت ID خاطئ، ماذا أفعل؟'] },
  { match: (p) => p.startsWith('/wallet'), chips: ['ما هي محفظة النقاط؟', 'كيف أشحن لعبة؟'] },
  { match: (p) => p.startsWith('/account'), chips: ['نسيت كلمة المرور', 'كيف أشحن لعبة؟'] },
];

export function StoreAssistant() {
  const [location] = useLocation();
  const contextualChips = CONTEXTUAL_CHIPS.find((entry) => entry.match(location))?.chips ?? [];
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [typing, setTyping] = useState(false);
  const [listening, setListening] = useState(false);
  const [micError, setMicError] = useState('');
  const [voiceOut, setVoiceOut] = useState(false);
  const [copied, setCopied] = useState<number | 'summary' | null>(null);
  const recognitionRef = useRef<{ stop: () => void } | null>(null);
  const [messages, setMessages] = useState<Message[]>(() => {
    try {
      const saved = sessionStorage.getItem('amir-assistant-thread');
      if (saved) {
        const parsed = JSON.parse(saved) as Message[];
        if (Array.isArray(parsed) && parsed.length > 0) return parsed.slice(-30);
      }
    } catch { /* private mode */ }
    return [GREETING];
  });
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: 'smooth' });
    try { sessionStorage.setItem('amir-assistant-thread', JSON.stringify(messages.slice(-30))); } catch { /* ignore */ }
  }, [messages, open, typing]);

  const speak = (text: string) => {
    if (!voiceOut || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text.replace(/[🌟👋🎮📱🏷️👛📚⚠️]/g, ''));
    utterance.lang = 'ar-SA';
    window.speechSynthesis.speak(utterance);
  };

  const toggleListening = () => {
    setMicError('');
    if (listening) { recognitionRef.current?.stop(); setListening(false); return; }
    const Recognition = (window as unknown as { SpeechRecognition?: unknown; webkitSpeechRecognition?: unknown }).SpeechRecognition
      ?? (window as unknown as { webkitSpeechRecognition?: unknown }).webkitSpeechRecognition;
    // Diagnosis (2026-12-21): on many Android in-app browsers/WebViews
    // SpeechRecognition is missing, or exists but fails with
    // service-not-allowed/network because recognition is a cloud service
    // of the browser vendor. Never fail silently: explain in Arabic and
    // point to typing / quick actions instead.
    if (!Recognition) {
      setMicError('متصفحك الحالي لا يدعم الإملاء الصوتي. جرّب فتح الموقع في Chrome، أو اكتب سؤالك هنا وسأجاوبك فوراً.');
      inputRef.current?.focus();
      return;
    }
    if (!window.isSecureContext) {
      setMicError('الإملاء الصوتي يحتاج اتصالاً آمناً HTTPS. اكتب سؤالك هنا وسأجاوبك فوراً.');
      return;
    }
    const recognition = new (Recognition as new () => {
      lang: string; interimResults: boolean; continuous: boolean; maxAlternatives: number;
      onresult: ((event: { resultIndex: number; results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null;
      onend: (() => void) | null; onerror: ((event: { error?: string }) => void) | null;
      start: () => void; stop: () => void;
    })();
    recognition.lang = 'ar-SA';
    recognition.interimResults = true;
    recognition.continuous = false;
    recognition.maxAlternatives = 1;
    recognition.onresult = (event) => {
      let transcript = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        transcript += event.results[i]?.[0]?.transcript ?? '';
      }
      if (transcript.trim()) setInput(transcript.trim());
    };
    recognition.onend = () => setListening(false);
    recognition.onerror = (event) => {
      setListening(false);
      const code = event?.error ?? '';
      const messages: Record<string, string> = {
        'not-allowed': 'المايك محظور: اسمح للموقع باستخدام المايك من إعدادات المتصفح، أو اكتب سؤالك هنا.',
        'service-not-allowed': 'خدمة الإملاء غير متاحة في هذا المتصفح. افتح الموقع في Chrome أو اكتب سؤالك هنا.',
        network: 'الإملاء الصوتي يحتاج إنترنت ويعالجه متصفحك؛ تحقق من اتصالك أو اكتب سؤالك هنا.',
        'no-speech': 'ما سمعت صوتاً. قرّب الهاتف وتكلم بوضوح، أو اكتب سؤالك هنا.',
        'audio-capture': 'تعذر الوصول للمايك على جهازك. اكتب سؤالك هنا وسأجاوبك فوراً.',
        'language-not-supported': 'العربية غير مدعومة صوتياً في متصفحك. اكتب سؤالك بالعربية هنا.',
        aborted: '',
      };
      const message = messages[code] ?? 'تعذر تشغيل المايك في متصفحك. اكتب سؤالك هنا وسأجاوبك فوراً.';
      if (message) setMicError(message);
    };
    recognitionRef.current = recognition;
    try {
      recognition.start();
      setListening(true);
    } catch {
      setListening(false);
      setMicError('تعذر تشغيل المايك الآن. اكتب سؤالك هنا وسأجاوبك فوراً.');
    }
  };

  const copyText = async (text: string, marker: number | 'summary') => {
    try { await navigator.clipboard.writeText(text); setCopied(marker); setTimeout(() => setCopied(null), 1600); } catch { /* ignore */ }
  };

  const handoffSummary = () => {
    const lines = messages.filter((m) => m.topic !== 'sensitive').slice(-8)
      .map((m) => `${m.role === 'user' ? 'أنا' : 'المساعد'}: ${m.text}`);
    return 'مرحباً دعم Amir Shop، هذه ملخص محادثتي مع مساعد الموقع:\n' + lines.join('\n');
  };

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const ask = (question: string) => {
    const trimmed = question.trim();
    if (!trimmed || typing) return;
    const history: AssistantTurn[] = messages.map(({ role, text, topic }) => ({ role, text, topic }));
    const answer = answerAssistant(trimmed, history);
    // Never echo sensitive input back into the transcript.
    const shownUserText = answer.topic === 'sensitive' ? '••• (بيانات حساسة محجوبة)' : trimmed;
    setMessages((current) => [...current, { role: 'user', text: shownUserText }]);
    setInput('');
    setTyping(true);
    const finish = (text: string, topic: string) => {
      setTyping(false);
      setMessages((current) => [
        ...current,
        { role: 'assistant', text, topic, links: answer.links, suggestions: answer.suggestions },
      ]);
      speak(text);
    };
    if (shouldAskGemini(answer.topic, answer.confidence, trimmed)) {
      // General question the built-in assistant missed: try Gemini via our
      // server function; on any failure fall back to the built-in answer.
      void askGemini(trimmed).then((geminiText) => {
        if (geminiText) finish(geminiText, 'gemini');
        else timerRef.current = setTimeout(() => finish(answer.text, answer.topic), 200);
      });
    } else {
      timerRef.current = setTimeout(() => finish(answer.text, answer.topic), 420);
    }
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    ask(input);
  };

  const clear = () => {
    if (timerRef.current) clearTimeout(timerRef.current);
    try { sessionStorage.removeItem('amir-assistant-thread'); } catch { /* ignore */ }
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    setTyping(false);
    setMessages([GREETING]);
    inputRef.current?.focus();
  };

  const lastSuggestions =
    [...messages].reverse().find((m) => m.role === 'assistant' && m.suggestions?.length)?.suggestions ??
    ASSISTANT_QUICK_QUESTIONS;

  return (
    <div dir="rtl" className="fixed inset-x-3 bottom-4 z-[60] flex flex-col items-end sm:inset-x-auto sm:bottom-6 sm:end-6">
      {open && (
        <section
          aria-label="مساعد Amir Shop"
          className="t-pop relative mb-3 flex max-h-[min(640px,calc(100dvh-7rem))] w-[min(100%,392px)] flex-col overflow-hidden rounded-[1.75rem] border border-[#c6a15b]/40 bg-[#0c0a12]/[0.98] shadow-[0_34px_90px_rgba(0,0,0,.7),0_0_60px_rgba(198,161,91,.16),inset_0_1px_0_rgba(246,239,223,.08)] backdrop-blur-xl"
        >
          {/* ambient luxury glows */}
          <div aria-hidden className="pointer-events-none absolute -top-24 start-1/4 h-48 w-48 rounded-full bg-[#c6a15b]/[0.13] blur-3xl" />
          <div aria-hidden className="pointer-events-none absolute -bottom-28 -end-10 h-52 w-52 rounded-full bg-[#7c5cff]/[0.12] blur-3xl" />

          <header className="relative flex items-center gap-3 border-b border-[#c6a15b]/20 bg-gradient-to-l from-[#221708] via-[#171126] to-[#0c0a12] px-4 py-3.5">
            <span className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-[#e6cb87]/50 bg-gradient-to-br from-[#e4c77f]/25 to-[#7c5cff]/20 text-[#f0d48c] shadow-[0_0_28px_rgba(198,161,91,.45)]">
              <Bot className="h-5 w-5" />
              <Sparkles className="absolute -top-1.5 -end-1.5 h-3.5 w-3.5 text-[#e6cb87]" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block bg-gradient-to-l from-[#f6efdf] via-[#e6cb87] to-[#c6a15b] bg-clip-text text-sm font-black text-transparent">
                مساعد Amir Shop
              </span>
              <span className="mt-0.5 flex items-center gap-1.5 text-[10px] font-semibold text-[#b7a888]">
                <span className="relative flex h-1.5 w-1.5">
                  <span className="absolute h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60 motion-reduce:animate-none" />
                  <span className="relative h-1.5 w-1.5 rounded-full bg-emerald-400" />
                </span>
                يفهم العربية واللهجة • الدعم البشري عند الحاجة
              </span>
            </span>
            <button
              type="button"
              onClick={() => { setVoiceOut((v) => !v); if (voiceOut && 'speechSynthesis' in window) window.speechSynthesis.cancel(); }}
              aria-label={voiceOut ? 'إيقاف الرد الصوتي' : 'تشغيل الرد الصوتي'}
              title="الرد الصوتي"
              className="rounded-lg border border-white/10 p-2 text-[#d9cba9] transition hover:border-[#c6a15b]/50 hover:text-[#f4d995]"
            >
              {voiceOut ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={clear}
              aria-label="مسح المحادثة والبدء من جديد"
              title="محادثة جديدة"
              className="rounded-lg border border-white/10 p-2 text-[#d9cba9] transition hover:border-[#c6a15b]/50 hover:text-[#f4d995]"
            >
              <Eraser className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="إغلاق المساعد"
              className="rounded-lg border border-white/10 p-2 text-[#d9cba9] transition hover:border-[#c6a15b]/50 hover:text-[#f4d995]"
            >
              <X className="h-4 w-4" />
            </button>
          </header>

          <div
            ref={listRef}
            className="relative flex-1 space-y-3 overflow-y-auto scroll-smooth px-4 py-4 [scrollbar-width:thin]"
            aria-live="polite"
          >
            {messages.map((message, index) => (
              <div key={index} className={message.role === 'user' ? 'flex justify-start' : 'flex justify-end'}>
                <div
                  className={
                    message.role === 'user'
                      ? 'max-w-[85%] rounded-2xl rounded-bl-md bg-gradient-to-r from-[#f0d48c] via-[#e4c77f] to-[#b78b43] px-3.5 py-2.5 text-xs font-bold leading-6 text-[#17130b] shadow-[0_10px_28px_rgba(198,161,91,.35)]'
                      : 'max-w-[90%] rounded-2xl rounded-br-md border border-[#c6a15b]/[0.14] bg-white/[0.045] px-3.5 py-2.5 text-xs leading-6 text-[#ece0c4] shadow-[inset_0_1px_0_rgba(255,255,255,.05)]'
                  }
                >
                  {message.text.split('\n\n').map((paragraph, i) => (
                    <p key={i} className={i > 0 ? 'mt-2 border-t border-white/[0.07] pt-2' : undefined}>
                      {paragraph}
                    </p>
                  ))}
                  {message.links && message.links.length > 0 && (
                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      {message.links.map((link) => (
                        <Link
                          key={`${link.href}-${link.label}`}
                          href={link.href}
                          onClick={() => setOpen(false)}
                          className="inline-flex items-center gap-1 rounded-full border border-[#c6a15b]/40 bg-[#c6a15b]/[0.09] px-2.5 py-1 text-[10px] font-black text-[#f0d48c] transition hover:bg-[#c6a15b]/[0.2] hover:shadow-[0_0_16px_rgba(198,161,91,.35)]"
                        >
                          {link.href === '/support' && <Headphones className="h-3 w-3" />}
                          {link.label}
                        </Link>
                      ))}
                    </div>
                  )}
                  {message.role === 'assistant' && index > 0 && (
                    <div className="mt-2 flex items-center gap-1 border-t border-white/[0.06] pt-1.5">
                      <button type="button" aria-label="إجابة مفيدة" onClick={() => setMessages((c) => c.map((m, i) => i === index ? { ...m, feedback: 'up' } : m))} className={`rounded-md p-1 transition ${message.feedback === 'up' ? 'text-emerald-300' : 'text-[#8d7f63] hover:text-[#f4d995]'}`}><ThumbsUp className="h-3 w-3" /></button>
                      <button type="button" aria-label="إجابة غير مفيدة" onClick={() => setMessages((c) => c.map((m, i) => i === index ? { ...m, feedback: 'down' } : m))} className={`rounded-md p-1 transition ${message.feedback === 'down' ? 'text-red-300' : 'text-[#8d7f63] hover:text-[#f4d995]'}`}><ThumbsDown className="h-3 w-3" /></button>
                      <button type="button" aria-label="نسخ الإجابة" onClick={() => copyText(message.text, index)} className="rounded-md p-1 text-[#8d7f63] transition hover:text-[#f4d995]">{copied === index ? <Check className="h-3 w-3 text-emerald-300" /> : <Copy className="h-3 w-3" />}</button>
                      {message.feedback === 'down' && <Link href="/support" onClick={() => setOpen(false)} className="text-[9px] font-bold text-[#f0d48c] underline">حوّلني لإنسان</Link>}
                    </div>
                  )}
                </div>
              </div>
            ))}
            {typing && (
              <div className="flex justify-end" aria-label="المساعد يكتب">
                <div className="flex items-center gap-1.5 rounded-2xl rounded-br-md border border-[#c6a15b]/[0.14] bg-white/[0.045] px-4 py-3">
                  {[0, 1, 2].map((i) => (
                    <span
                      key={i}
                      className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#e6cb87] motion-reduce:animate-none"
                      style={{ animationDelay: `${i * 140}ms` }}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="relative grid grid-cols-3 gap-1.5 px-4 pb-2" aria-label="إجراءات سريعة">
            {ASSISTANT_ACTIONS.map((action) => (
              <button key={action.label} type="button" disabled={typing} onClick={() => ask(action.question)} className="rounded-xl border border-[#c6a15b]/25 bg-[#c6a15b]/[0.06] px-2 py-2 text-[10px] font-black text-[#f0d48c] transition hover:bg-[#c6a15b]/[0.16] disabled:opacity-50">{action.label}</button>
            ))}
          </div>
          {contextualChips.length > 0 && (
            <div className="relative flex flex-wrap gap-1.5 px-4 pb-2" aria-label="مساعدة حسب الصفحة">
              {contextualChips.map((question) => (
                <button key={question} type="button" disabled={typing} onClick={() => ask(question)}
                  className="rounded-full border border-[#e6cb87]/45 bg-[#e6cb87]/10 px-2.5 py-1.5 text-[10px] font-black text-[#f6e3ae] transition hover:bg-[#e6cb87]/20 disabled:opacity-50">
                  {question}
                </button>
              ))}
            </div>
          )}
          <div className="relative flex flex-wrap gap-1.5 px-4 pb-2.5" aria-label="أسئلة مقترحة">
            {lastSuggestions.map((question) => (
              <button
                key={question}
                type="button"
                disabled={typing}
                onClick={() => ask(question)}
                className="rounded-full border border-white/10 bg-white/[0.035] px-2.5 py-1.5 text-[10px] font-bold text-[#d8ccb0] transition hover:border-[#c6a15b]/55 hover:bg-[#c6a15b]/[0.1] hover:text-[#f6e3ae] disabled:opacity-50"
              >
                {question}
              </button>
            ))}
          </div>

          {assistantSuggestionsFor(input).length > 0 && (
            <div className="relative flex flex-wrap gap-1.5 px-4 pb-2" aria-label="اقتراحات أثناء الكتابة">
              {assistantSuggestionsFor(input).map((q) => (
                <button key={q} type="button" onClick={() => ask(q)} className="rounded-full border border-[#e6cb87]/40 bg-[#e6cb87]/10 px-2.5 py-1 text-[10px] font-bold text-[#f6e3ae]">{q}</button>
              ))}
            </div>
          )}
          <form onSubmit={submit} className="relative border-t border-[#c6a15b]/20 bg-black/30 p-3">
            <div className="flex items-center gap-2">
              <input
                ref={inputRef}
                value={input}
                onChange={(event) => setInput(event.target.value)}
                placeholder="اكتب سؤالك بالعربية أو اللهجة…"
                aria-label="سؤالك للمساعد"
                maxLength={500}
                className="min-w-0 flex-1 rounded-xl border border-[#c6a15b]/25 bg-black/50 px-3.5 py-2.5 text-xs text-[#f6efdf] outline-none transition placeholder:text-[#94876e] focus:border-[#e6cb87]/70 focus:shadow-[0_0_0_3px_rgba(198,161,91,.18)]"
              />
              {(
                <button type="button" onClick={toggleListening} aria-label={listening ? 'إيقاف الإملاء الصوتي' : 'اسأل بصوتك'} title="اسأل بصوتك (يعالجه متصفحك)" className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border transition ${listening ? 'border-red-400/60 bg-red-500/20 text-red-200 animate-pulse' : 'border-[#c6a15b]/30 text-[#f0d48c] hover:bg-[#c6a15b]/10'}`}>
                  {listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
                </button>
              )}
              <button
                type="submit"
                disabled={typing || !input.trim()}
                aria-label="إرسال السؤال"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-r from-[#f0d48c] to-[#b78b43] text-[#17130b] shadow-[0_10px_26px_rgba(198,161,91,.4)] transition hover:brightness-110 disabled:opacity-45 disabled:shadow-none"
              >
                <Send className="h-4 w-4 -scale-x-100" />
              </button>
            </div>
            {micError && <p role="alert" className="mt-2 rounded-lg border border-amber-400/30 bg-amber-400/10 px-2.5 py-1.5 text-[10px] font-bold leading-5 text-amber-200">{micError}</p>}
            {listening && <p className="mt-2 text-[10px] font-bold text-red-200">🎙️ أسمعك الآن… تكلم بالعربية</p>}
            <button type="button" onClick={() => copyText(handoffSummary(), 'summary')} className="mt-2 inline-flex items-center gap-1 rounded-full border border-white/10 px-2.5 py-1 text-[9px] font-bold text-[#d8ccb0] transition hover:border-[#c6a15b]/50 hover:text-[#f6e3ae]">
              {copied === 'summary' ? <Check className="h-3 w-3 text-emerald-300" /> : <Copy className="h-3 w-3" />}
              {copied === 'summary' ? 'نُسخ الملخص — الصقه عند الدعم' : 'انسخ ملخص المحادثة للدعم البشري'}
            </button>
            <p className="mt-2 flex items-center gap-1 text-[9px] font-semibold text-[#8d7f63]">
              <Lock className="h-3 w-3" />
              أسئلة المتجر تبقى عندنا، والأسئلة العامة قد تُرسل إلى Google Gemini. لا تشارك كلمة مرور أو رمز تحقق أو بيانات دفع.
            </p>
          </form>
        </section>
      )}

      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-label={open ? 'إغلاق مساعد المتجر' : 'فتح مساعد المتجر'}
        className="t-btn group ms-auto flex items-center gap-2 rounded-full border border-[#e6cb87]/60 bg-gradient-to-r from-[#f0d48c] via-[#e4c77f] to-[#b78b43] px-4 py-3 text-xs font-black text-[#17130b] shadow-[0_18px_48px_rgba(198,161,91,.5)] transition hover:brightness-110"
      >
        <Bot className="h-5 w-5 transition group-hover:-rotate-6" />
        مساعد المتجر
        <span className="relative flex h-2 w-2">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-700 opacity-60 motion-reduce:animate-none" />
          <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-800" />
        </span>
      </button>
    </div>
  );
}
