import type { Lang, Localized } from "@/lib/domain/types";
import { dictionary, type Key } from "./dictionary";

export type { Key };
const INDEX: Record<Lang, 0 | 1 | 2> = { en: 0, nl: 1, ja: 2 };
export const LOCALE: Record<Lang, string> = { en: "en-GB", nl: "nl-NL", ja: "ja-JP" };
export const LANG_NAME: Record<Lang, string> = { en: "English", nl: "Nederlands", ja: "日本語" };

export interface I18n {
  lang: Lang;
  t: (key: Key, vars?: Record<string, string | number>) => string;
  pick: (text: Localized) => string;
  num: (v: number, digits?: number) => string;
}

export function makeI18n(lang: Lang): I18n {
  return {
    lang,
    t: (key, vars) => {
      const text = dictionary[key][INDEX[lang]];
      return vars ? text.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m)) : text;
    },
    pick: (text) => text[lang],
    num: (v, digits = 0) => v.toLocaleString(LOCALE[lang], { minimumFractionDigits: digits, maximumFractionDigits: digits }),
  };
}

/** "93.5%" but "18.6 °C": a percent sign follows the number directly. */
export const withUnit = (value: string | number, unit: string) => (unit === "%" ? `${value}%` : `${value} ${unit}`);

/** Timeline values are stored once with a decimal point and shown with the reader's separator. */
export const localiseValue = (value: string | number, lang: Lang) =>
  (lang === "nl" ? String(value).replace(/(\d)\.(\d)/g, "$1,$2") : String(value));

export function makeFormat(lang: Lang, anchor: number, timeZone = "Asia/Tokyo") {
  const f = (o: Intl.DateTimeFormatOptions) => {
    const df = new Intl.DateTimeFormat(LOCALE[lang], { timeZone, ...o });
    return (m: number) => df.format(new Date(anchor + m * 60_000));
  };
  return {
    time: f({ hour: "2-digit", minute: "2-digit", hourCycle: "h23" }),
    day: f({ day: "numeric", month: "short" }),
    weekday: f({ weekday: "short", day: "numeric" }),
    date: f({ day: "numeric", month: "short", year: "numeric" }),
    dateTime: f({ day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }),
  };
}
export type Format = ReturnType<typeof makeFormat>;
