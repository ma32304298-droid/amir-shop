import { test, expect } from "bun:test";
import { verifyCatalogOrder } from "@/lib/orders/verify-catalog-order";
import type { Game, Product } from "@/lib/catalog/types";

const games = [{ id: "pubg", slug: "pubg-mobile", name: "PUBG Mobile", enabled: true, sortOrder: 1, categoryIds: [], orderFieldSchema: [] }] as Game[];
const products = [{ id: "uc60", gameId: "pubg", name: "UC", denomination: "60", priceIdr: 500, currency: "IDR", enabled: true, sortOrder: 1 }] as Product[];
const item = { gameName: "PUBG Mobile", productName: "60 UC", price: 500 };

test("order verification rejects catalog currency mismatches", () => {
  expect(verifyCatalogOrder([item], 500, games, products, "MRU")).toEqual({ ok: false, reason: "no-approved-packages" });
});

test("order verification accepts exact server prices only", () => {
  expect(verifyCatalogOrder([item], 500, games, products, "IDR")).toEqual({ ok: true, items: [{ gameName: "PUBG Mobile", productName: "60 UC", price: 500 }], total: 500 });
  expect(verifyCatalogOrder([{ ...item, price: 1 }], 1, games, products, "IDR")).toEqual({ ok: false, reason: "price-mismatch" });
  expect(verifyCatalogOrder([item], 1, games, products, "IDR")).toEqual({ ok: false, reason: "total-mismatch" });
  expect(verifyCatalogOrder([{ ...item, gameName: "Valorant" }], 500, games, products, "IDR")).toEqual({ ok: false, reason: "unknown-item" });
});
