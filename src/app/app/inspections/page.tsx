"use client";

import { ClipboardCheck, Plus } from "lucide-react";
import Link from "next/link";
import { useFormat, useMe, usePersonName } from "@/components/app/hooks";
import { TranslatedText } from "@/components/app/TranslatedText";
import { Button, EmptyState, LinkButton, PageHeader, Panel, Tag } from "@/components/ui";
import { toast } from "@/components/ui/toast";
import { can } from "@/lib/domain/permissions";
import { INSPECTION_CHECKS } from "@/lib/domain/seed";
import { reviewInspection } from "@/lib/store/actions";
import { useI18n, useRole } from "@/lib/store/prefs";
import { useAppState } from "@/lib/store/store";

export default function InspectionsPage() {
  const { t, pick } = useI18n();
  const { inspections, tasks, incidents } = useAppState();
  const role = useRole();
  const me = useMe();
  const fmt = useFormat();
  const name = usePersonName();
  const due = tasks.filter((x) => x.kind === "inspection" && x.status !== "done" && (role !== "technician" || x.assignee === me.id));
  return (
    <>
      <PageHeader title={t("nav.inspections")} lead={t("inspection.lead")} actions={<LinkButton href="/app/inspections/new" icon={Plus}>{t("inspection.new")}</LinkButton>} />
      <div className="grid items-start gap-5 lg:grid-cols-[1fr_1.6fr]">
        <Panel flush title={t("inspection.due")}>
          {due.length === 0 ? <EmptyState icon={ClipboardCheck} title={t("inspection.noneDue")} /> : (
            <ul className="divide-y divide-line border-t border-line">{due.map((x) => (
              <li key={x.id} className="flex flex-wrap items-center gap-3 px-5 py-3">
                <div className="min-w-44 flex-1"><p className="font-medium">{pick(x.title)}</p><p className="text-sm text-mute">{name(x.assignee)}, {fmt.dateTime(x.due)}</p></div>
                <LinkButton small href={`/app/inspections/new?${x.incidentId ? `incident=${x.incidentId}` : `task=${x.id}`}`}>{t("inspection.start")}</LinkButton>
              </li>))}</ul>
          )}
        </Panel>
        <Panel flush title={t("inspection.reports")}>
          <ul className="divide-y divide-line border-t border-line">{inspections.map((r) => (
            <li key={r.id} className="px-5 py-4">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm text-mute"><span className="font-medium text-ink">{r.id}, {t("common.zone").toLowerCase()} {r.zone}</span>, {name(r.by)}, {fmt.dateTime(r.at)}</p>
                <Tag tone={r.reviewed ? "ok" : "warning"}>{t(r.reviewed ? "inspection.reviewed" : "inspection.toReview")}</Tag>
              </div>
              <TranslatedText source={r.observation} />
              <p className="mt-2 flex flex-wrap gap-1.5">{INSPECTION_CHECKS.filter((c) => r.checks[c.id] !== "ok").map((c) => <Tag key={c.id} tone={r.checks[c.id] === "fail" ? "critical" : "warning"}>{pick(c.label)}: {t(`check.${r.checks[c.id]}`)}</Tag>)}</p>
              <div className="mt-3 flex flex-wrap items-center gap-3">
                {r.incidentId && incidents.some((i) => i.id === r.incidentId) && <Link href={`/app/incidents/${r.incidentId}`} className="text-sm font-medium text-teal hover:underline">{t("dash.openIncident", { id: r.incidentId })}</Link>}
                {!r.reviewed && can(role, "incident.manage") && <Button small onClick={() => { reviewInspection(r.id, me.id); toast(t("incident.reviewedToast")); }}>{t("incident.review")}</Button>}
              </div>
            </li>))}</ul>
        </Panel>
      </div>
    </>
  );
}
