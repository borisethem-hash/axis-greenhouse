// Walks through the ten demo steps using only visible controls, as a presenter would.
import { BASE, check, finish, launch, settle, SHOTS, state, visitor } from "./lib.mjs";

const lang = process.argv[2] ?? "en";
const browser = await launch();
const { page, errors } = await visitor(browser, { lang });
const shot = (n) => page.screenshot({ path: `${SHOTS}/scenario-${lang}-${n}.png` });
const tid = (id) => page.getByTestId(id);
const next = async () => { await tid("guide-next").click(); await page.waitForLoadState("networkidle"); };
const began = Date.now();
let incident;

try {
  await page.goto(`${BASE}/app`);
  await tid("condition").waitFor();
  await shot("0-normal");
  check("starts without active incidents", (await state(page)).incidents.every((i) => i.status === "resolved"));

  await tid("guide-next").click();
  await page.waitForFunction(() => JSON.parse(localStorage.getItem("axis-greenhouse/state")).incidents.some((i) => i.zone === "B3" && i.status === "open"));
  incident = (await state(page)).incidents[0];
  check("1 detection creates a critical incident", incident.source === "auto" && incident.severity === "critical" && incident.value > 90, JSON.stringify(incident));
  await settle(page);
  await shot("1-alarm");

  await next();
  await page.waitForURL(`**/incidents/${incident.id}`);
  await tid("assign").click();
  await settle(page);
  let s = await state(page);
  check("2 technician assigned and task created", s.incidents[0].assignee === "kenta" && s.tasks[0].incidentId === incident.id);

  await next();
  await page.waitForURL("**/inspections/new**");
  await tid("submit-inspection").click();
  check("3a empty inspection is rejected", (await state(page)).inspections.length === 1 && (await page.locator('[aria-invalid="true"]').count()) > 0);
  for (const c of ["vent-fail", "motor-fail", "sensor-ok", "crop-attention"]) await page.locator(`[data-check="${c}"]`).click();
  await page.locator('input[type="number"]').fill("4");
  for (const p of [0, 1, 2]) await page.locator(`[data-phrase="${p}"]`).click();
  await shot("3-inspection");
  await tid("submit-inspection").click();
  await page.waitForURL(`**/incidents/${incident.id}`);
  await settle(page);
  s = await state(page);
  check("3 observation stored in Japanese", s.inspections[0].observation.lang === "ja" && s.inspections[0].observation.text.includes("天窓") && s.incidents[0].status === "inspected");

  await next();
  await tid("review").click();
  await settle(page);
  check("4 inspection reviewed", (await state(page)).incidents[0].status === "reviewed");
  await page.waitForTimeout(600);
  await page.screenshot({ path: `${SHOTS}/scenario-${lang}-4-reviewed.png`, fullPage: true });

  await next();
  await page.waitForURL("**/assistant**");
  await page.locator('[data-suggestion="0"]').click();
  await tid("attach").click();
  await settle(page);
  await shot("5-assistant");
  s = await state(page);
  check("5 assistant cites section 4.2 and source is attached", s.incidents[0].knowledge[0]?.sectionId === "rv240-4.2");

  await next();
  await page.waitForURL("**/support/new**");
  await tid("translate-ticket").click();
  await tid("send-ticket").waitFor();
  const dutch = await tid("ticket-translation").inputValue();
  check("6a Dutch translation is complete", dutch.includes("Het dakraam staat stil op 4%") && !/[\u3040-\u30ff\u4e00-\u9fff]/.test(dutch), dutch);
  await shot("6-ticket");
  await tid("send-ticket").click();
  await page.waitForURL(/support\/T-/);
  await settle(page);
  s = await state(page);
  const ticket = s.tickets[0];
  check("6 ticket holds original, translation and equipment data", ticket.messages[0].body.lang === "ja" && ticket.messages[0].translation.lang === "nl" && ticket.evidence.some((e) => e.value === "RV-240") && s.incidents[0].ticketId === ticket.id);

  await next();
  await tid("translate-reply").click();
  await tid("reply-preview").waitFor();
  await shot("7-reply");
  await tid("send-reply").click();
  await settle(page);
  s = await state(page);
  check("7 Dutch reply stored with Japanese translation", s.tickets[0].messages[1].body.lang === "nl" && s.tickets[0].messages[1].translation.text.includes("リミットスイッチ"));

  await next();
  await tid("apply-fix").click();
  await settle(page);
  check("8 repair recorded", (await state(page)).incidents[0].status === "monitoring");
  check("8a closing is blocked until readings recover", (await tid("close-incident").count()) === 0);
  await tid("advance").click();
  await tid("close-incident").waitFor();
  await shot("9-verified");
  await tid("close-incident").click();
  await settle(page);
  s = await state(page);
  check("9 incident resolved, ticket closed", s.incidents[0].status === "resolved" && s.tickets[0].status === "closed");

  await next();
  await page.waitForURL("**/reports**");
  await tid("generate").click();
  await tid("report").waitFor();
  await settle(page);
  await page.screenshot({ path: `${SHOTS}/scenario-${lang}-10-report.png`, fullPage: true });
  s = await state(page);
  check("10 report generated for this incident", s.reports[0]?.incidentId === incident.id && s.reports[0].lang === lang);
  check("guide shows completion", (await tid("guide-next").count()) === 0);

  await page.reload();
  await tid("report").waitFor();
  check("data survives a reload", (await state(page)).incidents[0].status === "resolved");
  await page.goto(`${BASE}/app`);
  await tid("condition").waitFor();
  await shot("11-recovered");
} catch (e) {
  await shot("error");
  check("scenario completed", false, e.message);
}
check("no browser errors", errors.length === 0, errors.join("\n"));
console.log(`Completed in ${((Date.now() - began) / 1000).toFixed(1)} s`);
await browser.close();
finish();
