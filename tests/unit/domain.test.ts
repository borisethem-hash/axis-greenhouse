import { describe, expect, it } from "vitest";
import { detect } from "@/lib/domain/detection";
import { dayTotal, energyRows, LOADS, OVERRUN_DAY, PEAK_LIMIT_KW, peakDemand, rowTotal } from "@/lib/domain/energy";
import { incidentWindow, metricHealth, METRICS, reading, series, ZONES } from "@/lib/domain/sensors";
import { TRANSLATION_MEMORY, demoObservation, demoReply } from "@/lib/domain/phrases";
import { anchorFor, createSeed } from "@/lib/domain/seed";
import { answer } from "@/lib/server/assistant";
import { translate } from "@/lib/server/translation";
import { LANGS } from "@/lib/domain/types";
import { toCsv } from "@/lib/client/download";

const calm = { startedAt: null, fixedAt: null };
const all = (t: number, s: { startedAt: number | null; fixedAt: number | null }) =>
  detect(ZONES.flatMap((zone) => METRICS.map((metric) => ({ zone, metric, points: series(zone, metric, t - 180, t, s) }))));

describe("sensor simulation and detection", () => {
  it("stays inside every limit for 40 days, apart from the recorded CO2 incident", () => {
    const bad: string[] = [];
    for (let t = -20 * 1440; t < 20 * 1440; t += 5)
      for (const z of ZONES) for (const m of METRICS)
        if (!(z === "A1" && m === "co2" && Math.abs(t + 8 * 1440) < 180) && metricHealth(m, reading(z, m, t, calm)) !== "ok") bad.push(`${z} ${m} @${t}: ${reading(z, m, t, calm)}`);
    expect(bad.slice(0, 5)).toEqual([]);
  });

  it("shows the CO2 excursion that incident INC-1040 describes", () => {
    const i = createSeed(Date.UTC(2026, 5, 1)).incidents.find((x) => x.id === "INC-1040")!;
    const at = (t: number) => reading("A1", "co2", t, calm);
    expect(at(i.detectedAt)).toBe(i.value);
    expect(i.value).toBeGreaterThan(i.limit);
    expect(at(i.detectedAt - 15)).toBeLessThanOrEqual(i.limit);
    expect(at(i.detectedAt + 360)).toBeLessThan(i.limit);
  });

  it("keeps incident charts to a bounded number of points", () => {
    for (const resolvedAt of [null, 40, 4000]) for (const clock of [10, 500, 50_000]) {
      const w = incidentWindow({ detectedAt: 0, resolvedAt }, clock);
      expect((w.to - w.from) / w.step).toBeLessThanOrEqual(301);
    }
  });

  it.each([0, 7, 333, 720, 1441, 4000])("raises exactly one humidity incident when started at minute %i", (start) => {
    const found = all(start + 30, { startedAt: start, fixedAt: null }).filter((d) => d.metric !== "vpd");
    expect(found.map((d) => `${d.zone}:${d.metric}:${d.severity}`)).toEqual(["B3:humidity:critical"]);
  });

  it.each([0, 333, 720, 1441])("recovers within 30 minutes after the repair (start %i)", (start) => {
    const s = { startedAt: start, fixedAt: start + 75 };
    expect(reading("B3", "humidity", start + 75, s)).toBeGreaterThan(90);
    for (const dt of [20, 25, 30]) expect(reading("B3", "humidity", start + 75 + dt, s)).toBeLessThanOrEqual(85);
  });

  it("ignores a single spike", () => {
    const points = Array.from({ length: 20 }, (_, i) => ({ t: i * 5, v: i === 19 ? 95 : 78 + (i % 3) * 0.4 }));
    expect(detect([{ zone: "A1", metric: "humidity", points }])).toEqual([]);
  });
});

describe("energy", () => {
  it("keeps demand below the contract limit and shows the lighting overrun", () => {
    expect(peakDemand("30d", 0, "all").kw).toBeLessThan(PEAK_LIMIT_KW);
    expect(dayTotal(-OVERRUN_DAY, "all").lighting).toBeGreaterThan(dayTotal(-OVERRUN_DAY - 1, "all").lighting + 120);
  });
  it("zone totals add up to the site total", () => {
    const sum = ZONES.reduce((s, z) => s + energyRows("7d", 0, z).reduce((a, r) => a + rowTotal(r), 0), 0);
    const site = energyRows("7d", 0, "all").reduce((a, r) => a + rowTotal(r), 0);
    expect(Math.abs(sum - site) / site).toBeLessThan(0.03);
    expect(LOADS.length).toBe(4);
  });
});

describe("translation", () => {
  it("translates every stored sentence between all languages", () => {
    for (const e of TRANSLATION_MEMORY) for (const from of LANGS) for (const to of LANGS) {
      if (from === to) continue;
      const r = translate(e[from], from, to);
      expect(r.segments.every((s) => s.matched), `${from}>${to} ${e[from]}`).toBe(true);
      expect(r.text).toBe(e[to]);
    }
  });
  it("carries changed measurements across different word order", () => {
    expect(translate("天窓の開度が指令値45%に対して7%で停止しています。", "ja", "nl").text).toBe("Het dakraam staat stil op 7%, terwijl de ingestelde stand 45% is.");
    expect(translate("測定値は91.2%、上限は85%です。", "ja", "nl").text).toBe("De gemeten waarde is 91,2%, de bovengrens is 85%.");
    expect(translate("De gemeten waarde is 91,2%, de bovengrens is 85%.", "nl", "en").text).toBe("The measured value is 91.2% and the upper limit is 85%.");
  });
  it("flags unknown text instead of guessing, and keeps line breaks", () => {
    const r = translate("お世話になっております。\n今日は祭りです。", "ja", "nl");
    expect(r.segments.map((s) => s.matched)).toEqual([true, false]);
    expect(r.text).toBe("Geachte supportafdeling,\n今日は祭りです。");
    expect(r.confidence).toBeLessThan(0.6);
  });
  it("covers the full demo conversation", () => {
    expect(translate(demoObservation("ja"), "ja", "nl").text).toBe(demoObservation("nl"));
    expect(translate(demoReply("nl"), "nl", "ja").text).toBe(demoReply("ja"));
  });
});

describe("assistant", () => {
  it.each([
    ["en", "The ridge vent in B3 has stopped at 4%. What should I do?", "rv240-4.2"],
    ["nl", "Het dakraam in B3 staat stil op 4%. Wat moet ik doen?", "rv240-4.2"],
    ["ja", "B3の天窓が4%で停止しています。どう対処すればよいですか？", "rv240-4.2"],
    ["en", "What is the disease risk after high humidity?", "botrytis-1"],
    ["nl", "Wat hoort er in een supportticket?", "support-1"],
    ["ja", "センサーの校正方法を教えてください", "cs5-2"],
    ["en", "How can we reduce electricity peak cost?", "lighting-1"],
  ] as const)("%s: %s", (lang, q, id) => {
    const a = answer(q, lang);
    expect(a.matched).toBe(true);
    expect(a.citations[0].sectionId).toBe(id);
  });
  it("admits when nothing matches", () => {
    expect(answer("Who won the football match yesterday?", "en").matched).toBe(false);
    expect(answer("おすすめのレストランは？", "ja").matched).toBe(false);
  });
});

describe("seed and export", () => {
  it("anchors at 16:10 in Sendai on the current local day", () => {
    const now = Date.UTC(2026, 11, 30, 16, 0); // already 31 December in Japan
    expect(new Date(anchorFor(now)).toISOString()).toBe("2026-12-31T07:10:00.000Z");
    const s = createSeed(now);
    expect(new Set(s.incidents.map((i) => i.id)).size).toBe(s.incidents.length);
  });
  it("escapes CSV cells and neutralises formulas", () => {
    expect(toCsv(["a", "b"], [['say "hi", ok', "=1+1"], [-2, "x"]])).toBe('\uFEFFa,b\r\n"say ""hi"", ok",\'=1+1\r\n-2,x');
  });
});
