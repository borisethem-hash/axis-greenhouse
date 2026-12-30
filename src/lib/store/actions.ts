"use client";

import { post } from "@/lib/client/api";
import type { Detection } from "@/lib/domain/detection";
import { METRIC_SPEC, METRICS, RISE_MINUTES, series, ventPosition, ZONES } from "@/lib/domain/sensors";
import type {
  AppState, AuthoredText, Equipment, Incident, Inspection, KnowledgeRef, Localized, Notification, Report,
  Role, Shift, Task, TicketMessage, TimelineEntry, IntegrationLog, ChatTurn, Lang, TranslationResult,
} from "@/lib/domain/types";
import { localiseValue, withUnit } from "@/lib/i18n";
import { getState, resetState, update } from "./store";

const l = (en: string, nl: string, ja: string): Localized => ({ en, nl, ja });

const METRIC_TITLES: Record<string, { high: Localized; low: Localized }> = {
  humidity: { high: l("Humidity above limit", "Luchtvochtigheid boven grenswaarde", "湿度が上限を超過"), low: l("Humidity below limit", "Luchtvochtigheid onder grenswaarde", "湿度が下限を下回る") },
  temperature: { high: l("Temperature above limit", "Temperatuur boven grenswaarde", "温度が上限を超過"), low: l("Temperature below limit", "Temperatuur onder grenswaarde", "温度が下限を下回る") },
  co2: { high: l("CO2 above limit", "CO2 boven grenswaarde", "CO2が上限を超過"), low: l("CO2 below limit", "CO2 onder grenswaarde", "CO2が下限を下回る") },
  vpd: { high: l("Vapour pressure deficit above limit", "Dampdrukdeficit boven grenswaarde", "飽差が上限を超過"), low: l("Vapour pressure deficit below limit", "Dampdrukdeficit onder grenswaarde", "飽差が下限を下回る") },
  light: { high: l("Light above limit", "Licht boven grenswaarde", "光量が上限を超過"), low: l("Light below limit", "Licht onder grenswaarde", "光量が下限を下回る") },
  substrate: { high: l("Substrate moisture above limit", "Substraatvocht boven grenswaarde", "培地水分が上限を超過"), low: l("Substrate moisture below limit", "Substraatvocht onder grenswaarde", "培地水分が下限を下回る") },
};

const notify = (s: AppState, n: Omit<Notification, "id" | "at" | "readBy">): Notification[] =>
  [{ ...n, id: `n-${s.clock}-${s.notifications.length + 1}-${n.href}`, at: s.clock, readBy: [] }, ...s.notifications].slice(0, 40);

const patchIncident = (s: AppState, id: string, patch: Partial<Incident>, entry?: Omit<TimelineEntry, "at">): Incident[] =>
  s.incidents.map((i) => (i.id === id ? { ...i, ...patch, timeline: entry ? [...i.timeline, { ...entry, at: s.clock }] : i.timeline } : i));

/* ---------- detection ---------- */

export async function runDetection(): Promise<number> {
  const { clock, scenario } = getState();
  // VPD is derived from humidity and temperature, so it would only duplicate their alarms.
  const inputs = ZONES.flatMap((zone) => METRICS.filter((m) => m !== "vpd").map((metric) => ({
    zone, metric, points: series(zone, metric, clock - 180, clock, scenario),
  })));
  const { detections } = await post<{ detections: Detection[] }>("/api/anomalies/detect", { series: inputs });
  let created = 0;
  for (const d of detections) {
    update((s) => {
      if (s.incidents.some((i) => i.zone === d.zone && i.metric === d.metric && i.status !== "resolved")) return s;
      created++;
      const id = `INC-${s.counters.incident}`;
      const title = METRIC_TITLES[d.metric][d.direction];
      const vent = d.metric === "humidity" ? s.equipment.find((e) => e.zone === d.zone && e.model === "RV-240") : undefined;
      const pos = ventPosition(d.zone, s.clock, s.scenario);
      const deviates = vent && Math.abs(pos.actual - pos.target) > 5;
      const unit = METRIC_SPEC[d.metric].unit;
      const incident: Incident = {
        id, title, zone: d.zone, metric: d.metric, severity: d.severity, status: "open", detectedAt: s.clock,
        value: d.value, limit: d.limit, unit, confidence: d.confidence, source: "auto", assignee: null,
        equipmentId: vent?.id ?? null, inspectionId: null, ticketId: null, knowledge: [], resolvedAt: null, resolution: null,
        timeline: [{ at: s.clock, actor: "axis", kind: "detected", vars: { value: withUnit(d.value, unit), limit: withUnit(d.limit, unit) } }],
      };
      return {
        ...s,
        incidents: [incident, ...s.incidents],
        counters: { ...s.counters, incident: s.counters.incident + 1 },
        equipment: s.equipment.map((e): Equipment => (deviates && e.id === vent.id
          ? { ...e, health: "critical", healthNote: l(`Vent at ${pos.actual}% while ${pos.target}% is commanded`, `Raam op ${pos.actual}% terwijl ${pos.target}% is ingesteld`, `指令${pos.target}%に対し実開度${pos.actual}%`) }
          : e)),
        notifications: notify(s, {
          text: l(`${title.en} in zone ${d.zone}: ${withUnit(d.value, unit)}`, `${title.nl} in zone ${d.zone}: ${localiseValue(withUnit(d.value, unit), "nl")}`, `${d.zone}区画：${title.ja}（${withUnit(d.value, unit)}）`),
          href: `/app/incidents/${id}`, roles: ["manager", "technician", "director"], tone: d.severity === "critical" ? "critical" : "warning",
        }),
      };
    });
  }
  return created;
}

export async function triggerAnomaly() {
  const { scenario } = getState();
  if (scenario.startedAt === null) {
    update((s) => ({ ...s, scenario: { startedAt: s.clock, fixedAt: null }, clock: s.clock + RISE_MINUTES }));
  }
  return runDetection();
}

export const tick = (minutes: number) => update((s) => ({ ...s, clock: s.clock + minutes }));

/** Moves simulated time forward and lets the detector look at the new readings. */
export async function advance(minutes: number) {
  tick(minutes);
  return runDetection();
}

export const setLive = (live: boolean) => update((s) => ({ ...s, live }));
export const setSimulateFailure = (simulateFailure: boolean) => update((s) => ({ ...s, simulateFailure }));
export const resetDemo = () => resetState();

/* ---------- incidents ---------- */

export function assignIncident(id: string, person: string, actor: string) {
  update((prev) => {
    const s = { ...prev, clock: prev.clock + 2 };
    const inc = s.incidents.find((i) => i.id === id);
    if (!inc) return prev;
    const existing = s.tasks.find((t) => t.incidentId === id && t.status !== "done");
    const task: Task = existing
      ? { ...existing, assignee: person }
      : {
          id: `W-${s.counters.task}`, kind: "inspection", zone: inc.zone, assignee: person, due: s.clock + 30, status: "todo", priority: "high", incidentId: id, equipmentId: inc.equipmentId,
          title: l(`Inspect zone ${inc.zone}: ${inc.title.en}`, `Inspectie zone ${inc.zone}: ${inc.title.nl}`, `${inc.zone}区画の点検：${inc.title.ja}`),
        };
    return {
      ...s,
      incidents: patchIncident(s, id, { assignee: person, status: inc.status === "open" ? "assigned" : inc.status }, { actor, kind: "assigned", vars: { person } }),
      tasks: existing ? s.tasks.map((t) => (t.id === task.id ? task : t)) : [task, ...s.tasks],
      counters: existing ? s.counters : { ...s.counters, task: s.counters.task + 1 },
      notifications: notify(s, {
        text: l(`New inspection in zone ${inc.zone} (${id})`, `Nieuwe inspectie in zone ${inc.zone} (${id})`, `${inc.zone}区画の新しい点検（${id}）`),
        href: `/app/inspections/new?incident=${id}`, roles: ["technician"], tone: "warning",
      }),
    };
  });
}

export function submitInspection(input: Omit<Inspection, "id" | "at" | "reviewed">): string {
  const id = `R-${getState().counters.inspection}`;
  update((prev) => {
    const s = { ...prev, clock: prev.clock + 12 };
    const inc = s.incidents.find((i) => i.id === input.incidentId);
    const report: Inspection = { ...input, id, at: s.clock, reviewed: false };
    const advanceStatus = inc && (inc.status === "open" || inc.status === "assigned");
    return {
      ...s,
      inspections: [report, ...s.inspections],
      counters: { ...s.counters, inspection: s.counters.inspection + 1 },
      tasks: s.tasks.map((t) => (t.id === input.taskId || (inc && t.incidentId === inc.id && t.kind === "inspection") ? { ...t, status: "done" as const } : t)),
      incidents: inc
        ? patchIncident(s, inc.id, { inspectionId: id, status: advanceStatus ? "inspected" : inc.status }, { actor: input.by, kind: "inspected", vars: { report: id }, note: input.observation })
        : s.incidents,
      notifications: notify(s, {
        text: l(`Inspection ${id} submitted for zone ${input.zone}`, `Inspectie ${id} ingediend voor zone ${input.zone}`, `${input.zone}区画の点検報告${id}が提出されました`),
        href: inc ? `/app/incidents/${inc.id}` : "/app/inspections", roles: ["manager"], tone: "info",
      }),
    };
  });
  return id;
}

export function reviewInspection(inspectionId: string, actor: string) {
  update((s) => {
    const r = s.inspections.find((x) => x.id === inspectionId);
    if (!r || r.reviewed) return s;
    const inc = s.incidents.find((i) => i.id === r.incidentId);
    return {
      ...s,
      inspections: s.inspections.map((x) => (x.id === inspectionId ? { ...x, reviewed: true } : x)),
      incidents: inc
        ? patchIncident(s, inc.id, { status: inc.status === "inspected" ? "reviewed" : inc.status }, { actor, kind: "reviewed", vars: { report: inspectionId } })
        : s.incidents,
    };
  });
}

export function attachKnowledge(incidentId: string, ref: KnowledgeRef, actor: string) {
  update((s) => {
    const inc = s.incidents.find((i) => i.id === incidentId);
    if (!inc || inc.knowledge.some((k) => k.sectionId === ref.sectionId)) return s;
    return { ...s, incidents: patchIncident(s, incidentId, { knowledge: [...inc.knowledge, ref] }, { actor, kind: "knowledge", vars: { section: ref.sectionId } }) };
  });
}

export function addNote(incidentId: string, actor: string, note: AuthoredText) {
  update((s) => ({ ...s, incidents: patchIncident(s, incidentId, {}, { actor, kind: "note", note }) }));
}

/** Records the repair. In the scenario this also lets humidity recover. */
export function applyFix(incidentId: string, actor: string) {
  update((prev) => {
    const s = { ...prev, clock: prev.clock + 10 };
    const inc = s.incidents.find((i) => i.id === incidentId);
    if (!inc) return prev;
    const isScenario = s.scenario.startedAt !== null && s.scenario.fixedAt === null && inc.zone === "B3" && inc.metric === "humidity";
    return {
      ...s,
      scenario: isScenario ? { ...s.scenario, fixedAt: s.clock } : s.scenario,
      incidents: patchIncident(s, incidentId, { status: "monitoring" }, { actor, kind: "action" }),
      equipment: s.equipment.map((e): Equipment => (e.id === inc.equipmentId
        ? {
            ...e, health: "ok", healthNote: null,
            history: [{ at: s.clock, by: inc.assignee ?? actor, summary: l(`Corrective action for ${incidentId}: limit switch reset, position recalibrated`, `Herstelactie voor ${incidentId}: eindschakelaar gereset, raamstand gekalibreerd`, `${incidentId}の是正処置：リミットスイッチをリセットし開度を再校正`) }, ...e.history],
          }
        : e)),
    };
  });
}

export function closeIncident(id: string, actor: string, resolution: AuthoredText, verified: Record<string, string | number> | null) {
  update((s) => {
    const inc = s.incidents.find((i) => i.id === id);
    if (!inc || inc.status === "resolved") return s;
    const timeline: TimelineEntry[] = [
      ...inc.timeline,
      ...(verified ? [{ at: s.clock, actor, kind: "verified" as const, vars: verified }] : []),
      { at: s.clock, actor, kind: "resolved" as const, note: resolution },
    ];
    return {
      ...s,
      incidents: s.incidents.map((i) => (i.id === id ? { ...i, status: "resolved" as const, resolvedAt: s.clock, resolution, timeline } : i)),
      tasks: s.tasks.map((t) => (t.incidentId === id ? { ...t, status: "done" as const } : t)),
      tickets: s.tickets.map((t) => (t.incidentId === id ? { ...t, status: "closed" as const } : t)),
      notifications: notify(s, {
        text: l(`Incident ${id} resolved`, `Incident ${id} opgelost`, `インシデント${id}が解決しました`),
        href: `/app/incidents/${id}`, roles: ["director", "support", "technician"], tone: "ok",
      }),
    };
  });
}

/* ---------- tickets ---------- */

export interface NewTicket {
  subject: Localized;
  equipmentId: string;
  incidentId: string | null;
  priority: "urgent" | "normal" | "low";
  evidence: { label: Localized; value: string }[];
  body: AuthoredText;
  translation: AuthoredText;
  by: string;
}

export function createTicket(input: NewTicket): string {
  const id = `T-${getState().counters.ticket}`;
  update((prev) => {
    const s = { ...prev, clock: prev.clock + 3 };
    const message: TicketMessage = { id: "m1", at: s.clock, by: input.by, body: input.body, translation: input.translation };
    return {
      ...s,
      counters: { ...s.counters, ticket: s.counters.ticket + 1 },
      tickets: [{ id, subject: input.subject, equipmentId: input.equipmentId, incidentId: input.incidentId, priority: input.priority, evidence: input.evidence, status: "new", createdAt: s.clock, messages: [message] }, ...s.tickets],
      incidents: input.incidentId ? patchIncident(s, input.incidentId, { ticketId: id, status: "escalated" }, { actor: input.by, kind: "ticket", vars: { ticket: id } }) : s.incidents,
      notifications: notify(s, {
        text: l(`New support ticket ${id} from Aoba Glasshouse`, `Nieuw supportticket ${id} van Aoba Glasshouse`, `Aoba Glasshouseから新しいチケット${id}`),
        href: `/app/support/${id}`, roles: ["support"], tone: input.priority === "urgent" ? "critical" : "info",
      }),
    };
  });
  return id;
}

export function addTicketMessage(ticketId: string, by: string, body: AuthoredText, translation: AuthoredText | null, fromSupport: boolean) {
  update((prev) => {
    const s = { ...prev, clock: prev.clock + (fromSupport ? 15 : 2) };
    const ticket = s.tickets.find((t) => t.id === ticketId);
    if (!ticket) return prev;
    return {
      ...s,
      tickets: s.tickets.map((t) => (t.id === ticketId
        ? { ...t, status: fromSupport ? "answered" as const : "new" as const, messages: [...t.messages, { id: `m${t.messages.length + 1}`, at: s.clock, by, body, translation }] }
        : t)),
      incidents: ticket.incidentId && fromSupport
        ? patchIncident(s, ticket.incidentId, {}, { actor: by, kind: "replied", vars: { ticket: ticketId }, note: body })
        : s.incidents,
      notifications: notify(s, fromSupport
        ? { text: l(`Westkas Techniek answered ticket ${ticketId}`, `Westkas Techniek heeft ticket ${ticketId} beantwoord`, `Westkas Techniekがチケット${ticketId}に回答しました`), href: `/app/support/${ticketId}`, roles: ["manager"], tone: "info" }
        : { text: l(`New message in ticket ${ticketId}`, `Nieuw bericht in ticket ${ticketId}`, `チケット${ticketId}に新しいメッセージ`), href: `/app/support/${ticketId}`, roles: ["support"], tone: "info" }),
    };
  });
}

export const closeTicket = (id: string) =>
  update((s) => ({ ...s, tickets: s.tickets.map((t) => (t.id === id ? { ...t, status: "closed" as const } : t)) }));

/* ---------- tasks, shifts, equipment ---------- */

export function saveTask(task: Omit<Task, "id"> & { id?: string }): string {
  const id = task.id ?? `W-${getState().counters.task}`;
  update((s) => ({
    ...s,
    tasks: task.id ? s.tasks.map((t) => (t.id === id ? { ...task, id } : t)) : [{ ...task, id }, ...s.tasks],
    counters: task.id ? s.counters : { ...s.counters, task: s.counters.task + 1 },
  }));
  return id;
}
export const deleteTask = (id: string) => update((s) => ({ ...s, tasks: s.tasks.filter((t) => t.id !== id) }));
export const patchTask = (id: string, patch: Partial<Task>) =>
  update((s) => ({ ...s, tasks: s.tasks.map((t) => (t.id === id ? { ...t, ...patch } : t)) }));

export const setShift = (person: string, day: number, shift: Shift) =>
  update((s) => ({ ...s, shifts: { ...s.shifts, [person]: s.shifts[person].map((x, i) => (i === day ? shift : x)) } }));

export function completeService(equipmentId: string, actor: string, note: AuthoredText | null) {
  update((s) => ({
    ...s,
    tasks: s.tasks.map((t) => (t.equipmentId === equipmentId && t.kind === "maintenance" ? { ...t, status: "done" as const } : t)),
    equipment: s.equipment.map((e) => (e.id === equipmentId
      ? {
          ...e, health: "ok" as const, healthNote: null, nextService: s.clock + e.serviceIntervalDays * 1440,
          history: [{ at: s.clock, by: actor, summary: l("Scheduled service completed", "Gepland onderhoud uitgevoerd", "定期点検を実施"), ...(note ? { note } : {}) }, ...e.history],
        }
      : e)),
  }));
}

/* ---------- reports, chat, translation, integrations, notifications ---------- */

export function addReport(report: Omit<Report, "id" | "createdAt">): string {
  const n = getState().counters.report;
  const id = `RPT-${String(n).padStart(3, "0")}`;
  update((s) => ({ ...s, reports: [{ ...report, id, createdAt: s.clock }, ...s.reports], counters: { ...s.counters, report: n + 1 } }));
  return id;
}
export const deleteReport = (id: string) => update((s) => ({ ...s, reports: s.reports.filter((r) => r.id !== id) }));

export const addChatTurn = (turn: ChatTurn) => update((s) => ({ ...s, chat: [...s.chat, turn].slice(-20) }));
export const clearChat = () => update((s) => ({ ...s, chat: [] }));

export const translationKey = (from: Lang, to: Lang, text: string) => `${from}>${to}:${text}`;

const pending = new Map<string, Promise<string>>();

/** Translates once per text and language pair; the result is stored with the shared data. */
export function ensureTranslation(source: AuthoredText, to: Lang): Promise<string> {
  if (source.lang === to) return Promise.resolve(source.text);
  const key = translationKey(source.lang, to, source.text);
  const known = getState().translations[key];
  if (known !== undefined) return Promise.resolve(known);
  const running = pending.get(key);
  if (running) return running;
  const job = post<TranslationResult>("/api/ai/translate", { text: source.text, from: source.lang, to })
    .then((r) => {
      update((s) => ({ ...s, translations: { ...s.translations, [key]: r.text } }));
      return r.text;
    })
    .finally(() => pending.delete(key));
  pending.set(key, job);
  return job;
}

export const toggleIntegration = (id: string, connected: boolean) =>
  update((s) => ({ ...s, integrations: { ...s.integrations, [id]: { connected, lastSync: connected ? s.clock : s.integrations[id]?.lastSync ?? null } } }));

/** Runs the simulated handshake and records what would have been exchanged. */
export async function testIntegration(id: string, reference: string | null) {
  const start = performance.now();
  const r = await post<{ event: string; direction: "in" | "out"; status: number; payload: unknown }>("/api/integrations/test", { id, reference });
  const entry: Omit<IntegrationLog, "id" | "at"> = {
    integration: id, direction: r.direction, event: r.event, status: r.status,
    durationMs: Math.round(performance.now() - start), payload: JSON.stringify(r.payload, null, 2),
  };
  update((s) => ({
    ...s,
    integrations: { ...s.integrations, [id]: { ...s.integrations[id], lastSync: s.clock } },
    integrationLog: [{ ...entry, id: `x-${s.clock}-${s.integrationLog.length + 1}-${id}`, at: s.clock }, ...s.integrationLog].slice(0, 30),
  }));
}

export const markRead = (role: Role, ids: string[]) =>
  update((s) => ({ ...s, notifications: s.notifications.map((n) => (ids.includes(n.id) && !n.readBy.includes(role) ? { ...n, readBy: [...n.readBy, role] } : n)) }));

