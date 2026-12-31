// Behaviour outside the main scenario: roles, forms, filters, exports, failures, sync and reset.
import { readFile } from "node:fs/promises";
import { BASE, check, finish, launch, settle, SHOTS, state, visitor } from "./lib.mjs";

const browser = await launch();
const jobs = [];
const run = (name, fn, opts) => jobs.push(async () => {
  const v = await visitor(browser, opts);
  try { await fn(v); check(`${name}: no browser errors`, v.errors.length === 0, v.errors.join("\n")); }
  catch (e) { await v.page.screenshot({ path: `${SHOTS}/feature-error-${name.replace(/\W+/g, "-")}.png` }); check(name, false, e.message); }
  await v.context.close();
});
const open = async (page, path) => { await page.goto(BASE + path); await page.locator("main h1").first().waitFor(); };
const download = async (page, click) => { const [d] = await Promise.all([page.waitForEvent("download"), click()]); return { name: d.suggestedFilename(), data: await readFile(await d.path()) }; };

for (const [name, fn] of [
  ["roles", async ({ page }) => {
    await open(page, "/app/energy");
    await page.getByTestId("role-switcher").click();
    await page.getByTestId("role-technician").click();
    await page.waitForURL("**/app");
    check("switching to a role without access returns to its dashboard", true);
    await page.goto(`${BASE}/app/energy`);
    await page.getByText("is not part of this role").waitFor();
    check("restricted page explains itself", true);
    await page.getByRole("button", { name: /Switch to/ }).click();
    await page.getByRole("heading", { level: 1, name: "Energy" }).waitFor();
    await page.getByRole("button", { name: "Nederlands" }).first().click();
    await page.getByRole("heading", { level: 1, name: "Energie" }).waitFor();
    check("language switches in place", await page.evaluate(() => document.documentElement.lang === "nl"));
  }],
  ["schedule", async ({ page }) => {
    await open(page, "/app/schedule");
    const before = await state(page);
    await page.getByRole("button", { name: "New task" }).click();
    await page.getByRole("button", { name: "Save" }).click();
    check("task without title is rejected", (await page.locator('dialog [aria-invalid="true"]').count()) === 1 && (await state(page)).tasks.length === before.tasks.length);
    await page.getByLabel("What needs to be done?").fill("Check drip lines in A2");
    await page.getByLabel("Zone", { exact: true }).selectOption("A2");
    await page.getByRole("button", { name: "Save" }).click();
    await page.getByRole("button", { name: "Check drip lines in A2" }).waitFor();
    await settle(page);
    const card = page.locator("li", { hasText: "Check drip lines in A2" });
    await card.getByRole("button", { name: "Start" }).click();
    await settle(page);
    check("task moves to in progress", (await state(page)).tasks.find((x) => x.title.en === "Check drip lines in A2").status === "doing");
    await page.getByLabel(/^Aoi Suzuki/).first().selectOption("late");
    await settle(page);
    check("shift is saved", (await state(page)).shifts.aoi[0] === "late");
    await page.getByRole("button", { name: "Check drip lines in A2" }).click();
    await page.getByRole("button", { name: "Delete" }).click();
    await settle(page);
    check("task can be deleted", (await state(page)).tasks.length === before.tasks.length);
  }],
  ["exports", async ({ page }) => {
    await open(page, "/app/sensors?zone=A1&metric=co2");
    const csv = await download(page, () => page.getByRole("button", { name: "Export CSV" }).click());
    const text = csv.data.toString("utf8");
    check("sensor CSV has rows and is marked simulated", csv.name === "axis-A1-co2-12h.csv" && text.startsWith("\uFEFFtime") && text.split("\r\n").length > 60 && text.includes("simulated"));
    for (const kind of ["weekly", "energy", "incident"]) for (const l of kind === "incident" ? ["nl"] : ["ja", "nl"]) {
      await open(page, "/app/reports");
      await page.getByLabel("Type of report").selectOption(kind);
      await page.getByLabel("Report language").selectOption(l);
      await page.getByTestId("generate").click();
      await page.locator(`[data-testid="report"][lang="${l}"]`).waitFor();
      const pdf = await download(page, () => page.getByTestId("export-pdf").click());
      check(`${kind} ${l} PDF is valid`, pdf.data.subarray(0, 5).toString() === "%PDF-" && pdf.data.length > 8000, `${pdf.data.length} bytes`);
      if (process.env.SHOTS_DIR) await (await import("node:fs/promises")).writeFile(`${SHOTS}/${pdf.name}`, pdf.data);
      const c = await download(page, () => page.getByTestId("export-csv").click());
      check(`${kind} ${l} CSV has content`, c.data.length > 400);
    }
  }],
  ["landing page", async ({ page }) => {
    for (const [button, lang] of [["English", "en"], ["Nederlands", "nl"], ["日本語", "ja"]]) {
      await page.goto(BASE);
      await page.getByRole("button", { name: button, exact: true }).first().click();
      for (const id of ["dashboard", "inspection", "ticket", "energy", "report"]) {
        await page.locator(`[data-screen="${id}"]`).click();
        const image = page.locator(`#screens img[src*="${id}-${id === "inspection" ? "phone" : "desktop"}-${lang}"]:visible`);
        await image.waitFor();
        const loaded = await image.evaluate((i) => i.decode().then(() => i.naturalWidth > 0, () => false));
        if (!loaded) check(`${lang} ${id} screen loads`, false);
      }
      check(`landing page shows all five ${lang} screens`, true);
    }
    await page.locator('#screens a[href="/app/reports"]').click();
    await page.waitForURL("**/app/reports");
    check("screen link opens the page in the demo", true);
  }],
  ["incident reports", async ({ page }) => {
    for (const id of ["INC-1039", "INC-1040", "INC-1041"]) {
      await open(page, "/app/reports");
      await page.getByLabel("Type of report").selectOption("incident");
      await page.getByLabel("Incident", { exact: true }).selectOption(id);
      await page.getByTestId("generate").click();
      await page.getByTestId("report").getByText(`Incident report ${id}`).first().waitFor();
      const pdf = await download(page, () => page.getByTestId("export-pdf").click());
      check(`${id} report exports to PDF`, pdf.data.subarray(0, 5).toString() === "%PDF-");
      if (process.env.SHOTS_DIR) await (await import("node:fs/promises")).writeFile(`${SHOTS}/${id}.pdf`, pdf.data);
    }
  }],
  ["filters", async ({ page }) => {
    await open(page, "/app/incidents");
    await page.getByRole("searchbox").fill("zzz");
    await page.getByText("No results").waitFor();
    await page.getByRole("button", { name: "Clear filters" }).click();
    check("empty state clears back to the list", (await page.locator("tbody tr").count()) === 3);
    await page.goto(`${BASE}/app/incidents/INC-9999`);
    await page.getByText("This record does not exist").waitFor();
    check("unknown incident is explained", true);
  }],
  ["equipment", async ({ page }) => {
    await open(page, "/app/equipment?id=DH-A3");
    await page.getByRole("button", { name: "Record service" }).click();
    await page.getByRole("button", { name: "Save service" }).click();
    await settle(page);
    const e = (await state(page)).equipment.find((x) => x.id === "DH-A3");
    check("service clears the warning and plans the next one", e.health === "ok" && e.nextService > 40_000 && e.history.length === 2);
    await page.getByRole("button", { name: "Plan service" }).click();
    await page.getByLabel("In how many days?").fill("-3");
    await page.getByRole("button", { name: "Add to schedule" }).click();
    await page.getByText("Enter a whole number").waitFor();
    await page.getByLabel("In how many days?").fill("5");
    await page.getByRole("button", { name: "Add to schedule" }).click();
    await settle(page);
    check("planned service becomes a task", (await state(page)).tasks[0].equipmentId === "DH-A3");
  }],
  ["translation and assistant", async ({ page }) => {
    await open(page, "/app/translate");
    await page.getByTestId("translate").click();
    await page.getByTestId("translation").waitFor();
    check("translation is shown", (await page.getByTestId("translation").innerText()).includes("Het dakraam staat stil op 4%"));
    await page.getByLabel("Text to translate").fill("今日は祭りです。");
    await page.getByTestId("translate").click();
    await page.getByText("translation memory").waitFor();
    check("unknown sentence is flagged", true);
    await open(page, "/app/assistant");
    await page.getByLabel("Ask a technical question").fill("Who won the football match?");
    await page.getByRole("button", { name: "Ask", exact: true }).click();
    await page.getByText("The library has nothing on this").waitFor();
    check("assistant admits missing knowledge", true);
  }],
  ["integrations", async ({ page }) => {
    await open(page, "/app/integrations");
    await page.getByRole("button", { name: "Send test event" }).first().click();
    await page.getByRole("button", { name: "sensor.readings.received" }).click();
    check("test event is logged with its payload", await page.getByText("ventPosition").isVisible());
    await page.getByRole("button", { name: "Connect", exact: true }).first().click();
    await settle(page);
    check("connector can be switched on", (await state(page)).integrations.erp.connected);
    await page.getByTestId("api-run").click();
    check("API explorer returns JSON", (await page.getByTestId("api-result").innerText()).includes('"simulated": true'));
  }],
  ["sync and reset", async ({ page, context, errors }) => {
    await open(page, "/app");
    const second = await context.newPage();
    second.on("pageerror", (e) => errors.push(e.message));
    await second.goto(`${BASE}/app/incidents`);
    await second.locator("tbody tr").first().waitFor();
    await second.getByTestId("role-switcher").click();
    await second.getByTestId("role-director").click();
    await page.bringToFront();
    await page.getByTestId("trigger").click();
    await second.locator("tbody tr").nth(3).waitFor();
    check("a second window receives the new incident", true);
    check("each window keeps its own role", (await page.getByTestId("role-switcher").innerText()).includes("Misaki"));
    await open(page, "/app/settings");
    await page.getByTestId("reset").click();
    await page.getByTestId("reset-confirm").click();
    await page.waitForURL("**/app");
    await settle(page);
    check("reset restores the starting data", (await state(page)).incidents.length === 3);
  }],
]) run(name, fn);

// Two visitors at a time keeps timings realistic on a small machine.
await Promise.all([0, 1].map(async () => { while (jobs.length) await jobs.shift()(); }));

// Failing requests are expected here, so browser errors are not counted.
{
  const { page, context } = await visitor(browser, { width: 390, height: 844 });
  try {
    await open(page, "/app/settings");
    await page.getByTestId("toggle-failure").click();
    await settle(page);
    await open(page, "/app/translate");
    await page.getByTestId("translate").click();
    await page.getByRole("alert").filter({ hasText: "Failure simulation" }).waitFor();
    check("failure is explained", true);
    await page.evaluate(() => { const k = "axis-greenhouse/state", s = JSON.parse(localStorage.getItem(k)); s.simulateFailure = false; localStorage.setItem(k, JSON.stringify(s)); });
    await page.reload();
    await page.getByTestId("translate").click();
    await page.getByTestId("translation").waitFor();
    check("service works again after the failure", true);
  } catch (e) { check("failure handling", false, e.message); }
  await context.close();
}

// API validation
const api = (path, body) => fetch(BASE + path, { method: "POST", headers: { "content-type": "application/json" }, body });
check("API rejects invalid JSON", (await api("/api/ai/translate", "{")).status === 400);
check("API rejects an unknown language", (await api("/api/ai/translate", JSON.stringify({ text: "x", from: "ja", to: "fr" }))).status === 422);
check("API rejects an unknown zone", (await fetch(`${BASE}/api/v1/readings?zone=Z9&metric=humidity`)).status === 422);
check("API rejects a bad file name", (await api("/api/reports/pdf", JSON.stringify({ fileName: "../x" }))).status === 422);
check("health endpoint answers", (await fetch(`${BASE}/api/health`)).ok);
await browser.close();
finish();
