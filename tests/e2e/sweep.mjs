// Opens every page in one language at three sizes and looks for errors and sideways overflow.
import { BASE, check, finish, launch, SHOTS, visitor } from "./lib.mjs";

const lang = process.argv[2] ?? "en";
const PAGES = ["/", "/credits", "/app", "/app/sensors", "/app/energy", "/app/incidents", "/app/incidents/INC-1041", "/app/schedule", "/app/inspections", "/app/inspections/new", "/app/equipment", "/app/assistant", "/app/translate", "/app/support", "/app/support/new", "/app/support/T-2208", "/app/reports", "/app/integrations", "/app/settings"];
const browser = await launch();
const sizes = [[1440, 900], [820, 1180], [390, 844]].filter(([w]) => !process.argv[3] || process.argv[3] === String(w));
await Promise.all(sizes.map(async ([width, height]) => {
  const { page, errors } = await visitor(browser, { lang, width, height });
  for (const path of PAGES) {
    await page.goto(BASE + path);
    await page.locator("h1").first().waitFor();
    await page.waitForTimeout(path === "/" ? 900 : 250);
    const r = await page.evaluate(() => {
      const vw = document.documentElement.clientWidth;
      const scrollable = (el) => { for (let p = el.parentElement; p; p = p.parentElement) if (["auto", "scroll", "hidden"].includes(getComputedStyle(p).overflowX)) return true; return false; };
      const wide = [...document.querySelectorAll("main *")].filter((el) => el.getBoundingClientRect().right > vw + 1 && !scrollable(el)).slice(0, 3).map((el) => `${el.tagName}.${String(el.className.baseVal ?? el.className).slice(0, 50)}`);
      return { over: document.documentElement.scrollWidth - vw, wide, unnamed: [...document.querySelectorAll("button, a")].filter((b) => !(b.textContent.trim() || b.getAttribute("aria-label"))).length, lang: document.documentElement.lang };
    });
    const bad = [r.over > 1 && `overflow ${r.over}px`, r.wide.length && `wide ${r.wide}`, r.unnamed && `${r.unnamed} unnamed controls`, r.lang !== lang && `lang ${r.lang}`].filter(Boolean);
    if (bad.length) check(`${lang} ${width} ${path}`, false, bad.join("; "));
    if (process.env.SHOTS) await page.screenshot({ path: `${SHOTS}/${lang}-${width}-${path.replace(/\W+/g, "_")}.png`, fullPage: true });
  }
  check(`${lang} ${width}px: ${PAGES.length} pages without browser errors`, errors.length === 0, errors.slice(0, 6).join("\n"));
}));
await browser.close();
finish();
