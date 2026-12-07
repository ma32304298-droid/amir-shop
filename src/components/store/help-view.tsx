"use client";

import { motion, useReducedMotion } from "framer-motion";
import { RouteLink } from "@/components/shared/route-link";
import { Button } from "@/components/ui/button";
import { useCatalog } from "@/lib/queries";
import { Reveal } from "@/components/shared/reveal";
import { FaqLedger } from "./faq-ledger";
import { buildOptionalWhatsAppUrl } from "@/lib/whatsapp/url";
import { ArrowLeft, LifeBuoy, MessageCircle } from "lucide-react";
import { useLocale } from "@/components/locale-provider";

/** Help / FAQ — real answers only, derived from actual store configuration. */
export function HelpView() {
  const { data } = useCatalog();
  const { t } = useLocale();
  const reducedMotion = useReducedMotion();
  const store = data?.store;
  const supportUrl = buildOptionalWhatsAppUrl(store?.whatsappNumber, "Halo, saya mau tanya soal top up game.");
  const faqs: Array<{ q: string; a: string }> = [
    { q: t("home.faq1q"), a: t("home.faq1a") },
    { q: t("home.faq2q"), a: t("home.faq2a") },
    { q: t("home.faq3q"), a: t("home.faq3a") },
    { q: t("home.faq4q"), a: t("home.faq4a") },
    { q: t("home.faq5q"), a: t("home.faq5a") },
    { q: t("home.faq6q"), a: t("home.faq6a") },
  ];

  return (
    <main id="main" className="mx-auto w-full max-w-3xl px-4 pb-20 pt-10 sm:px-6 sm:pt-14">
      <motion.div
        initial={reducedMotion ? false : { opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.28, ease: "easeOut" }}
      >
        <RouteLink
          href="/"
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft aria-hidden="true" className="h-3.5 w-3.5" />
          {t("help.back")}
        </RouteLink>

        <div className="mt-5 flex items-start gap-4">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-primary/25 bg-primary/10 text-primary">
            <LifeBuoy aria-hidden="true" className="h-6 w-6" />
          </span>
          <div>
            <h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">{t("help.title")}</h1>
            <p className="mt-1.5 text-sm text-muted-foreground">
              {t("help.description")}
            </p>
          </div>
        </div>
      </motion.div>

      <Reveal delay={0.08} className="mt-8">
        <FaqLedger items={faqs} className="w-full" defaultKey="faq-0" />
      </Reveal>

      <Reveal delay={0.14} className="mt-10">
        <section
          aria-labelledby="help-contact"
          className="bg-atmosphere rounded-2xl border bg-card p-6 shadow-card"
        >
          <h2 id="help-contact" className="font-display text-lg font-semibold">
            {t("help.contactTitle")}
          </h2>
          <p className="mt-1.5 text-sm text-muted-foreground">
            {t("help.contactBody")}
          </p>
          <div className="mt-4 flex flex-wrap gap-2.5">
            {supportUrl ? (
              <Button className="gap-2 bg-wa font-semibold text-wa-foreground hover:bg-wa/90" asChild>
                <a
                  href={supportUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <MessageCircle aria-hidden="true" className="h-4 w-4" />
                  {t("help.whatsapp")}
                </a>
              </Button>
            ) : null}
            <Button variant="outline" asChild>
              <RouteLink href="/games">{t("help.catalog")}</RouteLink>
            </Button>
          </div>
        </section>
      </Reveal>
    </main>
  );
}
