import { cn } from "@/lib/utils";

/** Amir Shop monogram: a warm gold A on a dark, rounded tile. */
export function BrandMark({ className, size = 28 }: { className?: string; size?: number }) {
  return (
    <svg role="img" aria-label="Amir Shop" width={size} height={size} viewBox="0 0 64 64" className={cn("shrink-0 select-none", className)} xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="amir-gold" x1="8" y1="4" x2="56" y2="60" gradientUnits="userSpaceOnUse"><stop stopColor="#FFF0B0"/><stop offset=".48" stopColor="#E7B84F"/><stop offset="1" stopColor="#A66A16"/></linearGradient>
        <linearGradient id="amir-bg" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse"><stop stopColor="#25202E"/><stop offset="1" stopColor="#08080D"/></linearGradient>
      </defs>
      <rect x="1" y="1" width="62" height="62" rx="17" fill="url(#amir-bg)" stroke="#D6A84B" strokeOpacity=".55" strokeWidth="1.5"/>
      <path d="M15 47 29.3 15.5c1.1-2.4 4.4-2.4 5.5 0L49 47h-9l-2.7-6.4H26.6L24 47h-9Zm14.5-14h4.8L32 27l-2.5 6Z" fill="url(#amir-gold)"/>
      <path d="m47 12 1.8 4.2L53 18l-4.2 1.8L47 24l-1.8-4.2L41 18l4.2-1.8L47 12Z" fill="#FFF0B0"/>
    </svg>
  );
}
