import type { Game, Product } from "@/lib/catalog/types";
import { isPublicGame, isCurrencyAlignedProduct } from "@/lib/catalog/public-visibility";
import { productTitle } from "@/lib/whatsapp/template";

export type SubmittedOrderItem = { gameName: string; productName: string; price: number };
export type VerifiedOrderItem = { gameName: string; productName: string; price: number };
export type OrderVerification =
  | { ok: true; items: VerifiedOrderItem[]; total: number }
  | { ok: false; reason: "no-approved-packages" | "unknown-item" | "price-mismatch" | "total-mismatch" };

/** Rebuild an order from the server catalog. Client names/prices/totals are never authoritative. */
export function verifyCatalogOrder(
  submittedItems: SubmittedOrderItem[], submittedTotal: number,
  games: Game[], products: Product[], storeCurrency: string
): OrderVerification {
  const allowedGames = games.filter(isPublicGame);
  const allowedGameIds = new Set(allowedGames.map((game) => game.id));
  const allowedProducts = products.filter((product) =>
    allowedGameIds.has(product.gameId) && isCurrencyAlignedProduct(product, storeCurrency)
  );
  if (allowedProducts.length === 0) return { ok: false, reason: "no-approved-packages" };
  const items: VerifiedOrderItem[] = [];
  for (const submitted of submittedItems) {
    const game = allowedGames.find((candidate) => candidate.name.trim().toLowerCase() === submitted.gameName.trim().toLowerCase());
    if (!game) return { ok: false, reason: "unknown-item" };
    const product = allowedProducts.find((candidate) => candidate.gameId === game.id && productTitle(candidate).trim().toLowerCase() === submitted.productName.trim().toLowerCase());
    if (!product) return { ok: false, reason: "unknown-item" };
    if (submitted.price !== product.priceIdr) return { ok: false, reason: "price-mismatch" };
    items.push({ gameName: game.name, productName: productTitle(product), price: product.priceIdr });
  }
  const total = items.reduce((sum, item) => sum + item.price, 0);
  if (!Number.isSafeInteger(submittedTotal) || submittedTotal !== total) return { ok: false, reason: "total-mismatch" };
  return { ok: true, items, total };
}
