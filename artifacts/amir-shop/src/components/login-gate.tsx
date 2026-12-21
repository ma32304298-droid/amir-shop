import { Link } from 'wouter';
import { ArrowLeft, Lock, UserPlus } from 'lucide-react';

/**
 * Shown to guests instead of packages/prices. The section or game and
 * its official artwork stay visible; the offers open after sign-in.
 */
export function LoginGate({ title = 'الباقات والأسعار للمسجلين', compact = false }: { title?: string; compact?: boolean }) {
  return (
    <div role="note" aria-label={title}
      className={`relative overflow-hidden rounded-3xl border border-[#c6a15b]/30 bg-gradient-to-br from-[#171126] via-[#100e14] to-[#0d0c10] text-center shadow-[0_18px_45px_rgba(0,0,0,.45)] ${compact ? 'px-5 py-8' : 'px-6 py-12'}`}>
      <div className="pointer-events-none absolute -top-16 left-1/2 h-44 w-44 -translate-x-1/2 rounded-full bg-[#7c5cff]/15 blur-[70px]" aria-hidden="true" />
      <span className="relative mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-[#c6a15b]/35 bg-[#c6a15b]/[.09] text-[#e6ca83] shadow-[0_0_34px_rgba(198,161,91,.35)]">
        <Lock className="h-7 w-7" />
      </span>
      <h2 className="relative mt-5 text-xl font-black text-[#f6efdf]">{title}</h2>
      <p className="relative mx-auto mt-2 max-w-md text-sm leading-7 text-[#b9ad96]">
        سجّل دخولك أو أنشئ حساباً جديداً لعرض الباقات والأسعار بالأوقية وإتمام طلبك.
      </p>
      <div className="relative mt-6 flex flex-col justify-center gap-3 sm:flex-row">
        <Link href="/account" className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#f0d48c] to-[#b78b43] px-8 py-3.5 text-sm font-black text-[#17130b] shadow-[0_12px_34px_rgba(198,161,91,.4)] transition hover:brightness-110">
          تسجيل الدخول<ArrowLeft className="h-4 w-4" />
        </Link>
        <Link href="/account" className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#d7b86f]/40 bg-[#d7b86f]/[.07] px-8 py-3.5 text-sm font-black text-[#ecd28f] transition hover:bg-[#d7b86f]/[.15]">
          <UserPlus className="h-4 w-4" />إنشاء حساب جديد
        </Link>
      </div>
    </div>
  );
}
