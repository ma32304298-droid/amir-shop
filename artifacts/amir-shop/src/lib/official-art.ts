/**
 * Official store artwork (Google Play listings of the publishers),
 * used nominatively to identify products the store tops up.
 * Sources documented in docs/official-artwork-sources.md.
 * No official partnership is claimed.
 */
export const officialGameArtwork: Record<string, string> = {
  'pubg mobile': 'official/pubg-mobile.webp',
  'free fire': 'official/free-fire.webp',
  efootball: 'official/efootball.webp',
  'fc mobile': 'official/fc-mobile.webp',
  'ea fc mobile': 'official/fc-mobile.webp',
  'mobile legends': 'official/mobile-legends.webp',
  'mobile legends: bang bang': 'official/mobile-legends.webp',
  roblox: 'official/roblox.webp',
  'clash of clans': 'official/clash-of-clans.webp',
  'clash royale': 'official/clash-royale.webp',
  'brawl stars': 'official/brawl-stars.webp',
};

/** Wide card artwork (first official Google Play screenshot) per app brand. */
export const officialAppArtwork: Record<string, string> = {
  netflix: 'official/netflix.webp',
  'shahid vip': 'official/shahid.webp',
  shahid: 'official/shahid.webp',
  spotify: 'official/spotify.webp',
  chatgpt: 'official/chatgpt.webp',
  claude: 'official/claude.webp',
  'google ai': 'official/google-gemini.webp',
  'google gemini': 'official/google-gemini.webp',
  gemini: 'official/google-gemini.webp',
};

export const officialAppIcons: Record<string, string> = {
  netflix: 'official/netflix-icon.webp',
  'shahid vip': 'official/shahid-icon.webp',
  shahid: 'official/shahid-icon.webp',
  spotify: 'official/spotify-icon.webp',
  chatgpt: 'official/chatgpt-icon.webp',
  claude: 'official/claude-icon.webp',
  'google ai': 'official/google-gemini-icon.webp',
  'google gemini': 'official/google-gemini-icon.webp',
  gemini: 'official/google-gemini-icon.webp',
};

export function officialArtworkFor(name: string): string | undefined {
  const key = name.trim().toLowerCase();
  return officialGameArtwork[key] || officialAppArtwork[key];
}
