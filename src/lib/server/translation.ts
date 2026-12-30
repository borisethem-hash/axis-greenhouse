import { GLOSSARY, TRANSLATION_MEMORY } from "@/lib/domain/phrases";
import type { Lang, Localized, TranslationResult, TranslationSegment } from "@/lib/domain/types";

/**
 * Simulated translation engine: a sentence-level translation memory with numeric and zone
 * placeholders. Sentences it does not know are returned unchanged and flagged, never guessed.
 */
const VARIABLE = /(?<![A-Za-z0-9-])(?:[AB][1-3](?![0-9A-Za-z])|\d+(?:[.,]\d+)?)/g;

export function splitSentences(text: string): string[] {
  return text
    .split(/(?<=[。！？])|(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

const canonical = (v: string) => v.replace(",", ".");

/** Measured values use a decimal comma in Dutch; section numbers such as 4.2 keep the point. */
const localiseNumbers = (text: string, lang: Lang) =>
  lang === "nl" ? text.replace(/(\d)\.(\d+)(?=\s?(?:%|ppm|°C|bar|kPa))/g, "$1,$2") : text;

function abstract(sentence: string): { key: string; vars: string[] } {
  const vars: string[] = [];
  const key = sentence
    .replace(VARIABLE, (v) => { vars.push(canonical(v)); return "{}"; })
    .normalize("NFKC").toLowerCase().replace(/[\s。.!?！？、,]+/g, "");
  return { key, vars };
}

const index = new Map<string, { entry: Localized; vars: string[] }>();
for (const entry of TRANSLATION_MEMORY) {
  for (const lang of ["en", "nl", "ja"] as const) {
    const { key, vars } = abstract(entry[lang]);
    index.set(`${lang}:${key}`, { entry, vars });
  }
}

function translateSentence(source: string, from: Lang, to: Lang): TranslationSegment {
  const { key, vars } = abstract(source);
  const hit = index.get(`${from}:${key}`);
  if (!hit) return { source, target: source, matched: false };
  // Word order differs between languages, so values are mapped by identity rather than position.
  const mapping = new Map(hit.vars.map((v, i) => [v, vars[i] ?? v]));
  const target = hit.entry[to].replace(VARIABLE, (v) => mapping.get(canonical(v)) ?? v);
  return { source, target: localiseNumbers(target, to), matched: true };
}

export function translate(text: string, from: Lang, to: Lang): TranslationResult {
  const lines = text.split(/\r?\n/).map((line) =>
    from === to
      ? [{ source: line, target: line, matched: true }].filter((s) => s.source)
      : splitSentences(line).map((s) => translateSentence(s, from, to)));
  const segments = lines.flat();
  const matched = segments.filter((s) => s.matched).length;
  const lower = text.toLowerCase();
  return {
    from, to, segments,
    text: lines.map((line) => line.map((s) => s.target).join(to === "ja" ? "" : " ")).join("\n"),
    confidence: segments.length ? Math.round((matched / segments.length) * 97) / 100 : 0,
    glossary: from === to ? [] : GLOSSARY
      .filter((g) => lower.includes(g[from].toLowerCase()))
      .map((g) => ({ source: g[from], target: g[to] })),
  };
}
