"use client";

import clsx from "clsx";
import { ArrowRight, ArrowLeftRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "@/components/brand/Logo";
import { LinkButton } from "@/components/ui";
import { LanguageSwitch } from "@/components/shell/controls";
import { METRIC_SPEC, reading } from "@/lib/domain/sensors";
import type { Key } from "@/lib/i18n";
import { withUnit } from "@/lib/i18n";
import { useI18n } from "@/lib/store/prefs";
import { Film } from "./Film";
import { Hero } from "./Hero";
import { Screens } from "./Screens";

const wrap = "mx-auto max-w-[1240px] px-5 sm:px-8";
const heading = "text-3xl font-semibold text-forest sm:text-[42px]";
const CALM = { startedAt: null, fixedAt: null };

function Steps() {
  const { t, num, lang } = useI18n();
  const third = "(min-width: 1024px) 290px, (min-width: 640px) 50vw, 100vw";
  const steps: { title: Key; text: Key; picture: ReactNode }[] = [
    { title: "home.s1", text: "home.s1t", picture: (
      <><Image src="/media/strawberry.webp" alt={t("home.altStrawberry")} fill sizes={third} className="object-cover" />
        <ul className="absolute inset-x-3 bottom-3 space-y-1.5">
          {(["temperature", "humidity", "co2"] as const).map((m) => <li key={m} className="flex w-fit gap-2 rounded-md bg-white px-2.5 py-1 text-sm shadow"><span className="text-mute">{t(`metricShort.${m}`)}</span><span className="font-semibold tabular-nums">{withUnit(num(reading("B1", m, 0, CALM), METRIC_SPEC[m].digits), METRIC_SPEC[m].unit)}</span></li>)}
        </ul></>
    ) },
    { title: "home.s2", text: "home.s2t", picture: <Image src={`/screens/map-desktop-${lang}.webp`} alt={t("home.altMap")} fill sizes={third} className="scale-105 bg-white object-contain" /> },
    { title: "home.s3", text: "home.s3t", picture: (
      <><Image src="/media/delft.webp" alt={t("home.altDelft")} fill sizes={third} className="object-cover" />
        <p className="absolute inset-x-3 bottom-3 flex items-center justify-center gap-2 rounded-md bg-white py-2.5 text-[15px] xl:gap-3 xl:text-[17px] font-semibold text-forest shadow"><span lang="ja">日本語</span><ArrowLeftRight size={19} className="text-teal" /><span lang="nl">Nederlands</span></p></>
    ) },
    { title: "home.s4", text: "home.s4t", picture: <Image src={`/screens/report-phone-${lang}.webp`} alt={t("home.altReport")} fill sizes={third} className="bg-white object-cover object-[50%_86%]" /> },
  ];
  return (
    <ol className="grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
      {steps.map((s, i) => (
        <li key={s.title} className="relative">
          <div className="relative aspect-4/3 overflow-hidden rounded-lg border border-line bg-white">{s.picture}</div>
          {i < steps.length - 1 && <span aria-hidden="true" className="absolute top-20 left-[calc(100%+1rem)] hidden size-10 -translate-x-1/2 place-items-center rounded-full border-3 border-paper bg-forest text-white lg:grid"><ArrowRight size={18} /></span>}
          <h3 className="mt-4 flex gap-2.5 text-xl font-semibold"><span className="text-teal tabular-nums">{i + 1}</span>{t(s.title)}</h3>
          <p className="mt-1.5 text-mute">{t(s.text)}</p>
        </li>
      ))}
    </ol>
  );
}

function Photo({ src, alt, className, sizes }: { src: string; alt: string; className?: string; sizes: string }) {
  return (
    <figure className={clsx("relative overflow-hidden rounded-lg", className)}>
      <Image src={src} alt="" fill sizes={sizes} className="object-cover" />
      <figcaption className="absolute inset-x-0 bottom-0 bg-linear-to-t from-forest-deep/85 to-transparent px-4 pt-12 pb-3 text-sm text-white sm:text-[15px]">{alt}</figcaption>
    </figure>
  );
}

function CountryStory({ photos, title, text, flip }: { photos: [string, Key][]; title: Key; text: Key; flip?: boolean }) {
  const { t } = useI18n();
  const [[main, mainAlt], ...rest] = photos;
  return (
    <article>
      <div className={clsx("grid grid-cols-2 gap-3 md:h-[480px] md:grid-rows-2", flip ? "md:grid-cols-[1fr_2.1fr]" : "md:grid-cols-[2.1fr_1fr]")}>
        <Photo src={main} alt={t(mainAlt)} sizes="(min-width: 768px) 800px, 100vw" className={clsx("col-span-2 aspect-3/2 md:col-span-1 md:row-span-2 md:aspect-auto", flip && "md:order-2 md:col-start-2 md:row-start-1")} />
        {rest.map(([src, alt], i) => <Photo key={src} src={src} alt={t(alt)} sizes="(min-width: 768px) 390px, 50vw" className={clsx("aspect-square md:aspect-auto", flip && (i ? "md:col-start-1 md:row-start-2" : "md:col-start-1 md:row-start-1"))} />)}
      </div>
      <div className="mt-6 grid gap-x-10 gap-y-2 md:grid-cols-[1fr_1.6fr]"><h3 className="text-2xl font-semibold">{t(title)}</h3><p className="max-w-prose text-lg text-mute">{t(text)}</p></div>
    </article>
  );
}

export function Landing() {
  const { t } = useI18n();
  return (
    <>
      <header className="sticky top-0 z-30 border-b border-line bg-paper">
        <div className={`${wrap} flex h-17 items-center justify-between gap-4`}>
          <Link href="/" aria-label="Axis Greenhouse"><Logo /></Link>
          <nav className="hidden gap-8 md:flex">
            <a href="#how" className="hover:text-teal">{t("home.navHow")}</a><a href="#screens" className="hover:text-teal">{t("home.navScreens")}</a><a href="#countries" className="hover:text-teal">{t("home.navCountries")}</a>
          </nav>
          <div className="flex items-center gap-3"><LanguageSwitch /><LinkButton href="/app" className="max-md:hidden">{t("home.open")}</LinkButton></div>
        </div>
      </header>

      <main>
        <Hero />

        <section id="how" className="scroll-mt-16 pt-16 pb-20 sm:pt-20 sm:pb-24">
          <div className={wrap}><h2 className={`${heading} mb-10`}>{t("home.stepsTitle")}</h2><Steps /></div>
        </section>

        <section id="screens" className="scroll-mt-16 border-y border-line bg-white py-20 sm:py-24">
          <div className={wrap}>
            <h2 className={heading}>{t("home.screensTitle")}</h2><p className="mt-3 mb-9 max-w-2xl text-lg text-mute">{t("home.screensLead")}</p>
            <Screens />
          </div>
        </section>

        <section id="countries" className="scroll-mt-16 py-20 sm:py-24">
          <div className={wrap}>
            <h2 className={`${heading} mb-10 max-w-3xl`}>{t("home.partnersTitle")}</h2>
            <div className="space-y-16">
              <CountryStory title="home.nlTitle" text="home.nlText" photos={[["/media/westland.webp", "home.altWestland"], ["/media/delft.webp", "home.altDelft"], ["/media/venlo-facade.webp", "home.altNl"]]} />
              <CountryStory flip title="home.jpTitle" text="home.jpText" photos={[["/media/matsushima.webp", "home.altMatsushima"], ["/media/sendai.webp", "home.altSendai"], ["/media/anan-japan.webp", "home.altJp"]]} />
            </div>
          </div>
        </section>

        <section className="bg-forest text-white">
          <div className="grid lg:grid-cols-2">
            <div className="flex flex-col justify-center px-5 py-16 sm:px-8 lg:pl-[max(2rem,calc((100vw-1240px)/2+2rem))]">
              <h2 className="text-3xl font-semibold sm:text-[42px]">{t("home.ctaTitle")}</h2><p className="mt-4 max-w-md text-lg text-white/85">{t("home.ctaText")}</p>
              <Link href="/app" className="mt-7 inline-flex min-h-12 w-fit items-center gap-2 rounded-md bg-white px-6 text-lg font-semibold text-forest hover:bg-[#dff1ec] focus-visible:outline-white">{t("home.open")}<ArrowRight size={20} /></Link>
            </div>
            <Film />
          </div>
        </section>
      </main>

      <footer className={`${wrap} flex flex-wrap items-center justify-between gap-6 py-10`}>
        <Logo /><p className="max-w-lg text-sm text-mute">{t("home.footer")}</p><Link href="/credits" className="text-sm font-medium text-teal hover:underline">{t("settings.credits")}</Link>
      </footer>
    </>
  );
}
