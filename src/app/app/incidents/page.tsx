"use client";

import { Download, SearchX } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useFormat, usePersonName } from "@/components/app/hooks";
import { IncidentStatusTag, SeverityTag } from "@/components/app/IncidentBits";
import { Button, EmptyState, PageHeader, Panel, Segmented, Table, Td, Th } from "@/components/ui";
import { toast } from "@/components/ui/toast";
import { saveCsv } from "@/lib/client/download";
import { ZONES } from "@/lib/domain/sensors";
import { withUnit } from "@/lib/i18n";
import { useI18n } from "@/lib/store/prefs";
import { useAppState } from "@/lib/store/store";
import Link from "next/link";

export default function IncidentsPage() {
  const { t, pick, num } = useI18n();
  const { incidents } = useAppState();
  const fmt = useFormat();
  const name = usePersonName();
  const router = useRouter();
  const [state, setState] = useState<"all" | "active" | "resolved">("all");
  const [zone, setZone] = useState("all");
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();
  const list = incidents.filter((i) =>
    (state === "all" || (state === "resolved") === (i.status === "resolved")) && (zone === "all" || i.zone === zone)
    && (!q || `${i.id} ${Object.values(i.title).join(" ")} ${i.zone}`.toLowerCase().includes(q)));
  const reset = () => { setState("all"); setZone("all"); setQuery(""); };

  return (
    <>
      <PageHeader title={t("nav.incidents")} lead={t("incidents.lead")} actions={
        <Button variant="secondary" icon={Download} disabled={!list.length} onClick={() => {
          saveCsv("axis-incidents.csv", ["id", "title", "zone", "severity", "status", "detected (Sendai)", "value", "limit", "unit", "assignee", "resolved (Sendai)", "source"],
            list.map((i) => [i.id, pick(i.title), i.zone, i.severity, i.status, fmt.dateTime(i.detectedAt), i.value, i.limit, i.unit, name(i.assignee), i.resolvedAt === null ? "" : fmt.dateTime(i.resolvedAt), "simulated"]));
          toast(t("common.exported"));
        }}>{t("common.exportCsv")}</Button>} />
      <div className="mb-5 flex flex-wrap gap-3">
        <Segmented label={t("common.status")} value={state} onChange={setState} options={[{ value: "all", label: t("common.all") }, { value: "active", label: t("incidents.active") }, { value: "resolved", label: t("incident.status.resolved") }]} />
        <select aria-label={t("common.zone")} value={zone} onChange={(e) => setZone(e.target.value)} className="field w-auto"><option value="all">{t("energy.allZones")}</option>{ZONES.map((z) => <option key={z}>{z}</option>)}</select>
        <input type="search" aria-label={t("common.search")} placeholder={t("incidents.search")} value={query} onChange={(e) => setQuery(e.target.value)} className="field w-full sm:w-72" />
      </div>
      <Panel flush>
        {list.length === 0 ? <EmptyState icon={SearchX} title={t("common.noResults")} text={t("common.noResultsText")} action={<Button variant="secondary" onClick={reset}>{t("common.clearFilters")}</Button>} /> : (
          <Table head={<><Th>{t("incidents.incident")}</Th><Th>{t("common.zone")}</Th><Th right>{t("sensors.value")}</Th><Th>{t("incidents.severity")}</Th><Th>{t("common.status")}</Th><Th>{t("incidents.assignee")}</Th><Th>{t("incidents.detected")}</Th></>}>
            {list.map((i) => (
              <tr key={i.id} onClick={() => router.push(`/app/incidents/${i.id}`)} className="cursor-pointer hover:bg-paper">
                <Td className="min-w-56"><Link href={`/app/incidents/${i.id}`} onClick={(e) => e.stopPropagation()} className="font-medium hover:underline">{pick(i.title)}</Link><span className="block text-mute">{i.id}</span></Td>
                <Td>{i.zone}</Td><Td right className="whitespace-nowrap">{withUnit(num(i.value, i.value % 1 ? 1 : 0), i.unit)}</Td><Td><SeverityTag severity={i.severity} /></Td><Td><IncidentStatusTag status={i.status} /></Td>
                <Td className="whitespace-nowrap">{name(i.assignee)}</Td><Td className="whitespace-nowrap">{fmt.dateTime(i.detectedAt)}</Td>
              </tr>
            ))}
          </Table>
        )}
      </Panel>
    </>
  );
}
