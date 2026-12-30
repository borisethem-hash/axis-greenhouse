import { z } from "zod";
import { langSchema } from "./http";
import type { Lang, ReportSection } from "@/lib/domain/types";

const text = z.string().max(4000);
const rows = z.array(z.array(text).max(8)).max(60);

export const factsSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("incident"), lang: langSchema, id: text, title: text, zone: text, detectedAt: text, value: text, limit: text, current: text.nullable(), metric: text,
    resolved: z.boolean(), resolvedAt: text.nullable(), durationMin: z.number().nullable(), confidence: z.number(), assignee: text.nullable(),
    equipment: text.nullable(), observation: text.nullable(), source: text.nullable(), advice: text.nullable(), ticket: text.nullable(), resolution: text.nullable(), timeline: rows,
  }),
  z.object({
    kind: z.literal("weekly"), lang: langSchema, period: text, kwh: z.number(), prevKwh: z.number(), opened: z.number(), closed: z.number(), active: z.number(),
    tasksDone: z.number(), tasksTotal: z.number(), overdueTasks: z.number(), zones: rows, attention: z.array(text).max(20), incidents: rows,
  }),
  z.object({
    kind: z.literal("energy"), lang: langSchema, period: text, kwh: z.number(), prevKwh: z.number(), peakKw: z.number(), peakAt: text, limitKw: z.number(),
    costYen: z.number(), co2Kg: z.number(), largest: text, largestShare: z.number(), loads: rows, days: rows,
  }),
]);
export type ReportFacts = z.infer<typeof factsSchema>;

export interface ComposedReport {
  title: string;
  subtitle: string;
  sections: ReportSection[];
}

const LOCALE: Record<Lang, string> = { en: "en-GB", nl: "nl-NL", ja: "ja-JP" };

/** Simulated report writer: fixed sentence patterns filled with facts from the shared data. */
export function composeReport(f: ReportFacts): ComposedReport {
  const L = (en: string, nl: string, ja: string) => ({ en, nl, ja })[f.lang];
  const n = (v: number, d = 0) => v.toLocaleString(LOCALE[f.lang], { maximumFractionDigits: d, minimumFractionDigits: d });
  const duration = (min: number) => min < 120
    ? L(`${n(min)} minutes`, `${n(min)} minuten`, `${n(min)}分`)
    : min < 2880 ? L(`${n(min / 60)} hours`, `${n(min / 60)} uur`, `${n(min / 60)}時間`) : L(`${n(min / 1440)} days`, `${n(min / 1440)} dagen`, `${n(min / 1440)}日`);
  const change = (now: number, prev: number) => (prev ? ((now - prev) / prev) * 100 : 0);
  const trend = (pct: number) => Math.abs(pct) < 1
    ? L("about the same as the previous period", "ongeveer gelijk aan de vorige periode", "前の期間とほぼ同じ")
    : pct > 0
      ? L(`${n(pct, 1)}% more than the previous period`, `${n(pct, 1)}% meer dan de vorige periode`, `前の期間より${n(pct, 1)}%増`)
      : L(`${n(-pct, 1)}% less than the previous period`, `${n(-pct, 1)}% minder dan de vorige periode`, `前の期間より${n(-pct, 1)}%減`);

  if (f.kind === "incident") {
    const summary = [
      L(`On ${f.detectedAt}, Axis detected an abnormal reading in zone ${f.zone}: ${f.value}, against a limit of ${f.limit} (detection confidence ${n(f.confidence * 100)}%).`,
        `Op ${f.detectedAt} signaleerde Axis een afwijkende waarde in zone ${f.zone}: ${f.value}, bij een grenswaarde van ${f.limit} (detectiezekerheid ${n(f.confidence * 100)}%).`,
        `${f.detectedAt}、Axisは${f.zone}区画で異常値を検知しました。測定値は${f.value}、基準値は${f.limit}です（検知の確信度${n(f.confidence * 100)}%）。`),
      f.resolved && f.durationMin !== null
        ? L(`The incident was resolved in ${duration(f.durationMin)}.`, `Het incident is binnen ${duration(f.durationMin)} opgelost.`, `インシデントは${duration(f.durationMin)}で解決しました。`)
          + (f.current ? L(` The reading at closure was ${f.current}.`, ` De waarde bij afsluiting was ${f.current}.`, `解決時の測定値は${f.current}です。`) : "")
        : L("The incident is still open.", "Het incident staat nog open.", "インシデントは対応中です。")
          + (f.current ? L(` The current reading is ${f.current}.`, ` De huidige waarde is ${f.current}.`, `現在の測定値は${f.current}です。`) : ""),
    ];
    const sections: ReportSection[] = [{ heading: L("Summary", "Samenvatting", "概要"), paragraphs: summary }];
    if (f.observation) sections.push({ heading: L("On-site inspection", "Inspectie ter plaatse", "現地点検"), paragraphs: [...(f.assignee ? [L(`Inspected by ${f.assignee}.`, `Geïnspecteerd door ${f.assignee}.`, `点検者：${f.assignee}`)] : []), f.observation] });
    if (f.source || f.advice) sections.push({
      heading: L("Technical assessment", "Technische beoordeling", "技術的評価"),
      paragraphs: [
        ...(f.source ? [L(`Documentation consulted: ${f.source}.`, `Geraadpleegde documentatie: ${f.source}.`, `参照した技術文書：${f.source}`)] : []),
        ...(f.advice ? [L(`Advice from the supplier (${f.ticket}): ${f.advice}`, `Advies van de leverancier (${f.ticket}): ${f.advice}`, `メーカーからの助言（${f.ticket}）：${f.advice}`)] : []),
      ],
    });
    if (f.resolution) sections.push({ heading: L("Corrective action", "Herstelactie", "是正処置"), paragraphs: [f.resolution] });
    sections.push({
      heading: L("Recommendations", "Aanbevelingen", "推奨事項"), paragraphs: [],
      bullets: [
        ...(f.metric === "humidity" ? [L("Check the crop for grey mould within 24 hours.", "Controleer het gewas binnen 24 uur op grauwe schimmel.", "24時間以内に灰色かび病の有無を確認してください。")] : []),
        ...(f.metric === "humidity" && f.equipment ? [L(`Add a limit switch check to the next service of ${f.equipment}.`, `Voeg een controle van de eindschakelaar toe aan de volgende onderhoudsbeurt van ${f.equipment}.`, `${f.equipment}の次回点検にリミットスイッチの確認を追加してください。`)] : []),
        ...(f.metric === "energy" ? [L("Compare actual lighting hours with the schedule every week.", "Vergelijk de werkelijke branduren wekelijks met het schema.", "実際の点灯時間と予定を毎週照合してください。")] : []),
        ...(f.metric === "co2" ? [L("Compare the CO2 sensor with a reference meter every month.", "Vergelijk de CO2-sensor maandelijks met een referentiemeter.", "CO2センサーを毎月、基準計と照合してください。")] : []),
        ...(f.metric !== "humidity" && f.equipment ? [L(`Check ${f.equipment} again at the next service.`, `Controleer ${f.equipment} opnieuw bij de volgende onderhoudsbeurt.`, `${f.equipment}を次回点検で再確認してください。`)] : []),
        ...(!f.equipment ? [L("Review the alarm limit for this zone.", "Beoordeel de alarmgrens voor deze zone.", "この区画の警報しきい値を見直してください。")] : []),
      ],
    });
    sections.push({ heading: L("Timeline", "Tijdlijn", "経過"), paragraphs: [], table: { columns: [L("Time", "Tijd", "時刻"), L("Event", "Gebeurtenis", "内容"), L("By", "Door", "担当")], rows: f.timeline } });
    return { title: L(`Incident report ${f.id}`, `Incidentrapport ${f.id}`, `インシデント報告書 ${f.id}`), subtitle: f.title, sections };
  }

  if (f.kind === "weekly") {
    return {
      title: L("Weekly operations report", "Wekelijks operationeel rapport", "週次運営報告書"), subtitle: f.period,
      sections: [
        { heading: L("Summary", "Samenvatting", "概要"), paragraphs: [
          L(`Incidents: ${n(f.opened)} raised, ${n(f.closed)} resolved, ${n(f.active)} active. Planned tasks completed: ${n(f.tasksDone)} of ${n(f.tasksTotal)}.`,
            `Incidenten: ${n(f.opened)} gemeld, ${n(f.closed)} opgelost, ${n(f.active)} actief. Afgeronde taken: ${n(f.tasksDone)} van ${n(f.tasksTotal)}.`,
            `インシデント：発生${n(f.opened)}件、解決${n(f.closed)}件、対応中${n(f.active)}件。予定作業は${n(f.tasksTotal)}件中${n(f.tasksDone)}件が完了しました。`),
          L(`Electricity use was ${n(f.kwh)} kWh, ${trend(change(f.kwh, f.prevKwh))}.`, `Het elektriciteitsverbruik was ${n(f.kwh)} kWh, ${trend(change(f.kwh, f.prevKwh))}.`, `電力使用量は${n(f.kwh)} kWhで、${trend(change(f.kwh, f.prevKwh))}です。`),
        ] },
        { heading: L("Average climate per zone, last 24 hours", "Gemiddeld klimaat per zone, laatste 24 uur", "区画別の平均環境（直近24時間）"), paragraphs: [], table: { columns: [L("Zone", "Zone", "区画"), L("Crop", "Gewas", "作物"), L("Temperature", "Temperatuur", "温度"), L("Humidity", "Luchtvochtigheid", "湿度"), "CO2"], rows: f.zones } },
        { heading: L("Incidents", "Incidenten", "インシデント"), paragraphs: f.incidents.length ? [] : [L("No incidents in this period.", "Geen incidenten in deze periode.", "この期間のインシデントはありません。")], ...(f.incidents.length ? { table: { columns: [L("Number", "Nummer", "番号"), L("Zone", "Zone", "区画"), L("Subject", "Onderwerp", "件名"), L("Status", "Status", "状況")], rows: f.incidents } } : {}) },
        { heading: L("Needs attention", "Aandachtspunten", "要対応事項"), paragraphs: f.attention.length || f.overdueTasks ? [] : [L("Nothing needs attention.", "Er zijn geen aandachtspunten.", "対応が必要な事項はありません。")],
          bullets: [...f.attention, ...(f.overdueTasks ? [L(`${n(f.overdueTasks)} tasks are overdue.`, `${n(f.overdueTasks)} taken zijn te laat.`, `${n(f.overdueTasks)}件の作業が期限を過ぎています。`)] : [])] },
      ],
    };
  }

  const headroom = (1 - f.peakKw / f.limitKw) * 100;
  return {
    title: L("Energy report", "Energierapport", "電力報告書"), subtitle: f.period,
    sections: [
      { heading: L("Summary", "Samenvatting", "概要"), paragraphs: [
        L(`Total use was ${n(f.kwh)} kWh, ${trend(change(f.kwh, f.prevKwh))}. Estimated cost is ¥${n(f.costYen)}, with ${n(f.co2Kg)} kg of CO2 emissions.`,
          `Het totale verbruik was ${n(f.kwh)} kWh, ${trend(change(f.kwh, f.prevKwh))}. De geschatte kosten zijn ¥${n(f.costYen)}, met ${n(f.co2Kg)} kg CO2-uitstoot.`,
          `総使用量は${n(f.kwh)} kWhで、${trend(change(f.kwh, f.prevKwh))}です。推定費用は¥${n(f.costYen)}、CO2排出量は${n(f.co2Kg)} kgです。`),
        L(`Peak demand reached ${n(f.peakKw)} kW (${f.peakAt}), ${n(headroom)}% below the contracted ${n(f.limitKw)} kW.`,
          `Het piekvermogen was ${n(f.peakKw)} kW (${f.peakAt}), ${n(headroom)}% onder het gecontracteerde vermogen van ${n(f.limitKw)} kW.`,
          `最大需要は${n(f.peakKw)} kW（${f.peakAt}）で、契約電力${n(f.limitKw)} kWを${n(headroom)}%下回りました。`),
      ] },
      { heading: L("Use by load", "Verbruik per belasting", "用途別使用量"), paragraphs: [], table: { columns: [L("Load", "Belasting", "用途"), "kWh", L("Share", "Aandeel", "割合")], rows: f.loads } },
      { heading: L("Recommendation", "Aanbeveling", "推奨事項"), paragraphs: [
        L(`${f.largest} is the largest load at ${n(f.largestShare)}%. Lighting causes the evening peak: moving part of it to the early morning lowers the highest demand.`,
          `${f.largest} is met ${n(f.largestShare)}% de grootste belasting. De belichting veroorzaakt de avondpiek: verplaats een deel naar de vroege ochtend om het hoogste vermogen te verlagen.`,
          `最大の負荷は${f.largest}（${n(f.largestShare)}%）です。夕方のピークは照明が原因のため、一部を早朝へ移すと最大需要を抑えられます。`),
      ] },
      { heading: L("Daily use", "Verbruik per dag", "日別使用量"), paragraphs: [], table: { columns: [L("Day", "Dag", "日付"), "kWh"], rows: f.days } },
    ],
  };
}
