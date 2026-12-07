import type { Game, Product } from "./types";

/** Only the four games approved for Amir Shop may appear in the public catalog. */
const PUBLIC_GAME_SLUGS = new Set(["pubg", "pubg-mobile", "free-fire", "efootball", "fc-mobile"]);

export function isPublicGame(game: Pick<Game, "enabled" | "slug">): boolean {
  return game.enabled && PUBLIC_GAME_SLUGS.has(game.slug);
}

/** Never expose a package priced in a different currency than the store. */
export function isCurrencyAlignedProduct(product: Pick<Product, "enabled" | "currency">, storeCurrency: string): boolean {
  return product.enabled && String(product.currency) === storeCurrency;
}
