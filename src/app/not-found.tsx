"use client";

import { LinkButton } from "@/components/ui";
import { LogoMark } from "@/components/brand/Logo";
import { useI18n } from "@/lib/store/prefs";

export default function NotFound() {
  const { t } = useI18n();
  return <main className="grid min-h-dvh place-content-center justify-items-center gap-5 px-6 text-center"><LogoMark size={56} /><h1 className="text-3xl font-semibold text-forest">{t("notFound.title")}</h1><LinkButton href="/app">{t("nav.dashboard")}</LinkButton></main>;
}
