import { test, expect } from "bun:test";
import { buildStorefrontAssistantReply, detectAssistantLocale } from "@/lib/nexa-bot/storefront-reply";

const games = [
  { slug: "pubg-mobile", name: "PUBG Mobile" },
  { slug: "free-fire", name: "Free Fire" },
  { slug: "fc-mobile", name: "FC Mobile" },
];

test("assistant detects Arabic and English", () => {
  expect(detectAssistantLocale("مرحبا" )).toBe("ar");
  expect(detectAssistantLocale("Hello there")).toBe("en");
});

test("assistant greets in the visitor's language", () => {
  expect(buildStorefrontAssistantReply("مرحبا", games, false).answer).toContain("أهلًا");
  expect(buildStorefrontAssistantReply("Hello", games, false).answer).toContain("Welcome");
});

test("assistant never invents prices or packages when none are approved", () => {
  const ar = buildStorefrontAssistantReply("كم سعر شدات PUBG؟", games, false);
  const en = buildStorefrontAssistantReply("What is the price of PUBG UC?", games, false);
  expect(ar.intent).toBe("assistant.catalog_pending");
  expect(ar.answer).toContain("قيد المراجعة");
  expect(en.intent).toBe("assistant.catalog_pending");
  expect(en.answer).toContain("still being verified");
  expect(ar.answer).not.toContain("Rp");
  expect(en.answer).not.toContain("IDR");
});

test("assistant explains order tracking and payment safely", () => {
  expect(buildStorefrontAssistantReply("وين طلبي؟", games, false).answer).toContain("AMIR-");
  expect(buildStorefrontAssistantReply("How do I pay?", games, false).answer).toContain("Do not transfer");
});
