"use client";

import Image from "next/image";
import Link from "next/link";
import { Logo } from "@/components/brand/Logo";
import { LanguageSwitch } from "@/components/shell/controls";
import { useI18n } from "@/lib/store/prefs";

const ITEMS = [
  { src: "/media/venlo-facade.webp", title: "Venlo glasshouse façade", author: "Lucas van Oort", source: "https://unsplash.com/photos/TB5LEMHMsx8", licence: "Unsplash License", url: "https://unsplash.com/license" },
  { src: "/media/glasshouse-interior.webp", title: "Tomato rows in a glasshouse", author: "Erwan Hesry", source: "https://unsplash.com/photos/1q75BReKpms", licence: "Unsplash License", url: "https://unsplash.com/license" },
  { src: "/media/tomato-truss.webp", title: "Tomatoes in a greenhouse", author: "Aleksandrs Karevs", source: "https://unsplash.com/photos/sLXFgGW9xTw", licence: "Unsplash License", url: "https://unsplash.com/license" },
  { src: "/media/anan-japan.webp", title: "Anan-tomato-factory", author: "AreaPhoto", source: "https://commons.wikimedia.org/wiki/File:Anan-tomato-factory.jpg", licence: "CC BY-SA 4.0", url: "https://creativecommons.org/licenses/by-sa/4.0" },
  { src: "/media/hero-poster.webp", title: "Greenhouses near the coast (video)", author: "Mixkit", source: "https://mixkit.co/free-stock-video/greenhouses-near-the-coast-829/", licence: "Mixkit Stock Video Free License", url: "https://mixkit.co/license/" },
];

export default function CreditsPage() {
  const { t } = useI18n();
  return (
    <div className="mx-auto max-w-4xl px-5 py-8">
      <header className="mb-12 flex items-center justify-between gap-4"><Link href="/" aria-label="Axis Greenhouse"><Logo /></Link><LanguageSwitch /></header>
      <main>
        <h1 className="text-3xl font-semibold text-forest">{t("credits.title")}</h1>
        <p className="mt-2 max-w-2xl text-mute">{t("credits.lead")}</p>
        <ul className="mt-8 divide-y divide-line border-y border-line">
          {ITEMS.map((i) => (
            <li key={i.src} className="flex flex-wrap items-center gap-5 py-4">
              <Image src={i.src} alt="" width={160} height={107} className="h-24 w-36 rounded-md object-cover" />
              <div className="min-w-56 flex-1"><a href={i.source} target="_blank" rel="noreferrer" className="font-medium underline underline-offset-2 hover:text-teal">{i.title}</a><p className="text-mute">{i.author}</p></div>
              <p className="text-sm">{t("credits.licence")}: <a href={i.url} target="_blank" rel="noreferrer" className="underline underline-offset-2 hover:text-teal">{i.licence}</a></p>
            </li>
          ))}
        </ul>
        <p className="mt-6 text-mute">{t("credits.fonts")}</p>
        <Link href="/" className="mt-8 inline-block font-medium text-teal hover:underline">{t("credits.back")}</Link>
      </main>
    </div>
  );
}
