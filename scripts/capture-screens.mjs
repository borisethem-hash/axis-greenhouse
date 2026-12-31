// Photographs the running application for the landing page, in every language, for desktop and phone.
// Usage: start a production server on port 3100, then run `npm run screens`.
import { mkdirSync } from "node:fs";
import sharp from "sharp";
import { BASE, launch, visitor } from "../tests/e2e/lib.mjs";

const OUT = "public/screens";
mkdirSync(OUT, { recursive: true });
const browser = await launch();
const problems = [];

async function capture(lang, size) {
  const phone = size === "phone";
  const { context, page, errors } = await visitor(browser, { lang, width: phone ? 390 : 1280, height: phone ? 780 : 800, scale: phone ? 2 : 1.25 });
  await page.addInitScript(() => addEventListener("DOMContentLoaded", () => {
    const style = document.createElement("style");
    style.textContent = `[data-shoot] [data-testid="demo-guide"], [data-shoot] [aria-live="polite"] { visibility: hidden !important; }`;
    document.head.append(style);
  }));
  const tid = (id) => page.getByTestId(id);
  const save = async (name, target = page) => {
    await page.evaluate(() => { document.documentElement.dataset.shoot = ""; });
    await page.waitForTimeout(500);
    const image = sharp(await target.screenshot());
    // The map area starts with a sliver of the controls above it.
    if (target !== page) { const { width, height } = await image.metadata(); image.extract({ left: 0, top: 16, width, height: height - 16 }); }
    await image.webp({ quality: 82 }).toFile(`${OUT}/${name}-${size}-${lang}.webp`);
    await page.evaluate(() => { delete document.documentElement.dataset.shoot; });
  };
  const top = () => page.evaluate(() => scrollTo(0, 0));
  const next = async () => { await tid("guide-next").click(); await page.waitForLoadState("networkidle"); };

  await page.goto(`${BASE}/app/energy`);
  await page.locator("h1").waitFor();
  await save("energy");

  await page.goto(`${BASE}/app`);
  await tid("condition").waitFor();
  await tid("guide-next").click();
  await page.waitForFunction(() => JSON.parse(localStorage.getItem("axis-greenhouse/state")).incidents.some((i) => i.zone === "B3" && i.status === "open"));
  await top();
  await save("dashboard");
  if (!phone) await save("map", page.locator("div:has(> .relative > svg)").first());

  await next();
  await tid("assign").click();
  await next();
  await page.waitForURL("**/inspections/new**");
  for (const c of ["vent-fail", "motor-fail", "sensor-ok", "crop-attention"]) await page.locator(`[data-check="${c}"]`).click();
  await page.locator('input[type="number"]').fill("4");
  for (const p of [0, 1, 2]) await page.locator(`[data-phrase="${p}"]`).click();
  if (phone) { await page.locator('[data-check="vent-ok"]').evaluate((e) => scrollTo(0, e.getBoundingClientRect().top + scrollY - 170)); await save("inspection"); }
  await tid("submit-inspection").click();
  await page.waitForURL("**/incidents/**");
  await next();
  await tid("review").click();
  await next();
  await page.locator('[data-suggestion="0"]').click();
  await tid("attach").click();
  await next();
  await tid("translate-ticket").click();
  await tid("send-ticket").click();
  await page.waitForURL(/support\/T-/);
  await next();
  await tid("translate-reply").click();
  await tid("send-reply").click();
  await page.waitForTimeout(300);
  await top();
  await save("ticket");

  await next();
  await tid("apply-fix").click();
  await tid("advance").click();
  await tid("close-incident").click();
  await next();
  await page.waitForURL("**/reports**");
  await tid("generate").click();
  await tid("report").waitFor();
  if (phone) await tid("report").evaluate((e) => scrollTo(0, e.getBoundingClientRect().top + scrollY - 80));
  else await top();
  await save("report");
  problems.push(...errors);
  await context.close();
}

for (const size of ["desktop", "phone"]) await Promise.all(["en", "nl", "ja"].map((l) => capture(l, size)));
await browser.close();
console.log(problems.length ? problems.join("\n") : "Screens saved without browser errors");
