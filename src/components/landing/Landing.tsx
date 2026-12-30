"use client";

import { ArrowRight, Bot, ChartColumn, ClipboardCheck, Pause, Play, Wrench } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRef, useState, type ReactNode } from "react";
import { Logo } from "@/components/brand/Logo";
import { GreenhouseMap } from "@/components/greenhouse/GreenhouseMap";
import { LinkButton, Segmented, SimulatedTag } from "@/components/ui";
import { LanguageSwitch } from "@/components/shell/controls";
import { OBSERVATION_PHRASES, REPLY_PHRASES } from "@/lib/domain/phrases";
import type { Lang, Localized, ZoneId } from "@/lib/domain/types";
import { LANG_NAME } from "@/lib/i18n";
import { useI18n } from "@/lib/store/prefs";

/** Row of Venlo gables, used as the silhouette of the hero film. */
const GABLES = 7;
const roofline = `polygon(0% 100%, ${Array.from({ length: GABLES }, (_, i) => `${((i / GABLES) * 100).toFixed(3)}% var(--eave), ${(((i + 0.5) / GABLES) * 100).toFixed(3)}% 0%`).join(", ")}, 100% var(--eave), 100% 100%)`;

function Film() {
  const { t } = useI18n();
  const video = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(true);
  const toggle = () => {
    const v = video.current;
    if (!v) return;
    if (v.paused) v.play().catch(() => setPlaying(false));
    else v.pause();
  };
  return (
    <div className="relative">
      <div style={{ clipPath: roofline }} className="[--eave:clamp(18px,4.2vw,64px)]">
        <video ref={video} className="h-[46vh] min-h-72 w-full object-cover md:h-[62vh]" autoPlay muted loop playsInline poster="/media/hero-poster.webp" aria-label={t("home.videoAlt")} onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)}>
          <source src="/media/hero-greenhouses.mp4" type="video/mp4" />
        </video>
      </div>
      <button type="button" onClick={toggle} aria-label={t(playing ? "home.pauseVideo" : "home.playVideo")} className="absolute right-4 bottom-4 grid size-11 place-items-center rounded-full bg-white text-forest shadow hover:bg-mist sm:right-8">{playing ? <Pause size={18} /> : <Play size={18} />}</button>
    </div>
  );
}

function Quote({ from, to, text }: { from: Lang; to: Lang; text: Localized }) {
  return (
    <div className="mt-3 grid overflow-hidden rounded-lg border border-line bg-white sm:grid-cols-2">
      <div className="p-4"><p className="mb-1 text-sm text-mute">{LANG_NAME[from]}</p><p lang={from}>{text[from]}</p></div>
      <div className="border-t border-line bg-teal-soft p-4 sm:border-t-0 sm:border-l"><p className="mb-1 text-sm text-[#075f57]">{LANG_NAME[to]}</p><p lang={to}>{text[to]}</p></div>
    </div>
  );
}

export function Landing() {
  const { t, lang } = useI18n();
  const [fault, setFault] = useState<"normal" | "fault">("normal");
  const [zone, setZone] = useState<ZoneId>("B3");
  const wrap = "mx-auto max-w-[1240px] px-5 sm:px-8";
  // Readers of Japanese see the Dutch side of each quote, and the other way round for everyone else.
  const observationTo: Lang = lang === "en" ? "en" : "nl", replyTo: Lang = lang === "en" ? "en" : "ja";
  const steps: { title: string; body: ReactNode }[] = [
    { title: t("home.s1"), body: <p className="mt-1 text-mute">{t("home.s1t")}</p> },
    { title: t("home.s2"), body: <Quote from="ja" to={observationTo} text={OBSERVATION_PHRASES[0]} /> },
    { title: t("home.s3"), body: <Quote from="nl" to={replyTo} text={REPLY_PHRASES[2]} /> },
    { title: t("home.s4"), body: <p className="mt-1 text-mute">{t("home.s4t")}</p> },
  ];
  const features = [
    { icon: ChartColumn, title: t("home.f1"), text: t("home.f1t"), href: "/app/sensors" },
    { icon: ClipboardCheck, title: t("home.f2"), text: t("home.f2t"), href: "/app/schedule" },
    { icon: Bot, title: t("home.f3"), text: t("home.f3t"), href: "/app/assistant" },
    { icon: Wrench, title: t("home.f4"), text: t("home.f4t"), href: "/app/equipment" },
  ];

  return (
    <>
      <header className="sticky top-0 z-30 border-b border-line bg-paper">
        <div className={`${wrap} flex h-17 items-center justify-between gap-4`}>
          <Link href="/" aria-label="Axis Greenhouse"><Logo /></Link>
          <nav className="hidden gap-8 md:flex">
            <a href="#story" className="hover:text-teal">{t("home.navStory")}</a><a href="#platform" className="hover:text-teal">{t("home.navPlatform")}</a><a href="#partners" className="hover:text-teal">{t("home.navPartners")}</a>
          </nav>
          <div className="flex items-center gap-3"><LanguageSwitch /><LinkButton href="/app" className="max-md:hidden">{t("home.open")}</LinkButton></div>
        </div>
      </header>

      <main>
        <section className="overflow-hidden pt-12 sm:pt-16">
          <div className={`${wrap} mb-10 grid items-end gap-x-12 gap-y-6 lg:mb-12 lg:grid-cols-[1.45fr_1fr]`}>
            <h1 className="text-[clamp(2.1rem,5vw,4.1rem)] leading-[1.06] font-semibold tracking-[-0.03em] text-forest [:lang(ja)_&]:text-[clamp(1.8rem,4vw,3.3rem)] [:lang(ja)_&]:leading-[1.3]">{t("home.title").split("|").map((line) => <span key={line} className="block">{line}</span>)}</h1>
            <div>
              <p className="text-lg text-mute">{t("home.lead")}</p>
              <div className="mt-5 flex flex-wrap gap-3"><LinkButton href="/app" icon={ArrowRight}>{t("home.open")}</LinkButton><a href="#story" className="inline-flex min-h-11 items-center px-2 font-medium text-teal underline-offset-4 hover:underline">{t("home.how")}</a></div>
            </div>
          </div>
          <Film />
        </section>

        <section id="story" className="scroll-mt-20 py-20 sm:py-28">
          <div className={`${wrap} grid gap-x-16 gap-y-10 lg:grid-cols-[1fr_1.5fr]`}>
            <div className="lg:sticky lg:top-28 lg:self-start">
              <h2 className="text-3xl font-semibold text-forest sm:text-[42px]">{t("home.storyTitle")}</h2>
              <p className="mt-4 text-lg text-mute">{t("home.storyLead")}</p>
              <Image src="/media/tomato-truss.webp" alt="" width={1400} height={933} sizes="(min-width: 1024px) 460px, 100vw" className="mt-8 rounded-lg" />
            </div>
            <ol>
              {steps.map((s, i) => (
                <li key={i} className="grid grid-cols-[2.75rem_1fr] gap-x-5">
                  <div className="flex flex-col items-center"><span className="grid size-11 place-items-center rounded-full bg-forest text-lg font-semibold text-white">{i + 1}</span>{i < steps.length - 1 && <span className="w-px flex-1 bg-[#b9c5bd]" />}</div>
                  <div className="pt-2 pb-10"><h3 className="text-xl font-semibold">{s.title}</h3>{s.body}</div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section id="platform" className="scroll-mt-16 border-y border-line bg-white py-20 sm:py-28">
          <div className={wrap}>
            <div className="mb-8 grid items-end gap-6 lg:grid-cols-[1.4fr_1fr]">
              <div><h2 className="text-3xl font-semibold text-forest sm:text-[42px]">{t("home.mapTitle")}</h2><p className="mt-4 max-w-2xl text-lg text-mute">{t("home.mapText")}</p></div>
              <div className="flex flex-wrap items-center gap-3 lg:justify-end"><SimulatedTag kind="sensor" /><Segmented label={t("home.mapTitle")} value={fault} onChange={(v) => { setFault(v); setZone("B3"); }} options={[{ value: "normal", label: t("home.mapNormal") }, { value: "fault", label: t("home.mapFault") }]} /></div>
            </div>
            <div className="mx-auto max-w-[1000px]"><GreenhouseMap metric="humidity" clock={40} scenario={fault === "fault" ? { startedAt: 0, fixedAt: null } : { startedAt: null, fixedAt: null }} selected={zone} onSelect={setZone} /></div>
            <h2 className="mt-20 mb-8 text-2xl font-semibold text-forest sm:text-3xl">{t("home.platformTitle")}</h2>
            <div className="grid gap-x-10 gap-y-8 border-t border-line pt-8 sm:grid-cols-2 lg:grid-cols-4">
              {features.map((f) => <Link key={f.href} href={f.href} className="group"><f.icon size={30} strokeWidth={1.5} className="text-teal" /><h3 className="mt-4 text-lg font-semibold group-hover:underline">{f.title}</h3><p className="mt-1.5 text-mute">{f.text}</p></Link>)}
            </div>
          </div>
        </section>

        <section id="partners" className="scroll-mt-16 py-20 sm:py-28">
          <div className={wrap}>
            <h2 className="mb-10 max-w-3xl text-3xl font-semibold text-forest sm:text-[42px]">{t("home.partnersTitle")}</h2>
            <div className="grid gap-x-8 gap-y-12 md:grid-cols-2">
              {([["/media/venlo-facade.webp", "home.altNl", "home.nlTitle", "home.nlText"], ["/media/anan-japan.webp", "home.altJp", "home.jpTitle", "home.jpText"]] as const).map(([src, alt, title, text]) => (
                <article key={src}>
                  <figure><Image src={src} alt={t(alt)} width={1600} height={1067} sizes="(min-width: 768px) 600px, 100vw" className="aspect-3/2 w-full rounded-lg object-cover" /><figcaption className="mt-2 text-sm text-mute">{t(alt)}</figcaption></figure>
                  <h3 className="mt-5 text-2xl font-semibold">{t(title)}</h3><p className="mt-2 max-w-prose text-lg text-mute">{t(text)}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="bg-forest text-white">
          <div className="grid lg:grid-cols-2">
            <div className="flex flex-col justify-center px-5 py-16 sm:px-8 lg:pl-[max(2rem,calc((100vw-1240px)/2+2rem))]">
              <h2 className="text-3xl font-semibold sm:text-[42px]">{t("home.ctaTitle")}</h2><p className="mt-4 max-w-md text-lg text-white/85">{t("home.ctaText")}</p>
              <Link href="/app" className="mt-7 inline-flex min-h-12 w-fit items-center gap-2 rounded-md bg-white px-6 text-lg font-semibold text-forest hover:bg-[#dff1ec] focus-visible:outline-white">{t("home.open")}<ArrowRight size={20} /></Link>
            </div>
            <div className="relative min-h-72 lg:min-h-105"><Image src="/media/glasshouse-interior.webp" alt="" fill sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover" /></div>
          </div>
        </section>
      </main>

      <footer className={`${wrap} flex flex-wrap items-center justify-between gap-6 py-10`}>
        <Logo /><p className="max-w-lg text-sm text-mute">{t("home.footer")}</p><Link href="/credits" className="text-sm font-medium text-teal hover:underline">{t("settings.credits")}</Link>
      </footer>
    </>
  );
}
