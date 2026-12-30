"use client";

import { energyRows, KG_CO2_PER_KWH, LOADS, PEAK_LIMIT_KW, peakDemand, previousTotal, rowTotal, total, YEN_PER_KWH } from "@/lib/domain/energy";
import { incidentWindow, METRIC_SPEC, reading, series, ZONES } from "@/lib/domain/sensors";
import { personById, ZONE_INFO } from "@/lib/domain/seed";
import type { AuthoredText, Incident, Lang, Metric, Report, ReportKind } from "@/lib/domain/types";
import { makeFormat, makeI18n, withUnit } from "@/lib/i18n";
import { ensureTranslation } from "@/lib/store/actions";
import { getState } from "@/lib/store/store";
import type { ComposedReport, ReportFacts } from "@/lib/server/report";
import { post } from "./api";
import { timelineVars } from "./timeline";

const person = (id: string | null, lang: Lang) => {
  if (id === "axis") return "Axis";
  const p = personById(id);
  return p ? (lang === "ja" ? p.nameJa : p.name) : "–";
};

async function incidentFacts(incident: Incident, lang: Lang): Promise<{ facts: ReportFacts; chart: Report["chart"] }> {
  const s = getState();
  const { t, pick, num } = makeI18n(lang);
  const f = makeFormat(lang, s.anchor);
  const say = async (x: AuthoredText | null | undefined) => (x ? ensureTranslation(x, lang) : null);
  const inspection = s.inspections.find((x) => x.id === incident.inspectionId);
  const ticket = s.tickets.find((x) => x.id === incident.ticketId);
  const reply = ticket && [...ticket.messages].reverse().find((m) => personById(m.by)?.role === "support");
  const equipment = s.equipment.find((e) => e.id === incident.equipmentId);
  const metric = incident.metric in METRIC_SPEC ? (incident.metric as Metric) : null;
  const end = incident.resolvedAt ?? s.clock;
  const span = incidentWindow(incident, s.clock);
  const digits = metric ? METRIC_SPEC[metric].digits : 0;
  const [observation, advice, resolution] = await Promise.all([say(inspection?.observation), say(reply?.body), say(incident.resolution)]);
  return {
    facts: {
      kind: "incident", lang, id: incident.id, title: pick(incident.title), zone: incident.zone, detectedAt: f.dateTime(incident.detectedAt),
      value: withUnit(num(incident.value, incident.value % 1 ? 1 : 0), incident.unit), limit: withUnit(num(incident.limit), incident.unit),
      current: metric ? withUnit(num(reading(incident.zone, metric, end, s.scenario), digits), incident.unit) : null, metric: incident.metric,
      resolved: incident.status === "resolved", resolvedAt: incident.resolvedAt === null ? null : f.dateTime(incident.resolvedAt),
      durationMin: incident.resolvedAt === null ? null : incident.resolvedAt - incident.detectedAt, confidence: incident.confidence,
      assignee: incident.assignee ? person(incident.assignee, lang) : null, equipment: equipment ? pick(equipment.name) : null,
      observation, source: incident.knowledge.map((k) => pick(k.sectionTitle)).join("; ") || null, advice, ticket: ticket?.id ?? null, resolution,
      timeline: incident.timeline.map((e) => [f.dateTime(e.at), t(`timeline.${e.kind}`, timelineVars(e, lang, (id) => person(id, lang))), person(e.actor, lang)]),
    },
    chart: metric ? {
      title: `${t(`metric.${metric}`)}, ${t("common.zone").toLowerCase()} ${incident.zone}`, unit: METRIC_SPEC[metric].unit, limit: incident.limit, limitLabel: `${t("incident.limit")} ${withUnit(num(incident.limit), incident.unit)}`,
      points: series(incident.zone, metric, span.from, span.to, s.scenario, span.step).map((p) => [f.time(p.t), p.v]),
    } : null,
  };
}

function weeklyFacts(lang: Lang): { facts: ReportFacts; chart: Report["chart"] } {
  const s = getState();
  const { t, pick, num } = makeI18n(lang);
  const f = makeFormat(lang, s.anchor);
  const since = s.clock - 7 * 1440;
  const recent = s.incidents.filter((i) => i.detectedAt >= since || (i.resolvedAt ?? s.clock) >= since);
  const mean = (z: (typeof ZONES)[number], m: Metric) => { const v = series(z, m, s.clock - 1440, s.clock, s.scenario, 30).map((p) => p.v); return v.reduce((a, b) => a + b, 0) / v.length; };
  const rows = energyRows("7d", s.clock, "all");
  return {
    facts: {
      kind: "weekly", lang, period: `${f.date(since)} – ${f.date(s.clock)}`, kwh: total(rows), prevKwh: previousTotal("7d", s.clock, "all"),
      opened: s.incidents.filter((i) => i.detectedAt >= since).length, closed: s.incidents.filter((i) => i.resolvedAt !== null && i.resolvedAt >= since).length, active: s.incidents.filter((i) => i.status !== "resolved").length,
      tasksDone: s.tasks.filter((x) => x.status === "done").length, tasksTotal: s.tasks.length, overdueTasks: s.tasks.filter((x) => x.status !== "done" && x.due < s.clock).length,
      zones: ZONES.map((z) => [z, pick(ZONE_INFO[z].crop), `${num(mean(z, "temperature"), 1)} °C`, `${num(mean(z, "humidity"), 1)}%`, `${num(mean(z, "co2"))} ppm`]),
      attention: s.equipment.filter((e) => e.health !== "ok").map((e) => `${pick(e.name)}: ${e.healthNote ? pick(e.healthNote) : t(`health.${e.health}`)}`),
      incidents: recent.map((i) => [i.id, i.zone, pick(i.title), t(`incident.status.${i.status}`)]),
    },
    chart: { title: t("energy.perDay"), unit: "kWh", limit: null, limitLabel: null, points: rows.map((r) => [f.day(r.t), rowTotal(r)]) },
  };
}

function energyFacts(lang: Lang): { facts: ReportFacts; chart: Report["chart"] } {
  const s = getState();
  const { t, num } = makeI18n(lang);
  const f = makeFormat(lang, s.anchor);
  const rows = energyRows("30d", s.clock, "all");
  const kwh = total(rows);
  const peak = peakDemand("30d", s.clock, "all");
  const loads = LOADS.map((l) => ({ l, v: rows.reduce((a, r) => a + r[l], 0) })).sort((a, b) => b.v - a.v);
  return {
    facts: {
      kind: "energy", lang, period: `${f.date(rows[0].t)} – ${f.date(rows[rows.length - 1].t)}`, kwh, prevKwh: previousTotal("30d", s.clock, "all"),
      peakKw: peak.kw, peakAt: f.dateTime(peak.t), limitKw: PEAK_LIMIT_KW, costYen: kwh * YEN_PER_KWH, co2Kg: kwh * KG_CO2_PER_KWH,
      largest: t(`load.${loads[0].l}`), largestShare: (loads[0].v / kwh) * 100,
      loads: loads.map((x) => [t(`load.${x.l}`), num(x.v), `${num((x.v / kwh) * 100, 1)}%`]), days: rows.map((r) => [f.date(r.t), num(rowTotal(r))]),
    },
    chart: { title: t("energy.perDay"), unit: "kWh", limit: null, limitLabel: null, points: rows.map((r) => [f.day(r.t), rowTotal(r)]) },
  };
}

/** Collects facts from the shared data and has the server write the report text. */
export async function generateReport(kind: ReportKind, lang: Lang, incidentId: string | null, by: string): Promise<Omit<Report, "id" | "createdAt">> {
  const incident = getState().incidents.find((i) => i.id === incidentId) ?? null;
  if (kind === "incident" && !incident) throw new Error("Incident report without incident");
  const { facts, chart } = kind === "incident" ? await incidentFacts(incident!, lang) : kind === "weekly" ? weeklyFacts(lang) : energyFacts(lang);
  const composed = await post<ComposedReport>("/api/ai/report", facts);
  return { kind, lang, createdBy: by, incidentId: kind === "incident" ? incidentId : null, ...composed, chart };
}
