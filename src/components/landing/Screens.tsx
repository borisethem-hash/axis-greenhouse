"use client";

import clsx from "clsx";
import { ArrowRight, FileText, LayoutDashboard, LifeBuoy, Smartphone, Zap } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { useI18n } from "@/lib/store/prefs";

const SCREENS = [
  { id: "dashboard", icon: LayoutDashboard, href: "/app" },
  { id: "inspection", icon: Smartphone, href: "/app/inspections/new" },
  { id: "ticket", icon: LifeBuoy, href: "/app/support" },
  { id: "energy", icon: Zap, href: "/app/energy" },
  { id: "report", icon: FileText, href: "/app/reports" },
] as const;

/** Real screens of the application, in the reader's language. Made with `npm run screens`. */
export function Screens() {
  const { t, lang } = useI18n();
  const [active, setActive] = useState<(typeof SCREENS)[number]["id"]>("dashboard");
  const screen = SCREENS.find((s) => s.id === active)!;
  const alt = `${t(`home.screen.${active}`)}. ${t(`home.screen.${active}Text`)}`;
  const phone = (className: string) => (
    <div className={clsx("overflow-hidden rounded-[28px] border-[7px] border-forest-deep bg-white shadow-xl", className)}>
      <Image key={`${active}-${lang}`} src={`/screens/${active}-phone-${lang}.webp`} alt={alt} width={780} height={1560} sizes="300px" className="h-auto w-full" />
    </div>
  );
  return (
    <div className="grid gap-x-10 gap-y-6 lg:grid-cols-[19rem_1fr]">
      <div role="group" aria-label={t("home.screensTitle")} className="-mx-5 flex gap-2 overflow-x-auto px-5 sm:mx-0 sm:px-0 lg:flex-col lg:gap-1">
        {SCREENS.map((s) => (
          <button key={s.id} type="button" aria-pressed={s.id === active} data-screen={s.id} onClick={() => setActive(s.id)}
            className={clsx("flex min-h-11 shrink-0 items-center gap-2.5 rounded-lg px-4 py-2 text-left transition-colors lg:items-start lg:gap-4 lg:py-3.5", s.id === active ? "bg-forest text-white" : "bg-white text-ink hover:bg-mist max-lg:border max-lg:border-line")}>
            <s.icon size={22} strokeWidth={1.7} className="shrink-0 lg:mt-0.5" />
            <span><span className="block font-semibold whitespace-nowrap lg:text-[17px]">{t(`home.screen.${s.id}`)}</span><span className={clsx("hidden text-[15px] leading-snug lg:block", s.id === active ? "text-white/85" : "text-mute")}>{t(`home.screen.${s.id}Text`)}</span></span>
          </button>
        ))}
      </div>
      <div className="min-w-0">
        <p className="mb-5 text-lg text-mute lg:hidden">{t(`home.screen.${active}Text`)}</p>
        <div className="grid place-items-center rounded-lg bg-teal-soft py-8 md:hidden">{phone("w-[min(270px,74vw)]")}</div>
        {active === "inspection" ? (
          <div className="relative hidden aspect-8/5 overflow-hidden rounded-lg md:block">
            <Image src="/media/glasshouse-interior.webp" alt="" fill sizes="(min-width: 1024px) 850px, 100vw" className="object-cover" />
            <div className="absolute inset-0 grid place-items-center overflow-hidden">{phone("w-[34%] max-w-64")}</div>
          </div>
        ) : (
          <Image key={`${active}-${lang}`} src={`/screens/${active}-desktop-${lang}.webp`} alt={alt} width={1600} height={1000} sizes="(min-width: 1024px) 850px, 100vw" className="hidden h-auto w-full rounded-lg border border-line bg-white shadow-[0_10px_36px_rgb(12_46_39/0.14)] md:block" />
        )}
        <Link href={screen.href} className="mt-5 inline-flex min-h-11 items-center gap-2 font-medium text-teal underline-offset-4 hover:underline">{t("home.openScreen")}<ArrowRight size={17} /></Link>
      </div>
    </div>
  );
}
