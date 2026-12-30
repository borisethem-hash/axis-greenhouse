import type { Role } from "./types";

export const SECTIONS = [
  "dashboard", "sensors", "energy", "incidents", "schedule", "inspections",
  "assistant", "translate", "support", "equipment", "reports", "integrations", "settings",
] as const;
export type Section = (typeof SECTIONS)[number];

export const ACCESS: Record<Role, readonly Section[]> = {
  manager: SECTIONS,
  technician: ["dashboard", "sensors", "incidents", "schedule", "inspections", "assistant", "translate", "equipment", "settings"],
  support: ["dashboard", "support", "equipment", "sensors", "assistant", "translate", "settings"],
  director: ["dashboard", "energy", "incidents", "sensors", "equipment", "support", "reports", "integrations", "settings"],
};

export const sectionPath = (s: Section) => (s === "dashboard" ? "/app" : `/app/${s}`);

export function sectionFromPath(path: string): Section {
  const part = path.split("/")[2] ?? "";
  return (SECTIONS as readonly string[]).includes(part) ? (part as Section) : "dashboard";
}

export type Ability =
  | "incident.manage" | "incident.close" | "task.manage" | "task.own" | "inspection.submit" | "ticket.create"
  | "ticket.reply" | "ticket.message" | "equipment.manage" | "report.create" | "integration.manage" | "schedule.edit";

const ABILITIES: Record<Role, readonly Ability[]> = {
  manager: ["incident.manage", "incident.close", "task.manage", "task.own", "inspection.submit", "ticket.create", "ticket.message", "equipment.manage", "report.create", "integration.manage", "schedule.edit"],
  technician: ["task.own", "inspection.submit", "equipment.manage"],
  support: ["ticket.reply"],
  director: ["report.create", "integration.manage"],
};

export const can = (role: Role, ability: Ability) => ABILITIES[role].includes(ability);
