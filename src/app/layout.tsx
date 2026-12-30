import type { Metadata, Viewport } from "next";
import { cookies, headers } from "next/headers";
import "@fontsource/ibm-plex-sans/400.css";
import "@fontsource/ibm-plex-sans/500.css";
import "@fontsource/ibm-plex-sans/600.css";
import "@fontsource/ibm-plex-sans-jp/400.css";
import "@fontsource/ibm-plex-sans-jp/500.css";
import "@fontsource/ibm-plex-sans-jp/600.css";
import "./globals.css";
import { LanguageProvider } from "@/lib/store/prefs";
import { LANGS, type Lang } from "@/lib/domain/types";

export const metadata: Metadata = {
  title: { default: "Axis Greenhouse", template: "%s | Axis Greenhouse" },
  description: "Greenhouse management and technical support in Japanese, English and Dutch. Demonstration with simulated data.",
};
export const viewport: Viewport = { themeColor: "#123E35" };

async function initialLang(): Promise<Lang> {
  const saved = (await cookies()).get("axis-lang")?.value as Lang | undefined;
  if (saved && LANGS.includes(saved)) return saved;
  const accepted = (await headers()).get("accept-language") ?? "";
  for (const part of accepted.split(",")) {
    const code = part.trim().slice(0, 2).toLowerCase() as Lang;
    if (LANGS.includes(code)) return code;
  }
  return "en";
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const lang = await initialLang();
  return (
    <html lang={lang} suppressHydrationWarning>
      <body><LanguageProvider initial={lang}>{children}</LanguageProvider></body>
    </html>
  );
}
