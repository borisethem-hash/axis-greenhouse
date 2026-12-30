import {
  Bot, CalendarDays, ClipboardCheck, FileText, Gauge, Languages, LayoutDashboard, LifeBuoy, Plug, Settings, TriangleAlert, Wrench, Zap, type LucideIcon,
} from "lucide-react";
import type { Section } from "@/lib/domain/permissions";
import type { Role } from "@/lib/domain/types";

export const NAV_ICON: Record<Section, LucideIcon> = {
  dashboard: LayoutDashboard, sensors: Gauge, energy: Zap, incidents: TriangleAlert, schedule: CalendarDays, inspections: ClipboardCheck,
  assistant: Bot, translate: Languages, support: LifeBuoy, equipment: Wrench, reports: FileText, integrations: Plug, settings: Settings,
};
export const NAV_GROUPS: { id: "monitor" | "work" | "knowledge" | "manage"; sections: Section[] }[] = [
  { id: "monitor", sections: ["dashboard", "sensors", "energy"] },
  { id: "work", sections: ["incidents", "schedule", "inspections", "equipment"] },
  { id: "knowledge", sections: ["assistant", "translate", "support"] },
  { id: "manage", sections: ["reports", "integrations", "settings"] },
];
export const MOBILE_TABS: Record<Role, Section[]> = {
  manager: ["dashboard", "incidents", "schedule", "assistant"],
  technician: ["dashboard", "inspections", "schedule", "assistant"],
  support: ["dashboard", "support", "equipment", "assistant"],
  director: ["dashboard", "energy", "incidents", "reports"],
};
