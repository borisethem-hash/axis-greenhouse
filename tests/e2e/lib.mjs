import { mkdirSync } from "node:fs";
import { chromium } from "playwright-core";

export const BASE = process.env.BASE_URL ?? "http://localhost:3100";
export const SHOTS = process.env.SHOTS_DIR ?? "test-results";
mkdirSync(SHOTS, { recursive: true });

export const launch = () => chromium.launch({ channel: process.env.BROWSER_CHANNEL ?? "chrome" });

/** New isolated visitor. Collects anything the browser reports as an error. */
export async function visitor(browser, { lang = "en", width = 1440, height = 900, scale = 1 } = {}) {
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: scale, locale: { en: "en-GB", nl: "nl-NL", ja: "ja-JP" }[lang], acceptDownloads: true, reducedMotion: "reduce" });
  const page = await context.newPage();
  const errors = [];
  page.on("console", (m) => { if (m.type() === "error") errors.push(`${page.url()} ${m.text()}`); });
  page.on("pageerror", (e) => errors.push(`${page.url()} ${e.message}`));
  page.on("response", (r) => { if (r.status() >= 400) errors.push(`${r.status()} ${r.url()}`); });
  page.setDefaultTimeout(10_000);
  return { context, page, errors };
}

let failures = 0;
export function check(name, pass, detail = "") {
  if (!pass) failures++;
  console.log(`${pass ? "ok  " : "FAIL"} ${name}${pass || !detail ? "" : `: ${detail}`}`);
}
export function finish() {
  console.log(failures ? `\n${failures} failed` : "\nAll checks passed");
  process.exitCode = failures ? 1 : 0;
}
export const state = (page) => page.evaluate(() => JSON.parse(localStorage.getItem("axis-greenhouse/state")));
export const settle = (page) => page.waitForTimeout(150);
