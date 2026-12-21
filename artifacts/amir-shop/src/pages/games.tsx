import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Link } from 'wouter';
import { supabase } from '@/lib/supabase';
import type { Database } from '@/lib/database.types';
import { ArrowLeft, Clock3, Gamepad2, Search } from 'lucide-react';
import { officialGameArtwork } from '@/lib/official-art';

type Game = Database['public']['Tables']['games']['Row'];

/** Names/artwork only — packages and prices open inside each game after sign-in. */
const showcaseGames = [
  { name: 'PUBG Mobile', ar: 'ببجي موبايل', image: 'official/pubg-mobile.webp', badge: 'الأكثر مبيعاً' },
  { name: 'Free Fire', ar: 'فري فاير', image: 'official/free-fire.webp', badge: 'جديد' },
  { name: 'eFootball', ar: 'إي فوتبول', image: 'official/efootball.webp', badge: 'قريباً' },
  { name: 'FC Mobile', ar: 'إف سي موبايل', image: 'official/fc-mobile.webp', badge: 'الأكثر مبيعاً' },
  { name: 'Mobile Legends', ar: 'موبايل ليجندز', image: 'official/mobile-legends.webp', badge: 'قريباً' },
  { name: 'Roblox', ar: 'روبلوكس', image: 'official/roblox.webp', badge: 'قريباً' },
  { name: 'Clash of Clans', ar: 'كلاش أوف كلانس', image: 'official/clash-of-clans.webp', badge: 'قريباً' },
  { name: 'Clash Royale', ar: 'كلاش رويال', image: 'official/clash-royale.webp', badge: 'قريباً' },
  { name: 'Brawl Stars', ar: 'براول ستارز', image: 'official/brawl-stars.webp', badge: 'قريباً' },
];

function asset(path: string) {
  return `${import.meta.env.BASE_URL}${path.replace(/^\//, '')}`;
}

export default function GamesPage() {
  const [games, setGames] = useState<Game[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    let alive = true;
    async function load() {
      try {
        const timeout = new Promise<never>((_, reject) => setTimeout(() => reject(new Error('timeout')), 8000));
        const result = await Promise.race([
          supabase.from('games').select('*').eq('active', true).order('name'),
          timeout,
        ]);
        if (result.error) throw result.error;
        if (alive) setGames(result.data || []);
      } catch (error) {
        console.error('Could not load games:', error);
        if (alive) setGames([]);
      } finally {
        if (alive) setLoading(false);
      }
    }
    void load();
    return () => { alive = false; };
  }, []);

  const term = search.trim().toLowerCase();
  const filtered = useMemo(
    () => games.filter(game => game.name.toLowerCase().includes(term)),
    [games, term],
  );
  const showcase = showcaseGames.filter(
    game => game.name.toLowerCase().includes(term) || game.ar.includes(search.trim()),
  );

  return (
    <main dir="rtl" className="marketplace-gold mx-auto w-full max-w-[1400px] flex-1 px-4 py-10 sm:px-6">
      <div className="mb-7 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="mb-2 text-[10px] font-bold tracking-[.22em] text-[#b99b5d]">GAME TOP-UP</p>
          <h1 className="flex items-center gap-2.5 text-2xl font-black text-[#f6efdf] sm:text-3xl">
            <Gamepad2 className="h-7 w-7 text-[#d7b86f]" />شحن الألعاب
          </h1>
          <p className="mt-2 text-xs leading-6 text-[#93866c]">اختر لعبتك لفتح قسمها. الباقات والأسعار تظهر بعد تسجيل الدخول.</p>
        </div>
        <label className="flex w-full items-center gap-2 rounded-full border border-[#c6a15b]/25 bg-[#11100c] px-4 py-3 sm:w-72">
          <Search className="h-4 w-4 shrink-0 text-[#b99b5d]" />
          <input value={search} onChange={event => setSearch(event.target.value)} placeholder="ابحث عن لعبة…" aria-label="ابحث عن لعبة"
            className="min-w-0 flex-1 bg-transparent text-xs text-[#eee3cd] outline-none placeholder:text-[#94876e]" />
        </label>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 gap-4 min-[520px]:grid-cols-2 xl:grid-cols-4">
          {[1, 2, 3, 4].map(n => <div key={n} className="t-shimmer aspect-[4/3.4] animate-pulse rounded-3xl border border-[#c6a15b]/10 bg-[#11100c]" />)}
        </div>
      ) : games.length > 0 && filtered.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-[#c6a15b]/20 bg-[#11100c]/70 py-14 text-center text-sm text-[#a99b7e]">لم نعثر على لعبة مطابقة.</div>
      ) : (
        <div className="grid grid-cols-1 gap-4 min-[520px]:grid-cols-2 xl:grid-cols-4">
          {filtered.map((game, index) => {
            const art = game.image || officialGameArtwork[game.name.toLowerCase()] || 'catalog/game-memberships.svg';
            const imageSrc = art.startsWith('http') ? art : asset(art);
            return (
              <motion.article key={game.id} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * .04 }}
                className="t-card holo-card group relative overflow-hidden rounded-3xl border border-[#c6a15b]/25 shadow-[0_18px_45px_rgba(0,0,0,.45)] transition hover:-translate-y-1 hover:border-[#d7b86f]/60">
                <div className="relative aspect-[4/3.6] overflow-hidden sm:aspect-[4/3.2]">
                  <img src={imageSrc} alt={game.name} loading="lazy" decoding="async" className="lux-kenburns h-full w-full object-cover transition duration-700 group-hover:scale-105"
                    onError={event => { event.currentTarget.src = asset('catalog/game-memberships.svg'); }} />
                  <div className="holo-foil" aria-hidden="true" /><div className="absolute inset-0 bg-gradient-to-t from-black/92 via-black/35 to-transparent" />
                  <div className="absolute inset-x-0 bottom-0 p-4">
                    <h2 className="text-base font-black text-white drop-shadow" dir="auto">{game.name}</h2>
                    <Link href={`/games/${game.id}`} aria-label={`فتح قسم ${game.name}`}
                      className="mt-3 flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#f0d48c] to-[#b78b43] py-3 text-xs font-black text-[#17130b] shadow-[0_10px_30px_rgba(198,161,91,.4)] transition hover:brightness-110">
                      فتح القسم<ArrowLeft className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>
              </motion.article>
            );
          })}
          {games.length === 0 && showcase.map((game, index) => (
            <motion.article key={game.name} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * .04 }}
              className="t-card holo-card group relative overflow-hidden rounded-3xl border border-[#c6a15b]/25 shadow-[0_18px_45px_rgba(0,0,0,.45)]">
              <div className="relative aspect-[4/3.6] overflow-hidden sm:aspect-[4/3.2]">
                <img src={asset(game.image)} alt={game.name} loading="lazy" decoding="async" className="lux-kenburns h-full w-full object-cover transition duration-700 group-hover:scale-105" />
                <div className="holo-foil" aria-hidden="true" /><div className="absolute inset-0 bg-gradient-to-t from-black/92 via-black/35 to-transparent" />
                <span className="absolute end-3 top-3 rounded-full bg-gradient-to-r from-[#f0d48c] to-[#b78b43] px-2.5 py-1 text-[9px] font-black text-[#17130b] shadow-lg">{game.badge}</span>
                <div className="absolute inset-x-0 bottom-0 p-4">
                  <h2 className="text-base font-black text-white drop-shadow">{game.ar} <span className="text-[11px] font-semibold text-white/55" dir="ltr">{game.name}</span></h2>
                  <span aria-disabled="true" className="mt-3 flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-black/45 py-3 text-xs font-bold text-white/70 backdrop-blur">
                    ستتوفر قريباً<Clock3 className="h-3.5 w-3.5" />
                  </span>
                </div>
              </div>
            </motion.article>
          ))}
        </div>
      )}
    </main>
  );
}
