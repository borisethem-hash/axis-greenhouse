import type { AppState, Incident, Role } from "./types";

export const DEMO_STEPS = ["detect", "assign", "inspect", "review", "ask", "ticket", "reply", "fix", "close", "report"] as const;
export type DemoStepId = (typeof DEMO_STEPS)[number];

export interface DemoStep {
  id: DemoStepId;
  role: Role;
  href: string;
  done: boolean;
}

/** The incident raised by the humidity scenario, if it exists. */
export function scenarioIncident(state: AppState): Incident | null {
  const { startedAt } = state.scenario;
  if (startedAt === null) return null;
  return state.incidents.find((i) => i.zone === "B3" && i.metric === "humidity" && i.detectedAt >= startedAt) ?? null;
}

/** Progress is derived from shared data, so it is always right no matter how a step was completed. */
export function demoSteps(state: AppState): DemoStep[] {
  const inc = scenarioIncident(state);
  const has = (kind: string) => inc?.timeline.some((e) => e.kind === kind) ?? false;
  const incidentHref = inc ? `/app/incidents/${inc.id}` : "/app/incidents";
  const step = (id: DemoStepId, role: Role, href: string, done: boolean): DemoStep => ({ id, role, href, done });
  return [
    step("detect", "manager", "/app", inc !== null),
    step("assign", "manager", incidentHref, has("assigned")),
    step("inspect", "technician", inc ? `/app/inspections/new?incident=${inc.id}` : "/app/inspections", has("inspected")),
    step("review", "manager", incidentHref, has("reviewed")),
    step("ask", "manager", inc ? `/app/assistant?incident=${inc.id}` : "/app/assistant", (inc?.knowledge.length ?? 0) > 0),
    step("ticket", "manager", inc ? `/app/support/new?incident=${inc.id}` : "/app/support", has("ticket")),
    step("reply", "support", inc?.ticketId ? `/app/support/${inc.ticketId}` : "/app/support", has("replied")),
    step("fix", "manager", incidentHref, has("action")),
    step("close", "manager", incidentHref, inc?.status === "resolved"),
    step("report", "manager", inc ? `/app/reports?incident=${inc.id}` : "/app/reports", state.reports.some((r) => r.incidentId !== null && r.incidentId === inc?.id)),
  ];
}
