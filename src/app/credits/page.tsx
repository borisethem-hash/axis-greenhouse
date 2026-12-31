"use client";

import Image from "next/image";
import Link from "next/link";
import { Logo } from "@/components/brand/Logo";
import { LanguageSwitch } from "@/components/shell/controls";
import { useI18n } from "@/lib/store/prefs";

const ITEMS = [
  { src: "/media/kinderdijk.webp", title: "The windmills of Kinderdijk", author: "Tarod", source: "https://commons.wikimedia.org/wiki/File:The_windmills_of_Kinderdijk.JPG", licence: "CC BY-SA 3.0 NL", url: "https://creativecommons.org/licenses/by-sa/3.0/nl/deed.en" },
  { src: "/media/fuji-tea.webp", title: "Obuchi Sasaba", author: "SHori", source: "https://commons.wikimedia.org/wiki/File:Obuchi_Sasaba_cropped_Obuchi_Sasaba.jpg", licence: "CC BY 4.0", url: "https://creativecommons.org/licenses/by/4.0" },
  { src: "/media/westland.webp", title: "Green houses 's-Gravenzande 2019", author: "Steven Lek", source: "https://commons.wikimedia.org/wiki/File:Green_houses_%27s-Gravenzande_2019.jpg", licence: "CC BY-SA 4.0", url: "https://creativecommons.org/licenses/by-sa/4.0" },
  { src: "/media/delft.webp", title: "Canal Oude Delft", author: "Ludvig14", source: "https://commons.wikimedia.org/wiki/File:Delft_Oude_Delft_016_6224.jpg", licence: "CC BY-SA 4.0", url: "https://creativecommons.org/licenses/by-sa/4.0" },
  { src: "/media/matsushima.webp", title: "Cherry blossoms and Matsushima Bay", author: "Makoto_Lab (FIND/47)", source: "https://commons.wikimedia.org/wiki/File:Miyagi-Landscape_of_cherry_blossoms_and_Matsushima_Bay-xl.jpg", licence: "CC BY 4.0", url: "https://creativecommons.org/licenses/by/4.0" },
  { src: "/media/sendai.webp", title: "Hirose River at Sendai", author: "663highland", source: "https://commons.wikimedia.org/wiki/File:Hirose_river01s3872.jpg", licence: "CC BY 2.5", url: "https://creativecommons.org/licenses/by/2.5" },
  { src: "/media/strawberry.webp", title: "Strawberry greenhouse", author: "Joi Ito", source: "https://commons.wikimedia.org/wiki/File:Strawberry_greenhouse.jpg", licence: "CC BY 2.0", url: "https://creativecommons.org/licenses/by/2.0" },
  { src: "/media/venlo-facade.webp", title: "Venlo glasshouse façade", author: "Lucas van Oort", source: "https://unsplash.com/photos/TB5LEMHMsx8", licence: "Unsplash License", url: "https://unsplash.com/license" },
  { src: "/media/glasshouse-interior.webp", title: "Tomato rows in a glasshouse", author: "Erwan Hesry", source: "https://unsplash.com/photos/1q75BReKpms", licence: "Unsplash License", url: "https://unsplash.com/license" },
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
