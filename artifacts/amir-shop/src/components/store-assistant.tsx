import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link } from 'wouter';
import { Bot, Headphones, Send, X } from 'lucide-react';
import { ASSISTANT_QUICK_QUESTIONS, answerAssistant } from '@/lib/assistant';

type Message = {
  role: 'assistant' | 'user';
  text: string;
  links?: Array<{ href: string; label: string }>;
};

/**
 * Free on-site assistant: answers in the browser from store knowledge,
 * no API key and no customer data leaves the page. Unknown questions
 * hand off to human support instead of inventing an answer.
 */
export function StoreAssistant() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<Message[]>([
    {
      role: 'assistant',
      text: 'أهلاً بك في Amir Shop. اسألني عن الشحن، الدفع، الباقات، أو تتبع طلبك، وإن احتجت إنساناً أحوّلك للدعم.',
      links: [{ href: '/support', label: 'الدعم البشري' }],
    },
  ]);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages, open]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const ask = (question: string) => {
    const trimmed = question.trim();
    if (!trimmed) return;
    const answer = answerAssistant(trimmed);
    setMessages((current) => [
      ...current,
      { role: 'user', text: trimmed },
      { role: 'assistant', text: answer.text, links: answer.links },
    ]);
    setInput('');
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    ask(input);
  };

  return (
    <div dir="rtl" className="fixed bottom-4 end-4 z-[60] sm:bottom-6 sm:end-6">
      {open && (
        <section
          aria-label="مساعد Amir Shop"
          className="t-pop mb-3 flex max-h-[min(620px,calc(100dvh-7rem))] w-[min(92vw,380px)] flex-col overflow-hidden rounded-3xl border border-[#c6a15b]/35 bg-[#0c0a12]/97 shadow-[0_30px_80px_rgba(0,0,0,.65),0_0_50px_rgba(124,92,255,.18)] backdrop-blur-xl"
        >
          <header className="flex items-center gap-3 border-b border-[#c6a15b]/15 bg-gradient-to-l from-[#1a130a] via-[#120d20] to-[#0c0a12] px-4 py-3.5">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-[#c6a15b]/40 bg-[#c6a15b]/10 text-[#e6ca83] shadow-[0_0_24px_rgba(198,161,91,.35)]">
              <Bot className="h-5 w-5" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-black text-[#f6efdf]">مساعد Amir Shop</span>
              <span className="block text-[10px] font-semibold text-[#a99b7e]">يجاوب من معلومات المتجر • الدعم البشري عند الحاجة</span>
            </span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="إغلاق المساعد"
              className="rounded-lg border border-white/10 p-2 text-[#d9cba9] transition hover:border-[#c6a15b]/40"
            >
              <X className="h-4 w-4" />
            </button>
          </header>

          <div ref={listRef} className="flex-1 space-y-3 overflow-y-auto px-4 py-4" aria-live="polite">
            {messages.map((message, index) => (
              <div key={index} className={message.role === 'user' ? 'flex justify-start' : 'flex justify-end'}>
                <div
                  className={
                    message.role === 'user'
                      ? 'max-w-[85%] rounded-2xl rounded-bl-md bg-gradient-to-r from-[#e4c77f] to-[#b78b43] px-3.5 py-2.5 text-xs font-bold leading-6 text-[#17130b]'
                      : 'max-w-[88%] rounded-2xl rounded-br-md border border-white/[.07] bg-white/[.04] px-3.5 py-2.5 text-xs leading-6 text-[#e8dcc0]'
                  }
                >
                  <p>{message.text}</p>
                  {message.links && message.links.length > 0 && (
                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      {message.links.map((link) => (
                        <Link
                          key={`${link.href}-${link.label}`}
                          href={link.href}
                          onClick={() => setOpen(false)}
                          className="inline-flex items-center gap-1 rounded-full border border-[#c6a15b]/35 bg-[#c6a15b]/[.08] px-2.5 py-1 text-[10px] font-black text-[#ecd28f] transition hover:bg-[#c6a15b]/[.16]"
                        >
                          {link.href === '/support' && <Headphones className="h-3 w-3" />}
                          {link.label}
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap gap-1.5 px-4 pb-2">
            {ASSISTANT_QUICK_QUESTIONS.map((question) => (
              <button
                key={question}
                type="button"
                onClick={() => ask(question)}
                className="rounded-full border border-white/10 bg-white/[.03] px-2.5 py-1.5 text-[10px] font-bold text-[#cfc4ac] transition hover:border-[#c6a15b]/45 hover:text-[#f4d995]"
              >
                {question}
              </button>
            ))}
          </div>

          <form onSubmit={submit} className="flex items-center gap-2 border-t border-[#c6a15b]/15 p-3">
            <input
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder="اكتب سؤالك…"
              aria-label="سؤالك للمساعد"
              className="min-w-0 flex-1 rounded-xl border border-[#c6a15b]/20 bg-black/40 px-3.5 py-2.5 text-xs text-[#f3ead8] outline-none placeholder:text-[#94876e] focus:border-[#c6a15b]/60"
            />
            <button
              type="submit"
              aria-label="إرسال السؤال"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-r from-[#e4c77f] to-[#b78b43] text-[#17130b] transition hover:brightness-110"
            >
              <Send className="h-4 w-4 -scale-x-100" />
            </button>
          </form>
        </section>
      )}

      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-label={open ? 'إغلاق مساعد المتجر' : 'فتح مساعد المتجر'}
        className="t-btn ms-auto flex items-center gap-2 rounded-full border border-[#e6cb87]/50 bg-gradient-to-r from-[#e4c77f] to-[#b78b43] px-4 py-3 text-xs font-black text-[#17130b] shadow-[0_16px_44px_rgba(198,161,91,.45)]"
      >
        <Bot className="h-5 w-5" />
        مساعد المتجر
        <span className="relative flex h-2 w-2">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-700 opacity-60" />
          <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-800" />
        </span>
      </button>
    </div>
  );
}
