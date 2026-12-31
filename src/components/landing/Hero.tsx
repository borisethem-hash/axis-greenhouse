"use client";

import clsx from "clsx";
import { ArrowRight, CheckCircle2, Languages, TriangleAlert } from "lucide-react";
import Image from "next/image";
import { LinkButton } from "@/components/ui";
import { OBSERVATION_PHRASES, REPLY_PHRASES } from "@/lib/domain/phrases";
import { personById } from "@/lib/domain/seed";
import { METRIC_SPEC, reading, series } from "@/lib/domain/sensors";
import type { Lang, Localized } from "@/lib/domain/types";
import { useI18n } from "@/lib/store/prefs";

/** Row of Venlo gables, used as the silhouette of the photos. An even number puts the border between the countries in a gutter. */
const GABLES = 8;
const roofline = `polygon(0% 100%, ${Array.from({ length: GABLES }, (_, i) => `${((i / GABLES) * 100).toFixed(3)}% var(--eave), ${(((i + 0.5) / GABLES) * 100).toFixed(3)}% 0%`).join(", ")}, 100% var(--eave), 100% 100%)`;

const FAULT = { startedAt: 0, fixedAt: null };
const NOW = 30;

function Country({ src, alt, name, part, right }: { src: string; alt: string; name: string; part: string; right?: boolean }) {
  return (
    <div className="relative h-(--photo) overflow-hidden">
      <Image src={src} alt={alt} fill preload sizes="50vw" className={clsx("object-cover", right ? "object-[45%_50%]" : "object-[12%_50%]")} />
      <div className="absolute inset-x-0 bottom-0 h-2/3 bg-linear-to-t from-forest-deep/85 to-transparent" />
      <div className={clsx("absolute inset-x-0 bottom-0 px-4 pb-14 text-white sm:px-8 xl:pb-7", right && "text-right")}>
        <p className="text-xl font-semibold sm:text-3xl lg:text-[34px]">{name}</p>
        <p className={clsx("mt-1 max-w-56 text-sm leading-snug sm:text-lg", right && "ml-auto")}>{part}</p>
      </div>
    </div>
  );
}

function Message({ by, city, text, from, to, right, delay }: { by: string; city: string; text: Localized; from: Lang; to: Lang; right?: boolean; delay: string }) {
  const { t, lang } = useI18n();
  const p = personById(by)!;
  return (
    <li className={clsx("flex animate-rise gap-3", right && "flex-row-reverse")} style={{ animationDelay: delay }}>
      <span aria-hidden="true" className="mt-1 grid size-10 shrink-0 place-items-center rounded-full bg-forest text-sm font-semibold text-white">{p.name.split(" ").map((w) => w[0].toUpperCase()).filter((_, i, a) => i === 0 || i === a.length - 1).join("")}</span>
      <div className="min-w-0 max-w-[27rem]">
        <p className={clsx("mb-1 text-sm text-mute", right && "text-right")}><span className="font-medium text-ink">{lang === "ja" ? p.nameJa : p.name}</span>, {city}</p>
        <div className="overflow-hidden rounded-lg border border-line">
          <p lang={from} className="bg-white px-4 py-2.5">{text[from]}</p>
          <p lang={to} className="flex gap-2 bg-teal-soft px-4 py-2.5"><Languages size={17} className="mt-[3px] shrink-0 text-teal" aria-label={t("home.translated")} /><span>{text[to]}</span></p>
        </div>
      </div>
    </li>
  );
}

function Alarm() {
  const { t, num } = useI18n();
  const points = series("B3", "humidity", -90, NOW, FAULT);
  const limit = METRIC_SPEC.humidity.max;
  const x = (m: number) => ((m + 90) / (NOW + 90)) * 160, y = (v: number) => 46 - ((v - 70) / 26) * 42;
  return (
    <div className="flex items-center gap-4 bg-critical px-5 py-4 text-white">
      <TriangleAlert size={28} className="shrink-0" />
      <p className="flex-1 text-lg leading-snug font-semibold">{t("home.alarm")}</p>
      <svg viewBox="0 0 160 50" className="hidden h-12 w-36 shrink-0 sm:block" aria-hidden="true">
        <line x1="0" x2="160" y1={y(limit)} y2={y(limit)} stroke="white" strokeOpacity="0.65" strokeDasharray="4 3" />
        <polyline points={points.map((p) => `${x(p.t).toFixed(1)},${y(p.v).toFixed(1)}`).join(" ")} fill="none" stroke="white" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
      </svg>
      <p className="text-3xl font-semibold tabular-nums">{num(reading("B3", "humidity", NOW, FAULT), 1)}%</p>
    </div>
  );
}

export function Hero() {
  const { t, lang } = useI18n();
  // Readers of Japanese see the Dutch side of the first message; everyone else reads their own language.
  const toFromJapanese: Lang = lang === "en" ? "en" : "nl", toFromDutch: Lang = lang === "en" ? "en" : "ja";
  return (
    <section className="pt-9 [--photo:clamp(250px,56vw,460px)] sm:pt-11 xl:[--photo:clamp(420px,calc(100vh-375px),640px)]">
      <div className="mx-auto mb-7 max-w-[1240px] px-5 sm:px-8">
        <h1 className="text-[clamp(2rem,5vw,4rem)] leading-[1.08] font-semibold tracking-[-0.03em] text-forest [:lang(ja)_&]:text-[clamp(1.75rem,4.2vw,3.4rem)] [:lang(ja)_&]:leading-[1.3]">{t("home.title").split("|").map((line) => <span key={line} className="block">{line}</span>)}</h1>
        <div className="mt-5 flex flex-wrap items-center justify-between gap-x-12 gap-y-5">
          <p className="max-w-[42rem] text-lg text-mute">{t("home.lead")}</p>
          <div className="flex flex-wrap gap-3"><LinkButton href="/app" icon={ArrowRight}>{t("home.open")}</LinkButton><a href="#how" className="inline-flex min-h-11 items-center px-2 font-medium text-teal underline-offset-4 hover:underline">{t("home.how")}</a></div>
        </div>
      </div>
      <div style={{ clipPath: roofline }} className="grid grid-cols-2 gap-px bg-paper [--eave:clamp(14px,3.6vw,56px)]">
        <Country src="/media/kinderdijk.webp" alt={t("home.altMill")} name={t("home.nl")} part={t("home.nlPart")} />
        <Country src="/media/fuji-tea.webp" alt={t("home.altFuji")} name={t("home.jp")} part={t("home.jpPart")} right />
      </div>
      <div className="relative mx-auto -mt-9 max-w-[660px] px-4 xl:mt-[calc(var(--photo)*-0.55)]">
        <figure aria-label={t("home.example")} className="overflow-hidden rounded-lg bg-white shadow-[0_18px_50px_rgb(12_46_39/0.28)]">
          <Alarm />
          <ol className="space-y-4 px-4 py-5 sm:px-6">
            <Message by="kenta" city="Sendai" text={OBSERVATION_PHRASES[0]} from="ja" to={toFromJapanese} right delay="0.35s" />
            <Message by="daan" city="Delft" text={REPLY_PHRASES[2]} from="nl" to={toFromDutch} delay="1.1s" />
          </ol>
          <div className="flex animate-rise items-center gap-3 border-t border-line px-5 py-3.5 font-medium text-[#075f57] sm:px-6" style={{ animationDelay: "1.85s" }}><CheckCircle2 size={21} className="shrink-0" />{t("home.solved")}</div>
        </figure>
        <p className="mt-3 text-center text-sm text-mute">{t("home.example")}</p>
      </div>
    </section>
  );
}
