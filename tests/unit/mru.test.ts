import { test, expect } from "bun:test";
import { formatMru } from "@/lib/format/mru";
import { ORDER_ID_PATTERN, normalizeOrderId } from "@/lib/barcode";
import { generateOrderReference } from "@/lib/cart/message";

test("MRU formatter uses the Mauritanian ouguiya currency code", () => {
  expect(formatMru(500, "en")).toContain("MRU");
  expect(formatMru(500, "ar").length).toBeGreaterThan(0);
});

test("new order references use AMIR and legacy NEXA references remain readable", () => {
  const id = generateOrderReference(new Date("2026-12-06T12:00:00Z"));
  expect(id.startsWith("AMIR-261206-")).toBe(true);
  expect(ORDER_ID_PATTERN.test(id)).toBe(true);
  expect(ORDER_ID_PATTERN.test("NEXA-261206-A7KP")).toBe(true);
  expect(normalizeOrderId("amir261206a7kp")).toBe("AMIR-261206-A7KP");
});
