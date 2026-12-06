import { test, expect } from "bun:test";
import { isPublicGame, isCurrencyAlignedProduct } from "@/lib/catalog/public-visibility";

test("public catalog only includes the approved game families", () => {
  expect(isPublicGame({ enabled: true, slug: "pubg" })).toBe(true);
  expect(isPublicGame({ enabled: true, slug: "free-fire" })).toBe(true);
  expect(isPublicGame({ enabled: true, slug: "efootball" })).toBe(true);
  expect(isPublicGame({ enabled: true, slug: "fc-mobile" })).toBe(true);
  expect(isPublicGame({ enabled: true, slug: "valorant" })).toBe(false);
  expect(isPublicGame({ enabled: false, slug: "pubg" })).toBe(false);
});

test("public catalog never exposes products priced in another currency", () => {
  expect(isCurrencyAlignedProduct({ enabled: true, currency: "IDR" }, "MRU")).toBe(false);
  expect(isCurrencyAlignedProduct({ enabled: true, currency: "IDR" }, "IDR")).toBe(true);
  expect(isCurrencyAlignedProduct({ enabled: false, currency: "IDR" }, "IDR")).toBe(false);
});
