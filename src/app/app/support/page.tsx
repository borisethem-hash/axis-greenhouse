"use client";

import { Inbox, Plus } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useFormat, usePersonName } from "@/components/app/hooks";
import { TicketStatusTag } from "@/components/app/IncidentBits";
import { EmptyState, LinkButton, PageHeader, Panel, Segmented, Tag } from "@/components/ui";
import { can } from "@/lib/domain/permissions";
import { SITE } from "@/lib/domain/seed";
import { useI18n, useRole } from "@/lib/store/prefs";
import { useAppState } from "@/lib/store/store";

export default function SupportPage() {
  const { t, pick, num } = useI18n();
  const role = useRole();
  const { tickets, equipment } = useAppState();
  const fmt = useFormat();
  const name = usePersonName();
  const [filter, setFilter] = useState<"all" | "new" | "answered" | "closed">("all");
  const list = tickets.filter((x) => filter === "all" || x.status === filter);
  return (
    <>
      <PageHeader title={t("nav.support")} lead={t(role === "support" ? "support.leadSupport" : "support.lead", { supplier: SITE.supplier })} actions={can(role, "ticket.create") && <LinkButton href="/app/support/new" icon={Plus}>{t("support.new")}</LinkButton>} />
      <div className="mb-5"><Segmented label={t("common.status")} value={filter} onChange={setFilter} options={[{ value: "all", label: t("common.all") }, ...(["new", "answered", "closed"] as const).map((s) => ({ value: s, label: t(`ticket.status.${s}`) }))]} /></div>
      <Panel flush>
        {list.length === 0 ? <EmptyState icon={Inbox} title={t("support.empty")} /> : (
          <ul className="divide-y divide-line">{list.map((x) => {
            const last = x.messages[x.messages.length - 1];
            return (
              <li key={x.id}><Link href={`/app/support/${x.id}`} className="grid gap-x-6 gap-y-2 px-5 py-4 hover:bg-paper md:grid-cols-[1fr_auto]">
                <span><span className="block text-lg font-medium">{pick(x.subject)}</span><span className="text-sm text-mute">{x.id}, {equipment.find((e) => e.id === x.equipmentId)?.model}, {t("support.count", { n: num(x.messages.length) })}, {t("support.last", { name: name(last.by), time: fmt.dateTime(last.at) })}</span></span>
                <span className="flex items-center gap-2">{x.priority === "urgent" && <Tag tone="critical">{t("ticket.priority.urgent")}</Tag>}<TicketStatusTag status={x.status} /></span>
              </Link></li>
            );
          })}</ul>
        )}
      </Panel>
    </>
  );
}
