"use client";

import clsx from "clsx";
import { Activity, ArrowRight, CheckCircle2, ClipboardList, FastForward, Inbox, TriangleAlert } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { DemoTarget } from "@/components/app/DemoTarget";
import { useFormat, useMe, usePersonName } from "@/components/app/hooks";
import { activeIncidents, IncidentStatusTag, TicketStatusTag } from "@/components/app/IncidentBits";
import { Sparkline } from "@/components/charts/LineChart";
import { GreenhouseMap } from "@/components/greenhouse/GreenhouseMap";
import { Button, EmptyState, LinkButton, Panel, Segmented, SimulatedTag, Tag, useErrorText } from "@/components/ui";
import { toast } from "@/components/ui/toast";
import { energyRows, PEAK_LIMIT_KW, peakDemand, previousTotal, total } from "@/lib/domain/energy";
import { METRIC_SPEC, metricHealth, METRICS, reading, series, ventPosition, ZONES } from "@/lib/domain/sensors";
import { ZONE_INFO } from "@/lib/domain/seed";
import type { Metric, ZoneId } from "@/lib/domain/types";
import { withUnit } from "@/lib/i18n";
import { triggerAnomaly } from "@/lib/store/actions";
import { useI18n, useRole } from "@/lib/store/prefs";
import { useAppState } from "@/lib/store/store";

function Condition() {
  const { t, pick, num } = useI18n();
  const state = useAppState();
  const role = useRole();
  const errorText = useErrorText();
  const [busy, setBusy] = useState(false);
  const active = activeIncidents(state.incidents);
  const top = active.find((i) => i.severity === "critical") ?? active[0];
  const now = top && top.metric in METRIC_SPEC ? reading(top.zone, top.metric as Metric, state.clock, state.scenario) : null;
  const calming = top?.status === "monitoring";
  const run = async () => {
    setBusy(true);
    try {
      await triggerAnomaly();
    } catch (e) {
      toast(errorText(e), "error");
    } finally {
      setBusy(false);
    }
  };
  const Icon = top ? TriangleAlert : CheckCircle2;
  return (
    <section data-testid="condition" className={clsx("mb-5 flex flex-wrap items-center gap-x-6 gap-y-4 rounded-lg px-5 py-5 sm:px-7", top ? (calming ? "bg-warning-soft" : "bg-critical text-white") : "bg-teal-soft")}>
      <Icon size={38} strokeWidth={1.6} className={clsx("shrink-0", !top && "text-teal", calming && "text-warning")} />
      <div className="min-w-60 flex-1">
        <h1 className="text-[22px] font-semibold sm:text-[28px]">{top ? t("dash.alert", { zone: top.zone, title: pick(top.title) }) : t("dash.allGood")}</h1>
        <p className={clsx("mt-0.5", top && !calming ? "text-white/90" : "text-mute")}>
          {top && now !== null
            ? t(calming ? "dash.alertMonitoring" : "dash.alertText", { value: withUnit(num(now, METRIC_SPEC[top.metric as Metric].digits), top.unit), limit: withUnit(num(top.limit), top.unit) })
            : t("dash.allGoodText", { zones: ZONES.length, sensors: ZONES.length * METRICS.length })}
        </p>
      </div>
      {top
        ? <LinkButton href={`/app/incidents/${top.id}`} variant="secondary" icon={ArrowRight} className="border-transparent">{t("dash.openIncident", { id: top.id })}</LinkButton>
        : role === "manager" && state.scenario.startedAt === null && <Button variant="secondary" icon={FastForward} loading={busy} onClick={run} data-testid="trigger">{t("dash.trigger")}</Button>}
    </section>
  );
}

function ZonePanel({ zone }: { zone: ZoneId }) {
  const { t, pick, num } = useI18n();
  const { clock, scenario } = useAppState();
  const vent = ventPosition(zone, clock, scenario);
  const deviates = Math.abs(vent.actual - vent.target) > 5;
  return (
    <div className="flex h-full flex-col">
      <div className="border-b border-line px-5 pt-4 pb-3">
        <h2 className="text-[17px] font-semibold">{t("common.zone")} {zone}</h2>
        <p className="text-sm text-mute">{pick(ZONE_INFO[zone].crop)}, {num(ZONE_INFO[zone].area)} m²</p>
      </div>
      <ul className="flex-1 divide-y divide-line px-5">
        {METRICS.map((m) => {
          const spec = METRIC_SPEC[m];
          const v = reading(zone, m, clock, scenario);
          const h = metricHealth(m, v);
          return (
            <li key={m}>
              <Link href={`/app/sensors?zone=${zone}&metric=${m}`} className="grid min-h-13 grid-cols-[1fr_72px_auto] items-center gap-3 py-1.5 hover:bg-paper">
                <span className="text-sm leading-tight">{t(`metric.${m}`)}</span>
                <Sparkline className="h-7 w-full" points={series(zone, m, clock - 360, clock, scenario, 20).map((p) => p.v)} tone={h === "ok" ? "ok" : "bad"} />
                <span className={clsx("min-w-24 text-right text-sm tabular-nums", h === "ok" ? "" : "font-semibold text-critical")}><span className="text-[17px] font-semibold">{num(v, spec.digits)}</span>{spec.unit === "%" ? "%" : ` ${spec.unit}`}</span>
              </Link>
            </li>
          );
        })}
        <li className="flex min-h-13 items-center justify-between gap-3 py-1.5 text-sm">
          <span>{t("dash.vent")}</span>
          <span className={clsx("tabular-nums", deviates && "font-semibold text-critical")}><span className="text-[17px] font-semibold">{vent.actual}%</span>{deviates && <> ({t("dash.ventTarget", { value: vent.target })})</>}</span>
        </li>
      </ul>
    </div>
  );
}

function Figures() {
  const { t, num } = useI18n();
  const { clock, scenario, incidents, tasks } = useAppState();
  const kwh = total(energyRows("today", clock, "all"));
  const prev = previousTotal("today", clock, "all");
  const change = prev ? ((kwh - prev) / prev) * 100 : 0;
  const avg = (m: Metric) => ZONES.reduce((s, z) => s + reading(z, m, clock, scenario), 0) / ZONES.length;
  const open = tasks.filter((x) => x.status !== "done");
  const items = [
    { label: t("dash.avgHumidity"), value: `${num(avg("humidity"), 1)}%`, note: `${num(avg("temperature"), 1)} °C ${t("dash.average")}`, href: "/app/sensors" },
    { label: t("dash.energyToday"), value: `${num(kwh)} kWh`, note: t(change > 0 ? "dash.more" : "dash.less", { value: num(Math.abs(change), 1) }), href: "/app/energy" },
    { label: t("dash.peak"), value: `${num(peakDemand("today", clock, "all").kw)} kW`, note: t("dash.peakLimit", { value: PEAK_LIMIT_KW }), href: "/app/energy" },
    { label: t("dash.openTasks"), value: num(open.length), note: t("dash.overdue", { value: open.filter((x) => x.due < clock).length }), href: "/app/schedule" },
    { label: t("dash.openIncidents"), value: num(activeIncidents(incidents).length), note: t("dash.resolved30", { value: incidents.filter((i) => i.resolvedAt !== null && i.resolvedAt > clock - 30 * 1440).length }), href: "/app/incidents" },
  ];
  return (
    <dl className="mb-5 grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-line bg-line md:grid-cols-5">
      {items.map((x) => (
        <div key={x.label} className="bg-white px-5 py-4 last:max-md:col-span-2">
          <dt className="text-sm text-mute">{x.label}</dt>
          <dd><span className="block text-2xl font-semibold tabular-nums">{x.value}</span><span className="text-sm text-mute">{x.note}</span></dd>
        </div>
      ))}
    </dl>
  );
}

function TaskList({ mine }: { mine?: boolean }) {
  const { t, pick } = useI18n();
  const { tasks, clock } = useAppState();
  const me = useMe();
  const fmt = useFormat();
  const name = usePersonName();
  const list = tasks.filter((x) => x.status !== "done" && (!mine || x.assignee === me.id)).sort((a, b) => a.due - b.due).slice(0, 5);
  if (!list.length) return <EmptyState icon={ClipboardList} title={t("dash.noTasks")} />;
  return (
    <ul className="divide-y divide-line border-t border-line">
      {list.map((x) => (
        <li key={x.id}>
          <Link href={x.incidentId && mine ? `/app/inspections/new?incident=${x.incidentId}` : "/app/schedule"} className="flex items-center gap-4 px-5 py-3 hover:bg-paper">
            <span className={clsx("min-w-14 shrink-0 whitespace-nowrap text-sm leading-tight tabular-nums", x.due < clock ? "font-semibold text-critical" : "text-mute")}>{fmt.time(x.due)}<span className="block text-[13px]">{fmt.day(x.due)}</span></span>
            <span className="min-w-0 flex-1"><span className="block font-medium">{pick(x.title)}</span><span className="text-sm text-mute">{name(x.assignee)}</span></span>
            {x.priority === "high" && <Tag tone="warning">{t("priority.high")}</Tag>}
          </Link>
        </li>
      ))}
    </ul>
  );
}

function IncidentList() {
  const { t, pick } = useI18n();
  const { incidents } = useAppState();
  const fmt = useFormat();
  return (
    <ul className="divide-y divide-line border-t border-line">
      {incidents.slice(0, 4).map((i) => (
        <li key={i.id}>
          <Link href={`/app/incidents/${i.id}`} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-5 py-3 hover:bg-paper">
            <span className="min-w-40 flex-1"><span className="block font-medium">{pick(i.title)}</span><span className="text-sm text-mute">{i.id}, {t("common.zone")} {i.zone}, {fmt.dateTime(i.detectedAt)}</span></span>
            <IncidentStatusTag status={i.status} />
          </Link>
        </li>
      ))}
    </ul>
  );
}

function TicketList() {
  const { t, pick } = useI18n();
  const { tickets } = useAppState();
  const fmt = useFormat();
  const open = tickets.filter((x) => x.status !== "closed");
  if (!open.length) return <EmptyState icon={Inbox} title={t("support.empty")} />;
  return (
    <ul className="divide-y divide-line border-t border-line">
      {open.map((x) => (
        <li key={x.id}>
          <Link href={`/app/support/${x.id}`} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-5 py-3 hover:bg-paper">
            <span className="min-w-40 flex-1"><span className="block font-medium">{pick(x.subject)}</span><span className="text-sm text-mute">{x.id}, {fmt.dateTime(x.createdAt)}</span></span>
            {x.priority === "urgent" && <Tag tone="critical">{t("ticket.priority.urgent")}</Tag>}
            <TicketStatusTag status={x.status} />
          </Link>
        </li>
      ))}
    </ul>
  );
}

export default function DashboardPage() {
  const { t } = useI18n();
  const role = useRole();
  const { clock, scenario, incidents } = useAppState();
  const [metric, setMetric] = useState<Metric>("humidity");
  const [picked, setPicked] = useState<ZoneId | null>(null);
  // Until someone picks a zone, the panel follows the zone that needs attention.
  const zone = picked ?? activeIncidents(incidents)[0]?.zone ?? "B3";

  const map = (
    <div className="mb-5 grid rounded-lg border border-line bg-white xl:grid-cols-[1fr_360px]">
      <div className="min-w-0 xl:border-r xl:border-line">
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 pt-4">
          <div className="flex flex-wrap items-center gap-3"><h2 className="text-[17px] font-semibold">{t("dash.map")}</h2><SimulatedTag kind="sensor" /></div>
          <Segmented label={t("dash.layer")} value={metric} onChange={setMetric} options={(["humidity", "temperature", "co2", "vpd"] as const).map((m) => ({ value: m, label: t(`metricShort.${m}`) }))} />
        </div>
        <div className="mx-auto max-w-[900px] px-2 pt-4 pb-2 sm:px-5"><GreenhouseMap metric={metric} clock={clock} scenario={scenario} selected={zone} onSelect={setPicked} /></div>
        <p className="px-5 pb-4 text-sm text-mute">{t("dash.mapHint")}</p>
      </div>
      <div className="border-t border-line xl:border-t-0"><ZonePanel zone={zone} /></div>
    </div>
  );
  const more = (href: string) => <Link href={href} className="text-sm font-medium text-teal hover:underline">{t("common.viewAll")}</Link>;
  const tasks = <Panel flush title={t(role === "technician" ? "dash.myTasks" : "dash.tasks")} action={more("/app/schedule")}><TaskList mine={role === "technician"} /></Panel>;
  const incidentPanel = <Panel flush title={t("dash.incidents")} action={more("/app/incidents")}><IncidentList /></Panel>;
  const ticketPanel = <Panel flush title={t("dash.tickets")} action={more("/app/support")}><TicketList /></Panel>;

  if (role === "technician") return <><Condition /><div className="mb-5 grid items-start gap-5 xl:grid-cols-2"><DemoTarget step="inspect">{tasks}</DemoTarget>{incidentPanel}</div>{map}</>;
  if (role === "support") return (
    <>
      <div className="mb-5 flex flex-wrap items-center gap-4 rounded-lg bg-forest px-6 py-5 text-white">
        <Activity size={32} strokeWidth={1.6} />
        <div><h1 className="text-[22px] font-semibold sm:text-[28px]">{t("dash.supportTitle")}</h1><p className="text-white/85">{t("dash.supportText")}</p></div>
      </div>
      <div className="mb-5">{ticketPanel}</div>{map}
    </>
  );
  return <><Condition />{map}<Figures /><div className="grid items-start gap-5 xl:grid-cols-2">{role === "director" ? ticketPanel : tasks}{incidentPanel}</div></>;
}
