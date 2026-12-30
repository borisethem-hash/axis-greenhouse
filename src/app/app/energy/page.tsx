"use client";

import { ChartColumn, Download, Lightbulb, Table2 } from "lucide-react";
import { useState } from "react";
import { useFormat } from "@/components/app/hooks";
import { StackedBars } from "@/components/charts/StackedBars";
import { Button, LinkButton, PageHeader, Panel, Segmented, SimulatedTag, Table, Td, Th } from "@/components/ui";
import { toast } from "@/components/ui/toast";
import { saveCsv } from "@/lib/client/download";
import { energyRows, KG_CO2_PER_KWH, LOADS, PEAK_LIMIT_KW, peakDemand, previousTotal, rowTotal, total, YEN_PER_KWH, zoneShares, type Load } from "@/lib/domain/energy";
import { ZONES } from "@/lib/domain/sensors";
import type { ZoneId } from "@/lib/domain/types";
import { useI18n, useRole } from "@/lib/store/prefs";
import { useAppState } from "@/lib/store/store";

const COLOR: Record<Load, string> = { climate: "#008C7C", lighting: "#C77F0A", irrigation: "#3E6BC0", heating: "#A24C86" };
type Range = "today" | "7d" | "30d";

export default function EnergyPage() {
  const { t, num } = useI18n();
  const role = useRole();
  const { clock } = useAppState();
  const fmt = useFormat();
  const [range, setRange] = useState<Range>("7d");
  const [zone, setZone] = useState<ZoneId | "all">("all");
  const [table, setTable] = useState(false);
  const rows = energyRows(range, clock, zone);
  const kwh = total(rows), prev = previousTotal(range, clock, zone);
  const change = prev ? ((kwh - prev) / prev) * 100 : 0;
  const peak = peakDemand(range, clock, zone);
  const x = range === "today" ? fmt.time : range === "7d" ? fmt.weekday : fmt.day;
  const byLoad = LOADS.map((l) => ({ l, kwh: rows.reduce((s, r) => s + r[l], 0) })).sort((a, b) => b.kwh - a.kwh);
  const shares = zoneShares(range, clock);
  const maxShare = shares[0].kwh || 1;

  const exportCsv = () => {
    saveCsv(`axis-energy-${range}-${zone}.csv`, [range === "today" ? "hour (Sendai)" : "day (Sendai)", "zone", ...LOADS.map((l) => `${l} kWh`), "total kWh", "source"],
      rows.map((r) => [range === "today" ? fmt.dateTime(r.t) : fmt.date(r.t), zone, ...LOADS.map((l) => r[l]), rowTotal(r), "simulated"]));
    toast(t("common.exported"));
  };
  const facts = [
    { k: t("energy.total"), v: `${num(kwh)} kWh`, n: t(change > 0 ? "energy.more" : "energy.less", { value: num(Math.abs(change), 1) }) },
    { k: t("energy.cost"), v: `¥${num(kwh * YEN_PER_KWH)}`, n: t("energy.rate", { value: num(YEN_PER_KWH, 1) }) },
    { k: t("energy.peak"), v: `${num(peak.kw)} kW`, n: fmt.dateTime(peak.t) },
    { k: t("energy.co2"), v: `${num(kwh * KG_CO2_PER_KWH)} kg`, n: t("energy.factor", { value: num(KG_CO2_PER_KWH, 2) }) },
  ];
  const load = (peak.kw / PEAK_LIMIT_KW) * 100;

  return (
    <>
      <PageHeader title={t("nav.energy")} lead={t("energy.lead")} actions={<><Button variant="secondary" icon={Download} onClick={exportCsv}>{t("common.exportCsv")}</Button><LinkButton href="/app/reports?kind=energy">{t("energy.report")}</LinkButton></>} />
      <div className="mb-5 flex flex-wrap gap-3">
        <Segmented label={t("sensors.range")} value={range} onChange={setRange} options={[{ value: "today", label: t("energy.today") }, { value: "7d", label: t("energy.7d") }, { value: "30d", label: t("energy.30d") }]} />
        <Segmented label={t("common.zone")} value={zone} onChange={setZone} options={[{ value: "all", label: t("energy.allZones") }, ...ZONES.map((z) => ({ value: z, label: z }))]} />
      </div>
      <dl className="mb-5 grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-line bg-line lg:grid-cols-4">
        {facts.map((f) => <div key={f.k} className="bg-white px-5 py-4"><dt className="text-sm text-mute">{f.k}</dt><dd><span className="block text-2xl font-semibold tabular-nums">{f.v}</span><span className="text-sm text-mute">{f.n}</span></dd></div>)}
      </dl>
      <Panel className="mb-5" title={<span className="flex flex-wrap items-center gap-3">{t(range === "today" ? "energy.perHour" : "energy.perDay")}<SimulatedTag kind="sensor" /></span>}
        action={<Button small variant="ghost" icon={table ? ChartColumn : Table2} onClick={() => setTable(!table)}>{t(table ? "common.showChart" : "common.showTable")}</Button>}>
        {table ? (
          <Table head={<><Th>{t("common.time")}</Th>{LOADS.map((l) => <Th key={l} right>{t(`load.${l}`)}</Th>)}<Th right>{t("energy.sum")} (kWh)</Th></>}>
            {rows.map((r) => <tr key={r.t}><Td>{range === "today" ? fmt.time(r.t) : fmt.day(r.t)}</Td>{LOADS.map((l) => <Td key={l} right>{num(r[l], 1)}</Td>)}<Td right className="font-semibold">{num(rowTotal(r), 1)}</Td></tr>)}
          </Table>
        ) : (
          <StackedBars rows={rows.map((r) => ({ t: r.t, values: { climate: r.climate, lighting: r.lighting, irrigation: r.irrigation, heating: r.heating } }))} unit="kWh" height={300}
            keys={LOADS.map((l) => ({ id: l, label: t(`load.${l}`), color: COLOR[l] }))} formatX={x} formatValue={(v) => num(v)} totalLabel={t("energy.sum").toLowerCase()} ariaLabel={t(range === "today" ? "energy.perHour" : "energy.perDay")} hint={t("common.chartHint")} />
        )}
      </Panel>
      <div className="grid items-start gap-5 lg:grid-cols-2">
        <Panel title={t("energy.byZone")}>
          <ul className="space-y-3">
            {shares.map((s) => (
              <li key={s.zone} className="grid grid-cols-[2rem_1fr_6rem] items-center gap-3 text-sm">
                <span className="font-semibold">{s.zone}</span>
                <span className="h-3"><span className="block h-full rounded-r-[4px] bg-[#008C7C]" style={{ width: `${(s.kwh / maxShare) * 100}%` }} /></span>
                <span className="text-right tabular-nums">{num(s.kwh)} kWh</span>
              </li>
            ))}
          </ul>
        </Panel>
        <Panel title={t("energy.contract")}>
          <p className="text-3xl font-semibold tabular-nums">{num(load)}%</p>
          <p className="text-mute">{t("energy.contractText", { peak: num(peak.kw), limit: PEAK_LIMIT_KW })}</p>
          <div className="mt-3 h-3 overflow-hidden rounded-sm bg-mist" role="img" aria-label={`${num(load)}%`}><div className="h-full bg-[#008C7C]" style={{ width: `${Math.min(100, load)}%` }} /></div>
          <div className="mt-5 flex gap-3 rounded-md bg-teal-soft p-4 text-sm">
            <Lightbulb size={20} className="mt-0.5 shrink-0 text-teal" />
            <div>
              <p>{t("energy.advice", { load: t(`load.${byLoad[0].l}`), share: num((byLoad[0].kwh / Math.max(1, kwh)) * 100) })}</p>
              <div className="mt-2 flex flex-wrap items-center gap-3"><SimulatedTag />{role === "manager" && <LinkButton small variant="secondary" href={`/app/assistant?q=${encodeURIComponent(t("energy.question"))}`}>{t("energy.ask")}</LinkButton>}</div>
            </div>
          </div>
        </Panel>
      </div>
    </>
  );
}
