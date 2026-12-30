"use client";

import { Tag, type Tone } from "@/components/ui";
import type { Incident, IncidentStatus, Severity, TicketStatus } from "@/lib/domain/types";
import { useI18n } from "@/lib/store/prefs";

const STATUS_TONE: Record<IncidentStatus, Tone> = { open: "critical", assigned: "warning", inspected: "warning", reviewed: "warning", escalated: "warning", monitoring: "info", resolved: "ok" };
export function IncidentStatusTag({ status }: { status: IncidentStatus }) {
  const { t } = useI18n();
  return <Tag tone={STATUS_TONE[status]}>{t(`incident.status.${status}`)}</Tag>;
}
export function SeverityTag({ severity }: { severity: Severity }) {
  const { t } = useI18n();
  return <Tag tone={severity === "critical" ? "critical" : severity === "warning" ? "warning" : "info"}>{t(`severity.${severity}`)}</Tag>;
}
export function TicketStatusTag({ status }: { status: TicketStatus }) {
  const { t } = useI18n();
  return <Tag tone={status === "new" ? "warning" : status === "answered" ? "info" : "ok"}>{t(`ticket.status.${status}`)}</Tag>;
}
export const activeIncidents = (list: Incident[]) => list.filter((i) => i.status !== "resolved");
