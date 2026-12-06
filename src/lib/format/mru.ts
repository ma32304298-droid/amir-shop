export function formatMru(value: number, locale: "ar" | "en" = "ar"): string {
  if (!Number.isSafeInteger(value) || value < 0) throw new RangeError("MRU amounts must be non-negative safe integers.");
  return new Intl.NumberFormat(locale === "ar" ? "ar-MR" : "en-MR", {
    style: "currency",
    currency: "MRU",
    maximumFractionDigits: 0,
  }).format(value);
}
