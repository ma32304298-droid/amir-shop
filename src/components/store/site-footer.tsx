"use client";

import { RouteLink } from "@/components/shared/route-link";
import { BrandMark } from "@/components/shared/brand-mark";
import { useCatalog } from "@/lib/queries";
import { buildOptionalWhatsAppUrl } from "@/lib/whatsapp/url";
import { displayPhone } from "@/lib/format/phone";
import { APP_VERSION } from "@/lib/version";
import { useLocale } from "@/components/locale-provider";
import { Code2, Flag, Gamepad2, LifeBuoy, MessageCircle, PackageSearch } from "lucide-react";

/** Developer credit — portfolio link (clickable). */
const DEVELOPER_PORTFOLIO = "https://dearlyfebriano.vercel.app";
const DEVELOPER_NAME = "Dearly Febriano";

/** Storefront footer — sits at the bottom of the viewport on short pages. */
export function SiteFooter() {
  const { data } = useCatalog();
  const { t } = useLocale();
  const storeName = data?.store.name ?? "أمير شوب";
  const whatsappNumber = data?.store.whatsappNumber ?? "";
  const whatsappUrl = buildOptionalWhatsAppUrl(whatsappNumber, "Halo, saya mau tanya soal top up game.");

  return (
    <footer className="mt-auto border-t border-border bg-surface-1/60">
      <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6">
        <div className="flex flex-col gap-8 sm:flex-row sm:items-start sm:justify-between">
          <div className="max-w-sm">
            <div className="flex items-center gap-2.5">
              <BrandMark size={26} />
              <span className="font-display text-sm font-semibold uppercase tracking-tight">
                {storeName}
              </span>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
              متجر أمير شوب للشحن الرقمي في موريتانيا.
            </p>
            {whatsappUrl ? (
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-4 inline-flex items-center gap-2 rounded-full border border-wa/40 bg-wa/10 px-3.5 py-1.5 text-xs font-semibold text-wa transition-colors hover:bg-wa/20"
              >
                <MessageCircle aria-hidden="true" className="h-3.5 w-3.5" />
                <span className="font-mono">{displayPhone(whatsappNumber)}</span>
              </a>
            ) : null}
          </div>

          <nav aria-label="Tautan footer" className="flex gap-10 sm:gap-14">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                {t("footer.store")}
              </p>
              <ul className="mt-3 space-y-2.5 text-sm">
                <li>
                  <RouteLink href="/games" className="inline-flex items-center gap-2 text-foreground/80 transition-colors hover:text-foreground">
                    <Gamepad2 aria-hidden="true" className="h-3.5 w-3.5 text-muted-foreground" />
                    {t("footer.games")}
                  </RouteLink>
                </li>
                <li>
                  <RouteLink href="/track" className="inline-flex items-center gap-2 text-foreground/80 transition-colors hover:text-foreground">
                    <PackageSearch aria-hidden="true" className="h-3.5 w-3.5 text-muted-foreground" />
                    {t("footer.track")}
                  </RouteLink>
                </li>
                <li>
                  <RouteLink href="/reports" className="inline-flex items-center gap-2 text-foreground/80 transition-colors hover:text-foreground">
                    <Flag aria-hidden="true" className="h-3.5 w-3.5 text-muted-foreground" />
                    {t("footer.reports")}
                  </RouteLink>
                </li>
                <li>
                  <RouteLink href="/help" className="inline-flex items-center gap-2 text-foreground/80 transition-colors hover:text-foreground">
                    <LifeBuoy aria-hidden="true" className="h-3.5 w-3.5 text-muted-foreground" />
                    {t("footer.help")}
                  </RouteLink>
                </li>
              </ul>
            </div>
          </nav>
        </div>

        {/* Bottom bar — copyright (auto year) + developer credit + version. */}
        <div className="mt-8 flex flex-col gap-3 border-t border-border/70 pt-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="flex items-center gap-2 text-xs text-muted-foreground">
            <BrandMark size={18} />
            <span>
              © {new Date().getFullYear()} {storeName}. {t("footer.rights")}
            </span>
          </p>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <Code2 aria-hidden="true" className="h-3.5 w-3.5 text-primary" />
              <span>{t("footer.developed")}</span>{" "}
              <a
                href={DEVELOPER_PORTFOLIO}
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-foreground underline decoration-primary/50 underline-offset-4 transition-colors hover:text-primary hover:decoration-primary"
              >
                {DEVELOPER_NAME}
              </a>
            </p>
            <span aria-hidden="true" className="hidden h-3.5 w-px bg-border sm:block" />
            <p className="font-mono text-xs text-muted-foreground/70">v{APP_VERSION}</p>
          </div>
        </div>
      </div>
    </footer>
  );
}
