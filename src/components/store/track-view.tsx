"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { toast } from "sonner";
import { RouteLink } from "@/components/shared/route-link";
import { Reveal } from "@/components/shared/reveal";
import { OrderBarcode } from "@/components/store/barcode/order-barcode";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  ORDER_ID_PATTERN as ID_PATTERN,
  downloadOrderBarcodePng,
  normalizeOrderId,
} from "@/lib/barcode";
import { formatMru } from "@/lib/format/mru";
import { useLocale } from "@/components/locale-provider";
import { track } from "@/lib/analytics/tracker";
import { useCatalog } from "@/lib/queries";
import { buildWhatsAppUrl } from "@/lib/whatsapp/url";
import { enablePushNotifications, pushFlagOn, readOrCreateChatToken } from "@/lib/push/client";
import {
  BellRing,
  Check,
  CheckCheck,
  Copy,
  Download,
  Expand,
  Link2,
  Loader2,
  MessageCircle,
  Radar,
  Scissors,
  XCircle,
} from "lucide-react";

/**
 * Lacak pesanan (v1.10.0) — meja resi.
 *
 * Satu halaman, satu dokumen: bar perintah terminal di atas, lalu resi
 * pesanan yang "tercetak" lengkap — barcode deterministik dari ID, jahitan
 * perforasi, lampu status, rincian bergaya struk, dan manifest riwayat.
 * Dirancang menyambung dengan bahasa desain blueprint v1.9.0 (hairline,
 * mono micro-label, Fig. specimen, dotted leader) — bukan kartu-kartu.
 */

type OrderStatus = "pending" | "processing" | "success" | "cancel";

type TrackedOrder = {
  id: string;
  summary: string;
  source: "instant" | "cart";
  items: Array<{ gameName: string; productName: string; price: number }>;
  total: number;
  status: OrderStatus;
  statusReason: string | null;
  statusUpdatedAt: string | null;
  createdAt: string;
  history: Array<{ status: OrderStatus; at: string; reason: string | null }>;
};

const STATUS_META: Record<
  OrderStatus,
  { label: string; tag: string; lamp: string; text: string; live: boolean }
> = {
  pending: {
    label: "Menunggu",
    tag: "border-amber-500/40 text-amber-700 dark:text-amber-400",
    lamp: "bg-amber-500 dark:bg-amber-400",
    text: "text-amber-600 dark:text-amber-400",
    live: true,
  },
  processing: {
    label: "Diproses",
    tag: "border-sky-500/40 text-sky-700 dark:text-sky-400",
    lamp: "bg-sky-500 dark:bg-sky-400",
    text: "text-sky-600 dark:text-sky-400",
    live: true,
  },
  success: {
    label: "Selesai",
    tag: "border-emerald-500/40 text-emerald-700 dark:text-emerald-400",
    lamp: "bg-emerald-500 dark:bg-emerald-400",
    text: "text-emerald-600 dark:text-emerald-400",
    live: false,
  },
  cancel: {
    label: "Dibatalkan",
    tag: "border-red-500/40 text-red-700 dark:text-red-400",
    lamp: "bg-red-500 dark:bg-red-400",
    text: "text-red-600 dark:text-red-400",
    live: false,
  },
};

function statusLabel(status: OrderStatus, locale: "ar" | "en"): string {
  const labels = locale === "ar"
    ? { pending: "قيد الانتظار", processing: "قيد المعالجة", success: "مكتمل", cancel: "ملغي" }
    : { pending: "Pending", processing: "Processing", success: "Completed", cancel: "Cancelled" };
  return labels[status];
}

function statusSubline(status: OrderStatus, locale: "ar" | "en"): string {
  const copy = locale === "ar"
    ? { pending: "وصل طلبك إلى قائمة الانتظار وينتظر مراجعة الإدارة.", processing: "تعمل الإدارة على طلبك، ويتم تحديث هذه الصفحة تلقائيًا.", success: "اكتمل الطلب. شكرًا لاستخدام أمير شوب.", cancel: "تم إلغاء الطلب. راجع ملاحظة الإدارة إذا كانت متاحة." }
    : { pending: "Your order is queued and waiting for admin review.", processing: "The admin is processing your order. This page updates automatically.", success: "Your order is complete. Thank you for using Amir Shop.", cancel: "This order was cancelled. Check the admin note if available." };
  return copy[status];
}

function errorTitle(kind: ErrorKind, locale: "ar" | "en"): string {
  const copy = locale === "ar"
    ? { format: "صيغة الرقم غير صحيحة", notfound: "لم يتم العثور على الطلب", network: "مشكلة في الاتصال" }
    : { format: "Invalid reference format", notfound: "Order not found", network: "Connection problem" };
  return copy[kind];
}

/* ── util ──────────────────────────────────────────────────────────── */

// normalizeId & ID_PATTERN kini tinggal di @/lib/barcode (dipakai bersama
// pemindai barcode dan alur pesanan).
function barcodeBars(id: string): number[] {
  const bars: number[] = [];
  for (let i = 0; i < 44; i++) {
    const code = id.charCodeAt(i % id.length);
    bars.push(((code * 7 + i * 13) % 3) + 1);
  }
  return bars;
}

function formatWib(iso: string, locale: "ar" | "en"): string {
  return new Intl.DateTimeFormat(locale === "ar" ? "ar-MR" : "en-MR", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Africa/Nouakchott",
  }).format(new Date(iso));
}

function formatClockWib(iso: string, locale: "ar" | "en"): string {
  return new Intl.DateTimeFormat(locale === "ar" ? "ar-MR" : "en-MR", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Africa/Nouakchott",
  }).format(new Date(iso));
}

function formatDayWib(iso: string, locale: "ar" | "en"): string {
  return new Intl.DateTimeFormat(locale === "ar" ? "ar-MR" : "en-MR", {
    day: "numeric",
    month: "short",
    timeZone: "Africa/Nouakchott",
  }).format(new Date(iso));
}

function timeAgo(iso: string, now: number, locale: "ar" | "en"): string {
  const s = Math.floor((now - new Date(iso).getTime()) / 1000);
  if (locale === "ar") {
    if (s < 45) return "الآن";
    if (s < 3600) return `قبل ${Math.floor(s / 60)} دقيقة`;
    if (s < 86400) return `قبل ${Math.floor(s / 3600)} ساعة`;
    if (s < 604800) return `قبل ${Math.floor(s / 86400)} يوم`;
  } else {
    if (s < 45) return "just now";
    if (s < 3600) return `${Math.floor(s / 60)} min ago`;
    if (s < 86400) return `${Math.floor(s / 3600)} hr ago`;
    if (s < 604800) return `${Math.floor(s / 86400)} days ago`;
  }
  return formatDayWib(iso, locale);
}

async function copyText(text: string, message: string) {
  try {
    await navigator.clipboard.writeText(text);
    toast.success(message);
  } catch {
    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
      toast.success(message);
    } catch {
      toast.error("Gagal menyalin — salin manual ya.");
    }
  }
}

/* ── jahitan perforasi (garis sobek khas tiket) ────────────────────── */

function Seam({ compact = false }: { compact?: boolean }) {
  return (
    <div aria-hidden="true" className="relative">
      <div className="border-t border-dashed border-border" />
      {!compact ? (
        <>
          <span className="absolute left-4 top-0 flex -translate-y-1/2 items-center bg-card px-1.5 text-muted-foreground/50">
            <Scissors className="h-3 w-3" />
          </span>
          <span className="absolute left-0 top-0 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-background [box-shadow:inset_0_0_0_1px_var(--border)]" />
          <span className="absolute right-0 top-0 h-3.5 w-3.5 translate-x-1/2 -translate-y-1/2 rounded-full bg-background [box-shadow:inset_0_0_0_1px_var(--border)]" />
        </>
      ) : (
        <>
          <span className="absolute left-0 top-0 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-background [box-shadow:inset_0_0_0_1px_var(--border)]" />
          <span className="absolute right-0 top-0 h-2.5 w-2.5 translate-x-1/2 -translate-y-1/2 rounded-full bg-background [box-shadow:inset_0_0_0_1px_var(--border)]" />
        </>
      )}
    </div>
  );
}

/* ── label mono kecil (bahasa desain situs) ────────────────────────── */

function MicroLabel({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <p
      className={`font-mono text-[10.5px] font-semibold uppercase tracking-[0.18em] text-muted-foreground ${className ?? ""}`}
    >
      {children}
    </p>
  );
}

/* ── resi pesanan (hasil pelacakan) ────────────────────────────────── */

function WaybillTicket({
  order,
  now,
  reducedMotion,
}: {
  order: TrackedOrder;
  now: number;
  reducedMotion: boolean;
}) {
  const { locale, t } = useLocale();
  const meta = { ...STATUS_META[order.status], label: statusLabel(order.status, locale) };
  const timeline = useMemo(() => [...order.history].reverse(), [order.history]);
  const updatedAt = order.statusUpdatedAt ?? order.createdAt;
  const [zoomOpen, setZoomOpen] = useState(false);
  const [notifBusy, setNotifBusy] = useState(false);
  const [notifOn, setNotifOn] = useState(
    () =>
      pushFlagOn() &&
      typeof Notification !== "undefined" &&
      Notification.permission === "granted"
  );

  /** v1.21.0: aktifkan notifikasi device ini + tautkan pesanan lama ke
   *  percakapan push (first-claim-wins di server). */
  async function enableNotifications() {
    if (notifBusy || notifOn) return;
    setNotifBusy(true);
    try {
      const result = await enablePushNotifications();
      if (result === "granted") {
        const chatToken = readOrCreateChatToken();
        let linked = false;
        if (chatToken) {
          try {
            const res = await fetch("/api/orders/link", {
              method: "POST",
              headers: { "content-type": "application/json" },
              body: JSON.stringify({ id: order.id, chatToken }),
            });
            linked = res.ok;
          } catch {
            // best-effort — langganan tetap aktif untuk pesanan berikutnya
          }
        }
        setNotifOn(true);
        toast.success("Notifikasi pesanan aktif", {
          description: linked
            ? "Perangkat ini akan diberi tahu saat status pesanan berubah."
            : "Langganan aktif — namun pesanan ini sudah tertaut ke perangkat lain.",
        });
      } else if (result === "denied") {
        toast.error("Izin notifikasi ditolak", {
          description: "Aktifkan ulang dari pengaturan notifikasi browser.",
        });
      } else if (result === "unconfigured") {
        toast.error("Notifikasi belum dikonfigurasi di server.");
      } else if (result === "unsupported") {
        toast.error("Browser ini tidak mendukung notifikasi.");
      } else {
        toast.error("Gagal mengaktifkan notifikasi", { description: "Coba lagi sebentar." });
      }
    } finally {
      setNotifBusy(false);
    }
  }

  async function downloadBarcode() {
    try {
      await downloadOrderBarcodePng(order.id);
      toast.success("Barcode tersimpan", {
        description: "Buka gambarnya di Google Lens / pemindai mana pun untuk membuka resi ini.",
      });
    } catch {
      toast.error("Gagal membuat barcode", {
        description: "Coba lagi — atau salin ID Order di bawah ini.",
      });
    }
  }

  return (
    <motion.article
      key={order.id}
      initial={reducedMotion ? false : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: "easeOut" }}
      aria-label={`Resi pesanan ${order.id}`}
      className="relative overflow-hidden rounded-xl border bg-card shadow-card"
    >
      {/* kepala dokumen */}
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b px-5 py-3 sm:px-6">
        <MicroLabel>Resi Pesanan</MicroLabel>
        <span
          className={`inline-flex items-center gap-2 rounded-md border px-2 py-0.5 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] ${meta.tag}`}
        >
          <span aria-hidden="true" className={`h-1.5 w-1.5 rounded-full ${meta.lamp}`} />
          {meta.label}
        </span>
      </div>

      {/* barcode + ID — Code 128 asli yang bisa dipindai (payload: tautan
          resi ini). Ketuk untuk memperbesar & memindai dari layar. */}
      <div className="flex flex-col gap-5 px-5 py-5 sm:flex-row sm:items-end sm:justify-between sm:px-6">
        <div className="min-w-0 flex-1 sm:max-w-md">
          <button
            type="button"
            onClick={() => setZoomOpen(true)}
            aria-label="Perbesar barcode dan pindai resi"
            className="group relative block w-full max-w-md cursor-zoom-in rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            <OrderBarcode orderId={order.id} className="transition-shadow duration-200 group-hover:shadow-[inset_0_0_0_1px_rgba(9,9,11,0.16),0_8px_24px_-12px_rgba(9,9,11,0.35)]" />
            <span className="pointer-events-none absolute inset-0 flex items-center justify-center rounded-lg bg-zinc-950/0 opacity-0 transition-all duration-200 group-hover:bg-zinc-950/5 group-hover:opacity-100">
              <span className="flex items-center gap-1.5 rounded-full bg-zinc-950/80 px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-zinc-50">
                <Expand aria-hidden="true" className="h-3 w-3" />
                Perbesar
              </span>
            </span>
          </button>
          <p className="mt-3 break-all font-mono text-lg font-semibold tracking-[0.14em]">
            {order.id}
          </p>
          <p className="mt-1.5 text-xs text-muted-foreground">
            Dibuat {formatWib(order.createdAt, locale)} ·{" "}
            {order.source === "cart" ? "Dari keranjang" : "Pesan instan"}
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap gap-2">
          <Button
            size="sm"
            className="gap-2"
            onClick={() => void downloadBarcode()}
          >
            <Download aria-hidden="true" className="h-3.5 w-3.5" />
            Unduh
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="gap-2"
            onClick={() => void copyText(order.id, "ID Order tersalin.")}
          >
            <Copy aria-hidden="true" className="h-3.5 w-3.5" />
            Salin ID
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="gap-2"
            onClick={() =>
              void copyText(
                `${window.location.origin}/track?id=${encodeURIComponent(order.id)}`,
                "Tautan resi tersalin — bisa dikirim ke mana saja."
              )
            }
          >
            <Link2 aria-hidden="true" className="h-3.5 w-3.5" />
            Tautan
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="gap-2"
            onClick={() => void enableNotifications()}
            disabled={notifBusy || notifOn}
            aria-label={
              notifOn
                ? "Notifikasi status pesanan aktif"
                : "Aktifkan notifikasi status pesanan"
            }
          >
            <BellRing aria-hidden="true" className="h-3.5 w-3.5" />
            {notifOn ? "Notifikasi aktif" : notifBusy ? "Mengaktifkan…" : "Notifikasikan"}
          </Button>
        </div>
      </div>

      {/* dialog perbesar barcode — ukuran besar untuk dipindai perangkat lain */}
      <Dialog open={zoomOpen} onOpenChange={setZoomOpen}>
        <DialogContent
          aria-describedby="barcode-zoom-description"
          className="gap-0 p-0 sm:max-w-2xl"
        >
          <DialogHeader className="px-5 pt-5 text-left sm:px-6">
            <DialogTitle className="flex items-center gap-2 font-display">
              Barcode Pesanan
            </DialogTitle>
            <DialogDescription id="barcode-zoom-description">
              Pindai dengan Google Lens, kamera, atau pemindai barcode mana pun
              — tautan di dalamnya otomatis membuka resi pesanan ini di Amir Shop.
            </DialogDescription>
          </DialogHeader>
          <div className="p-5 pt-3 sm:px-6">
            <OrderBarcode orderId={order.id} barHeight={110} />
            <div className="mt-4 flex flex-col-reverse gap-2 sm:flex-row">
              <Button
                variant="outline"
                size="sm"
                className="gap-2 sm:flex-1"
                onClick={() => void copyText(order.id, "ID Order tersalin.")}
              >
                <Copy aria-hidden="true" className="h-3.5 w-3.5" />
                Salin kode
              </Button>
              <Button size="sm" className="gap-2 sm:flex-1" onClick={() => void downloadBarcode()}>
                <Download aria-hidden="true" className="h-3.5 w-3.5" />
                Unduh barcode
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <Seam />

      {/* badan dokumen */}
      <div className="grid md:grid-cols-[0.94fr_1.06fr]">
        {/* status — alasan orang datang ke halaman ini */}
        <div className="px-5 py-5 sm:px-6 md:border-r md:border-dashed md:border-border">
          <MicroLabel>Status terkini</MicroLabel>
          <div className="mt-3.5 flex items-center gap-3.5">
            <span className="relative flex h-3 w-3 shrink-0">
              {meta.live ? (
                <span
                  aria-hidden="true"
                  className={`absolute inset-0 rounded-full opacity-60 motion-safe:animate-ping ${meta.lamp}`}
                />
              ) : null}
              <span aria-hidden="true" className={`relative h-3 w-3 rounded-full ${meta.lamp}`} />
            </span>
            <p className={`font-display text-2xl font-bold tracking-tight ${meta.text}`}>
              {meta.label}
            </p>
          </div>
          <p className="mt-2.5 text-sm leading-relaxed text-muted-foreground">
            {statusSubline(order.status, locale)}
          </p>
          <p className="mt-2 font-mono text-[11px] tabular text-muted-foreground">
            {timeAgo(updatedAt, now, locale)} · {formatWib(updatedAt, locale)}
          </p>

          {order.statusReason ? (
            <div className="mt-4 rounded-lg border border-primary/25 bg-primary/[0.06] p-3.5">
              <MicroLabel className="text-primary">Keterangan admin</MicroLabel>
              <p className="mt-1.5 text-sm leading-relaxed">{order.statusReason}</p>
            </div>
          ) : null}

          <p className="mt-5 flex items-center gap-2 font-mono text-[10.5px] uppercase tracking-[0.14em] text-muted-foreground/70">
            <span aria-hidden="true" className="motion-safe:animate-pulse">
              ↻
            </span>
            Diperbarui otomatis tiap 30 detik
          </p>
        </div>

        {/* rincian + riwayat */}
        <div className="px-5 py-5 sm:px-6">
          <MicroLabel>Rincian</MicroLabel>
          <ul className="mt-3.5 space-y-3">
            {order.items.map((it, i) => (
              <li key={i} className="flex items-baseline gap-2 text-sm">
                <span className="min-w-0">
                  <span className="block truncate font-medium">{it.productName}</span>
                  <span className="block text-xs text-muted-foreground">{it.gameName}</span>
                </span>
                <span aria-hidden="true" className="mb-1 flex-1 border-b border-dotted border-border" />
                <span className="shrink-0 font-mono text-xs tabular">{formatMru(it.price, locale)}</span>
              </li>
            ))}
          </ul>
          <p className="mt-3.5 flex items-baseline gap-2 border-t pt-3 text-sm font-semibold">
            {t("track.total")}
            <span aria-hidden="true" className="mb-1 flex-1 border-b border-dotted border-border" />
            <span className="font-mono tabular">{formatMru(order.total, locale)}</span>
          </p>

          <div className="mt-6 md:mt-7">
            <MicroLabel>Riwayat</MicroLabel>
            <ol className="relative mt-3.5 space-y-4 border-l border-dashed border-border pl-[18px]">
              {timeline.map((h, i) => {
                const m = { ...STATUS_META[h.status], label: statusLabel(h.status, locale) };
                const isLatest = i === 0;
                return (
                  <li key={`${h.at}-${i}`} className="relative">
                    <span
                      aria-hidden="true"
                      className={`absolute top-[5px] h-2.5 w-2.5 rounded-full ${
                        isLatest ? `${m.lamp}` : "border-2 border-border bg-background"
                      } -left-[23px]`}
                    />
                    <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <span
                        className={`font-display text-sm font-semibold ${isLatest ? "" : "text-muted-foreground"}`}
                      >
                        {m.label}
                      </span>
                      {isLatest && timeline.length > 1 ? (
                        <span className="rounded border border-primary/40 bg-primary/10 px-1.5 py-px font-mono text-[9.5px] font-semibold uppercase tracking-[0.14em] text-primary">
                          Terkini
                        </span>
                      ) : null}
                    </p>
                    <p className="mt-0.5 font-mono text-[11px] tabular text-muted-foreground">
                      {formatClockWib(h.at, locale)} · {formatDayWib(h.at, locale)}
                    </p>
                    {h.reason ? (
                      <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{h.reason}</p>
                    ) : null}
                  </li>
                );
              })}
            </ol>
          </div>
        </div>
      </div>
    </motion.article>
  );
}

/* ── spesimen keadaan kosong (sebelum melacak) ─────────────────────── */

function SpecimenCaption({ figure, caption }: { figure: string; caption: string }) {
  const { locale } = useLocale();
  return (
    <div aria-hidden="true" className="flex items-center gap-2.5">
      <span className="font-mono text-[9.5px] font-medium uppercase tracking-[0.16em] text-muted-foreground">
        {locale === "ar" ? "شكل" : "Fig."} {figure} · {caption}
      </span>
      <span className="h-px flex-1 bg-border/80" />
    </div>
  );
}

function SpecimenTicket() {
  const { t } = useLocale();
  return (
    <div className="rounded-xl border border-dashed border-border bg-muted/25 p-4">
      <SpecimenCaption figure="01" caption={t("track.receipt")} />
      <div
        aria-hidden="true"
        className="relative mt-3.5 overflow-hidden rounded-lg border bg-card/60"
      >
        <div className="flex items-center justify-between border-b px-3.5 py-2">
          <span className="font-mono text-[9.5px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
            {t("track.receiptShort")}
          </span>
          <span className="flex items-center gap-1.5 font-mono text-[9.5px] font-semibold uppercase tracking-[0.16em] text-amber-600 dark:text-amber-400">
            <span className="h-1.5 w-1.5 rounded-full bg-amber-500 dark:bg-amber-400" />
            {t("track.waiting")}
          </span>
        </div>
        <div className="px-3.5 py-3">
          <div className="flex h-5 items-stretch gap-[2px]">
            {barcodeBars("AMIR-260914-A7KP")
              .slice(0, 26)
              .map((v, i) => (
                <span
                  key={i}
                  className={`bg-foreground/70 ${i === 0 || i === 25 ? "" : "my-[15%]"}`}
                  style={{ width: v * 1.5 }}
                />
              ))}
          </div>
          <p className="mt-2 font-mono text-[12.5px] font-semibold tracking-[0.12em]">
            AMIR-260914-A7KP
          </p>
        </div>
        <Seam compact />
        <div className="px-3.5 py-3">
          <p className="flex items-baseline gap-2 text-xs">
            <span className="font-medium">PUBG Mobile UC</span>
            <span className="mb-0.5 flex-1 border-b border-dotted border-border" />
            <span className="font-mono text-[11px] tabular">— MRU</span>
          </p>
          <p className="mt-2.5 flex items-baseline gap-2 text-xs font-semibold">
            {t("track.total")}
            <span className="mb-0.5 flex-1 border-b border-dotted border-border" />
            <span className="font-mono text-[11px] tabular">— MRU</span>
          </p>
        </div>
        <span className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 -rotate-12 font-display text-4xl font-bold uppercase tracking-[0.32em] text-foreground/[0.05]">
          {t("track.sample")}
        </span>
      </div>
      <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
        {t("track.sampleBody")}
      </p>
    </div>
  );
}

function SpecimenChat() {
  const { t } = useLocale();
  return (
    <div className="flex flex-col rounded-xl border border-dashed border-border bg-muted/25 p-4">
      <SpecimenCaption figure="02" caption={t("track.chatId")} />
      <div aria-hidden="true" className="mt-3.5 flex justify-end">
        <div className="max-w-full rounded-2xl rounded-tr-md border border-wa/25 bg-wa/10 px-3.5 py-2.5">
          <p className="font-mono text-[11.5px] leading-relaxed text-foreground">
            1× PUBG Mobile UC
            <br />
            User ID 12345678 (Server 2142)
          </p>
          <p className="mt-1.5 flex flex-wrap items-center gap-1.5 font-mono text-[11.5px]">
            <span className="text-muted-foreground">ID</span>
            <span className="rounded border border-primary/50 bg-primary/10 px-1.5 py-0.5 font-semibold tracking-[0.08em] text-primary">
              AMIR-260914-A7KP
            </span>
          </p>
          <p className="mt-1 flex items-center justify-end gap-1.5">
            <span className="font-mono text-[10px] text-muted-foreground">14.02</span>
            <CheckCheck aria-hidden="true" className="h-3.5 w-3.5 text-wa" />
          </p>
        </div>
      </div>
      <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
        ID Order dikirim otomatis ke chat WhatsApp saat kamu membuat pesanan —
        salin, lalu tempel di bar pencarian atas.
      </p>
    </div>
  );
}

/* ── halaman ───────────────────────────────────────────────────────── */

type ErrorKind = "format" | "notfound" | "network";

export function TrackView() {
  const reducedMotion = useReducedMotion();
  const { locale, t } = useLocale();
  const { data: catalog } = useCatalog();
  const storeWhatsapp = catalog?.store.whatsappNumber ?? null;

  const [query, setQuery] = useState("");
  const [lastQuery, setLastQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [order, setOrder] = useState<TrackedOrder | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [errorKind, setErrorKind] = useState<ErrorKind | null>(null);
  const [now, setNow] = useState(() => Date.now());

  const inputRef = useRef<HTMLInputElement>(null);
  const orderRef = useRef<TrackedOrder | null>(null);
  useEffect(() => {
    orderRef.current = order;
  }, [order]);

  const search = useCallback(
    async (target?: string) => {
      const id = normalizeOrderId((target ?? query).trim());
      setQuery(id);
      if (!ID_PATTERN.test(id)) {
        setOrder(null);
        setLastQuery(id);
        setError(locale === "ar"
          ? "رقم الطلب غير صحيح. استخدم الصيغة AMIR-YYMMDD-XXXX."
          : "Invalid order reference. Use the format AMIR-YYMMDD-XXXX.");
        setErrorKind("format");
        return;
      }
      setLoading(true);
      setError(null);
      setErrorKind(null);
      setOrder(null);
      setLastQuery(id);
      setNow(Date.now());
      try {
        track("order_track");
        const res = await fetch(`/api/orders/track?id=${encodeURIComponent(id)}`);
        const json = (await res.json()) as {
          ok: boolean;
          data?: TrackedOrder;
          error?: { message: string };
        };
        if (!res.ok || !json.ok || !json.data) {
          throw Object.assign(new Error(json.error?.message ?? (locale === "ar" ? "لم يتم العثور على الطلب." : "Order not found.")), {
            kind: res.status === 400 ? "format" : "notfound",
          } as { kind?: ErrorKind });
        }
        setOrder(json.data);
        window.history.replaceState(null, "", `/track?id=${encodeURIComponent(id)}`);
      } catch (e) {
        const err = e as Error & { kind?: ErrorKind };
        if (err.name === "TypeError") {
          setError(locale === "ar" ? "انقطع الاتصال بالخادم. تحقق من الإنترنت وحاول مجددًا." : "Connection lost. Check your internet and try again.");
          setErrorKind("network");
        } else {
          const kind = err.kind ?? "notfound";
          setError(kind === "format"
            ? (locale === "ar" ? "صيغة رقم الطلب غير صحيحة." : "The order reference format is invalid.")
            : (locale === "ar" ? "لم يتم العثور على هذا الطلب." : "This order could not be found."));
          setErrorKind(kind);
        }
      } finally {
        setLoading(false);
      }
    },
    [query, locale]
  );

  // Deep link ?id=… — resi bisa dibagikan langsung lewat tautan.
  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get("id");
    if (!id) return;
    const normalized = normalizeOrderId(id);
    setQuery(normalized);
    if (ID_PATTERN.test(normalized)) void search(normalized);
    // Hanya untuk kunjungan pertama; jalan ulang malah menimpa ketikan user.
  }, []);

  // Fokus awal di desktop — halaman ini memang satu tujuan: menempel ID.
  useEffect(() => {
    if (window.matchMedia("(pointer: fine)").matches) inputRef.current?.focus();
  }, []);

  // Pembaruan otomatis tiap 30 detik selama resi terbuka (tab harus aktif).
  useEffect(() => {
    const orderId = order?.id;
    if (!orderId) return;
    const timer = window.setInterval(async () => {
      setNow(Date.now());
      if (document.visibilityState !== "visible") return;
      try {
        const res = await fetch(`/api/orders/track?id=${encodeURIComponent(orderId)}`);
        const json = (await res.json()) as { ok: boolean; data?: TrackedOrder };
        if (!res.ok || !json.ok || !json.data) return;
        const next = json.data;
        const prev = orderRef.current;
        if (prev && prev.status !== next.status) {
          toast.success(locale === "ar" ? `حالة الطلب الآن: ${statusLabel(next.status, locale)}.` : `Order status is now ${statusLabel(next.status, locale)}.`);
        }
        setOrder(next);
      } catch {
        // Detak berikutnya mencoba lagi.
      }
    }, 30_000);
    return () => window.clearInterval(timer);
  }, [order?.id, locale]);

  const inputValid = ID_PATTERN.test(query);

  return (
    <main id="main" className="relative mx-auto w-full max-w-4xl px-4 pb-20 pt-10 sm:px-6 sm:pt-14">
      {/* tekstur blueprint halus — hanya di zona kepala */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-72 bg-grid opacity-70 [mask-image:linear-gradient(to_bottom,black,transparent)]"
      />

      <motion.div
        className="relative"
        initial={reducedMotion ? false : { opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.28, ease: "easeOut" }}
      >
        <nav
          aria-label={locale === "ar" ? "مسار التنقل" : "Breadcrumb"}
          className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.18em] text-muted-foreground"
        >
          <RouteLink href="/" className="transition-colors hover:text-foreground">
            {t("track.back")}
          </RouteLink>
          <span aria-hidden="true">
            /
          </span>
          <span className="text-foreground/80">{t("track.breadcrumb")}</span>
        </nav>

        <h1 className="mt-6 font-display text-3xl font-bold tracking-tight sm:text-4xl">
          {t("track.title")}
        </h1>
        <p className="mt-3 max-w-xl text-sm leading-relaxed text-muted-foreground sm:text-[15px]">
          {t("track.description")}
        </p>
      </motion.div>

      {/* bar perintah terminal */}
      <Reveal delay={0.08} className="relative">
        <form
          role="search"
          aria-label={t("track.formLabel")}
          onSubmit={(e) => {
            e.preventDefault();
            void search();
          }}
          className="relative mt-8 overflow-hidden rounded-xl border bg-card shadow-card transition-colors focus-within:border-primary/50"
        >
          <div className="flex items-stretch">
            <span
              aria-hidden="true"
              className="flex select-none items-center pl-4 font-mono text-base font-semibold text-primary"
            >
              ›
            </span>
            <input
              ref={inputRef}
              value={query}
              onChange={(e) => {
                setQuery(normalizeOrderId(e.target.value));
                if (error) {
                  setError(null);
                  setErrorKind(null);
                }
              }}
              placeholder={t("track.placeholder")}
              aria-label={t("track.formLabel")}
              autoComplete="off"
              spellCheck={false}
              className="h-14 min-w-0 flex-1 bg-transparent px-3 font-mono text-sm font-medium tracking-[0.06em] outline-none placeholder:font-normal placeholder:tracking-normal placeholder:text-muted-foreground/70"
            />
            {inputValid && !loading ? (
              <Check
                aria-hidden="true"
                className="my-auto mr-1 h-4 w-4 shrink-0 text-emerald-500"
              />
            ) : null}
            <Button
              type="submit"
              disabled={loading || !query.trim()}
              className="h-auto gap-2 self-stretch rounded-none px-4 font-semibold sm:px-5"
            >
              {loading ? (
                <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />
              ) : (
                <Radar aria-hidden="true" className="h-4 w-4" />
              )}
              {loading ? t("track.loading") : t("track.button")}
              {!loading ? (
                <kbd
                  aria-hidden="true"
                  className="hidden rounded border border-primary-foreground/30 bg-primary-foreground/10 px-1 font-mono text-[10px] sm:inline"
                >
                  ↵
                </kbd>
              ) : null}
            </Button>
          </div>
          {loading ? (
            <span
              aria-hidden="true"
              className="scanline absolute inset-y-0 left-0 w-1/4 bg-gradient-to-r from-transparent via-primary/60 to-transparent"
            />
          ) : null}
        </form>

        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 px-1">
          <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
            {t("track.format")} <span className="text-foreground/70">AMIR-YYMMDD-XXXX</span>
          </p>
          <span aria-hidden="true" className="hidden h-3 w-px bg-border sm:block" />
          <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
            {t("track.example")} <span className="text-foreground/70">AMIR-260914-A7KP</span>
          </p>
          <p className="ml-auto hidden text-[11px] text-muted-foreground lg:block">
            {t("track.auto")}
          </p>
        </div>
      </Reveal>

      {/* hasil / keadaan */}
      <div aria-live="polite" className="relative">
        {error && errorKind ? (
          <div
            role="alert"
            className="mt-8 overflow-hidden rounded-xl border border-red-500/30 bg-red-500/[0.03]"
          >
            <div className="flex items-center gap-2 border-b border-red-500/20 bg-red-500/[0.06] px-5 py-3">
              <XCircle aria-hidden="true" className="h-4 w-4 text-red-500" />
              <p className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-red-600 dark:text-red-400">
                {errorTitle(errorKind, locale)}
              </p>
            </div>
            <div className="px-5 py-4">
              <p className="text-sm leading-relaxed">{error}</p>
              {lastQuery ? (
                <p className="mt-2.5 font-mono text-xs text-muted-foreground">
                  Dicari: <span className="text-foreground">{lastQuery}</span>
                </p>
              ) : null}
              {errorKind === "notfound" ? (
                <ul className="mt-3 space-y-1.5 text-sm text-muted-foreground">
                  <li className="flex gap-2">
                    <span aria-hidden="true" className="text-red-500">→</span>
                    Pastikan ID sama persis dengan yang ada di chat WhatsApp pesananmu.
                  </li>
                  <li className="flex gap-2">
                    <span aria-hidden="true" className="text-red-500">→</span>
                    Pesanan baru tercatat setelah kamu mengirimnya lewat tombol pesan.
                  </li>
                </ul>
              ) : null}
              {storeWhatsapp ? (
                <Button variant="outline" size="sm" className="mt-4 gap-2" asChild>
                  <a
                    href={buildWhatsAppUrl(
                      storeWhatsapp,
                      lastQuery
                        ? `Halo, saya kesulitan melacak pesanan dengan ID ${lastQuery}.`
                        : "Halo, saya mau tanya soal pesanan saya."
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <MessageCircle aria-hidden="true" className="h-4 w-4" />
                    {t("track.askAdmin")}
                  </a>
                </Button>
              ) : null}
            </div>
          </div>
        ) : null}

        {loading ? (
          <div aria-hidden="true" className="mt-8 space-y-3 overflow-hidden rounded-xl border bg-card/60 p-5">
            <div className="flex h-3 w-24 items-stretch gap-[2.5px] opacity-30">
              {barcodeBars("AMIR-SCAN-LOADING").map((v, i) => (
                <span key={i} className="bg-foreground/60" style={{ width: v * 2 }} />
              ))}
            </div>
            <div className="h-5 w-56 animate-pulse rounded bg-muted" />
            <div className="h-3.5 w-72 animate-pulse rounded bg-muted" />
            <div className="mt-4 border-t border-dashed" />
            <div className="h-3.5 w-full max-w-sm animate-pulse rounded bg-muted" />
            <div className="h-3.5 w-64 animate-pulse rounded bg-muted" />
          </div>
        ) : order ? (
          <div className="mt-8">
            <WaybillTicket order={order} now={now} reducedMotion={reducedMotion ?? false} />
          </div>
        ) : !error ? (
          <Reveal delay={0.1} className="mt-10">
            <div className="grid gap-4 md:grid-cols-[1.22fr_0.78fr]">
              <SpecimenTicket />
              <SpecimenChat />
            </div>
          </Reveal>
        ) : null}
      </div>
    </main>
  );
}
