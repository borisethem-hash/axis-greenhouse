export type Lang = "en" | "nl" | "ja";
export const LANGS: readonly Lang[] = ["en", "nl", "ja"];

/** Text authored by the system, available in every supported language. */
export type Localized = Record<Lang, string>;

/** Text authored by a person: one original language, translated on demand. */
export interface AuthoredText {
  lang: Lang;
  text: string;
}

export type Role = "manager" | "technician" | "support" | "director";

export type ZoneId = "A1" | "A2" | "A3" | "B1" | "B2" | "B3";
export type Metric = "humidity" | "temperature" | "co2" | "vpd" | "light" | "substrate";
export type Health = "ok" | "warning" | "critical";

/** Simulated minutes relative to the demo anchor (16:10 in Sendai on the day of the reset). */
export type Minute = number;

export interface Scenario {
  /** Minute at which humidity in zone B3 starts to climb. */
  startedAt: Minute | null;
  /** Minute at which the corrective action was carried out. */
  fixedAt: Minute | null;
}

export type IncidentStatus = "open" | "assigned" | "inspected" | "reviewed" | "escalated" | "monitoring" | "resolved";
export type Severity = "critical" | "warning" | "info";

export interface TimelineEntry {
  at: Minute;
  actor: string;
  kind:
    | "detected" | "assigned" | "inspected" | "reviewed" | "knowledge" | "ticket"
    | "replied" | "action" | "verified" | "resolved" | "note";
  vars?: Record<string, string | number>;
  note?: AuthoredText;
}

export interface KnowledgeRef {
  sectionId: string;
  docTitle: Localized;
  sectionTitle: Localized;
}

export interface Incident {
  id: string;
  title: Localized;
  zone: ZoneId;
  metric: Metric | "energy" | "equipment";
  severity: Severity;
  status: IncidentStatus;
  detectedAt: Minute;
  value: number;
  limit: number;
  unit: string;
  confidence: number;
  source: "auto" | "manual";
  assignee: string | null;
  equipmentId: string | null;
  inspectionId: string | null;
  ticketId: string | null;
  knowledge: KnowledgeRef[];
  resolvedAt: Minute | null;
  resolution: AuthoredText | null;
  timeline: TimelineEntry[];
}

export type TaskStatus = "todo" | "doing" | "done";
export type TaskKind = "inspection" | "maintenance" | "crop" | "cleaning";

export interface Task {
  id: string;
  title: Localized;
  kind: TaskKind;
  zone: ZoneId | null;
  assignee: string | null;
  due: Minute;
  status: TaskStatus;
  priority: "high" | "normal" | "low";
  incidentId: string | null;
  equipmentId: string | null;
}

export type CheckResult = "ok" | "attention" | "fail";

export interface Inspection {
  id: string;
  at: Minute;
  by: string;
  zone: ZoneId;
  incidentId: string | null;
  taskId: string | null;
  checks: Record<string, CheckResult>;
  ventPosition: number | null;
  observation: AuthoredText;
  photo: string | null;
  reviewed: boolean;
}

export type TicketStatus = "new" | "answered" | "closed";

export interface TicketMessage {
  id: string;
  at: Minute;
  by: string;
  body: AuthoredText;
  /** Translation approved by the sender; other languages are produced on demand. */
  translation: AuthoredText | null;
}

export interface Ticket {
  id: string;
  subject: Localized;
  equipmentId: string;
  incidentId: string | null;
  priority: "urgent" | "normal" | "low";
  status: TicketStatus;
  createdAt: Minute;
  evidence: { label: Localized; value: string }[];
  messages: TicketMessage[];
}

export type EquipmentCategory = "ventilation" | "climate" | "irrigation" | "lighting" | "sensing" | "energy";

export interface MaintenanceRecord {
  at: Minute;
  by: string;
  summary: Localized;
  note?: AuthoredText;
}

export interface Equipment {
  id: string;
  name: Localized;
  model: string;
  category: EquipmentCategory;
  zone: ZoneId | null;
  health: Health;
  healthNote: Localized | null;
  installed: string;
  runtimeHours: number;
  serviceIntervalDays: number;
  nextService: Minute;
  history: MaintenanceRecord[];
}

export type Shift = "early" | "day" | "late" | "off";

export interface Person {
  id: string;
  name: string;
  nameJa: string;
  title: Localized;
  initials: string;
  lang: Lang;
  role: Role | null;
}

export type ReportKind = "incident" | "weekly" | "energy";

export interface ReportSection {
  heading: string;
  paragraphs: string[];
  bullets?: string[];
  table?: { columns: string[]; rows: string[][] };
}

export interface Report {
  id: string;
  kind: ReportKind;
  lang: Lang;
  createdAt: Minute;
  createdBy: string;
  incidentId: string | null;
  title: string;
  subtitle: string;
  sections: ReportSection[];
  chart: { title: string; unit: string; limit: number | null; limitLabel: string | null; points: [string, number][] } | null;
}

export interface AssistantAnswer {
  matched: boolean;
  summary: string;
  steps: string[];
  citations: { sectionId: string; docTitle: Localized; sectionTitle: Localized; excerpt: string; score: number }[];
  followUps: string[];
}

export interface ChatTurn {
  id: string;
  question: string;
  lang: Lang;
  answer: AssistantAnswer;
}

export interface TranslationSegment {
  source: string;
  target: string;
  matched: boolean;
}

export interface TranslationResult {
  from: Lang;
  to: Lang;
  text: string;
  segments: TranslationSegment[];
  confidence: number;
  glossary: { source: string; target: string }[];
}

export interface IntegrationState {
  connected: boolean;
  lastSync: Minute | null;
}

export interface IntegrationLog {
  id: string;
  at: Minute;
  integration: string;
  direction: "in" | "out";
  event: string;
  status: number;
  durationMs: number;
  payload: string;
}

export interface Notification {
  id: string;
  at: Minute;
  text: Localized;
  href: string;
  roles: Role[];
  tone: Health | "info";
  readBy: Role[];
}

export interface AppState {
  version: number;
  /** Epoch milliseconds of simulated minute 0. */
  anchor: number;
  clock: Minute;
  live: boolean;
  simulateFailure: boolean;
  scenario: Scenario;
  incidents: Incident[];
  tasks: Task[];
  inspections: Inspection[];
  tickets: Ticket[];
  equipment: Equipment[];
  /** Person id → seven shifts, Monday first. */
  shifts: Record<string, Shift[]>;
  reports: Report[];
  chat: ChatTurn[];
  translations: Record<string, string>;
  integrations: Record<string, IntegrationState>;
  integrationLog: IntegrationLog[];
  notifications: Notification[];
  counters: { incident: number; task: number; inspection: number; ticket: number; report: number };
}
