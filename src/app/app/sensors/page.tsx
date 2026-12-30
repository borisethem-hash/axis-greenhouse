"use client";

import clsx from "clsx";
import { ChartLine, Download, Table2 } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { useFormat } from "@/components/app/hooks";
import { LineChart } from "@/components/charts/LineChart";
import { Button, PageHeader, Panel, Segmented, SimulatedTag, Table, Tag, Td, Th } from "@/components/ui";
import { toast } from "@/components/ui/toast";
import { saveCsv } from "@/lib/client/download";
import { METRIC_SPEC, metricHealth, METRICS, reading, series, zoneHealth, ZONES } from "@/lib/domain/sensors";
import { ZONE_INFO } from "@/lib/domain/seed";
import type { Metric, ZoneId } from "@/lib/domain/types";
import { withUnit } from "@/lib/i18n";
import { useI18n } from "@/lib/store/prefs";
import { useAppState } from "@/lib/store/store";

const RANGES = { "3": 5, "12": 10, "24": 15, "72": 60 } as const;
type Range = keyof typeof RANGES;

export default function SensorsPage() {
  const { t, num, pick } = useI18n();
  const { clock, scenario } = useAppState();
  const fmt = useFormat();
  const router = useRouter();
  const params = useSearchParams();
  const [range, setRange] = useState<Range>("12");
  const [compare, setCompare] = useState(true);
  const [table, setTable] = useState(false);
  const zone = (ZONES as readonly string[]).includes(params.get("zone") ?? "") ? (params.get("zone") as ZoneId) : "B3";
  const metric = (METRICS as readonly string[]).includes(params.get("metric") ?? "") ? (params.get("metric") as Metric) : "humidity";
  const go = (z: ZoneId, m: Metric) => router.replace(`/app/sensors?zone=${z}&metric=${m}`, { scroll: false });

  const spec = METRIC_SPEC[metric];
  const hours = Number(range);
  const points = (z: ZoneId) => series(z, metric, clock - hours * 60, clock, scenario, RANGES[range]);
  const main = points(zone);
  const values = main.map((p) => p.v);
  const label = (tm: number) => (hours > 24 ? fmt.dateTime(tm) : fmt.time(tm));
  const limits = [{ value: spec.max, label: `${t("sensors.max")} ${withUnit(num(spec.max, spec.max % 1 ? 1 : 0), spec.unit)}` }, ...(spec.min > spec.scale[0] ? [{ value: spec.min, label: `${t("sensors.min")} ${withUnit(num(spec.min, spec.min % 1 ? 2 : 0), spec.unit)}` }] : [])];
  const outside = values.filter((v) => metricHealth(metric, v) !== "ok").length;

  const exportCsv = () => {
    saveCsv(`axis-${zone}-${metric}-${range}h.csv`, ["time (Sendai)", "zone", "metric", "value", "unit", "lower limit", "upper limit", "source"],
      main.map((p) => [fmt.dateTime(p.t), zone, metric, p.v, spec.unit, spec.min, spec.max, "simulated"]));
    toast(t("common.exported"));
  };

  return (
    <>
      <PageHeader title={t("nav.sensors")} lead={t("sensors.lead")} actions={<Button variant="secondary" icon={Download} onClick={exportCsv}>{t("common.exportCsv")}</Button>} />
      <div className="mb-5 flex flex-wrap gap-3">
        <Segmented label={t("sensors.range")} value={range} onChange={setRange} options={(Object.keys(RANGES) as Range[]).sort((a, b) => Number(a) - Number(b)).map((r) => ({ value: r, label: t("sensors.hours", { n: r }) }))} />
        <Segmented label={t("common.zone")} value={zone} onChange={(z) => go(z, metric)} options={ZONES.map((z) => ({ value: z, label: z }))} />
        <Segmented label={t("sensors.metric")} value={metric} onChange={(m) => go(zone, m)} options={METRICS.map((m) => ({ value: m, label: t(`metricShort.${m}`) }))} />
      </div>
      <Panel className="mb-5" title={<span className="flex flex-wrap items-center gap-3">{t(`metric.${metric}`)}, {t("common.zone").toLowerCase()} {zone}<SimulatedTag kind="sensor" /></span>}
        action={
          <div className="flex items-center gap-4">
            <label className="flex min-h-9 items-center gap-2 text-sm"><input type="checkbox" className="size-4 accent-teal" checked={compare} onChange={(e) => setCompare(e.target.checked)} />{t("sensors.compare")}</label>
            <Button small variant="ghost" icon={table ? ChartLine : Table2} onClick={() => setTable(!table)}>{t(table ? "common.showChart" : "common.showTable")}</Button>
          </div>
        }>
        {table ? (
          <div className="max-h-90 overflow-y-auto"><Table head={<><Th>{t("common.time")}</Th><Th right>{t("sensors.value")}</Th><Th>{t("common.status")}</Th></>}>
            {[...main].reverse().map((p) => { const h = metricHealth(metric, p.v); return <tr key={p.t}><Td>{fmt.dateTime(p.t)}</Td><Td right>{withUnit(num(p.v, spec.digits), spec.unit)}</Td><Td><Tag tone={h}>{t(`health.${h}`)}</Tag></Td></tr>; })}
          </Table></div>
        ) : (
          <LineChart height={320} unit={spec.unit} domain={spec.scale} limits={limits} ariaLabel={`${t(`metric.${metric}`)} ${zone}`} hint={t("common.chartHint")}
            formatX={label} formatValue={(v) => num(v, spec.digits && v % 1 ? spec.digits : 0)}
            series={[...(compare ? ZONES.filter((z) => z !== zone).map((z) => ({ id: z, label: z, focus: false, points: points(z) })) : []), { id: zone, label: `${t("common.zone")} ${zone}`, focus: true, points: main }]} />
        )}
        {compare && !table && <p className="mt-2 text-sm text-mute">{t("sensors.compareNote", { zone })}</p>}
        <dl className="mt-4 grid grid-cols-2 gap-4 border-t border-line pt-4 sm:grid-cols-4">
          {([["sensors.now", main[main.length - 1].v], ["sensors.average", values.reduce((a, b) => a + b, 0) / values.length], ["sensors.lowest", Math.min(...values)], ["sensors.highest", Math.max(...values)]] as const).map(([k, v]) => (
            <div key={k}><dt className="text-sm text-mute">{t(k)}</dt><dd className="text-xl font-semibold tabular-nums">{num(v, spec.digits)} <span className="text-sm font-normal text-mute">{spec.unit}</span></dd></div>
          ))}
        </dl>
        {outside > 0 && <p className="mt-4 rounded-md bg-critical-soft px-4 py-2.5 text-sm text-critical">{t("sensors.outside", { n: outside, total: values.length })}</p>}
      </Panel>
      <Panel flush title={t("sensors.all")}>
        <Table head={<><Th>{t("common.zone")}</Th>{METRICS.map((m) => <Th key={m} right>{t(`metricShort.${m}`)} ({METRIC_SPEC[m].unit})</Th>)}<Th>{t("common.status")}</Th></>}>
          {ZONES.map((z) => {
            const h = zoneHealth(z, clock, scenario);
            return (
              <tr key={z} className={clsx(z === zone && "bg-paper")}>
                <Td><span className="font-semibold">{z}</span> <span className="text-mute">{pick(ZONE_INFO[z].crop)}</span></Td>
                {METRICS.map((m) => {
                  const v = reading(z, m, clock, scenario);
                  return <Td key={m} right><button type="button" onClick={() => go(z, m)} aria-label={`${z} ${t(`metric.${m}`)}`} className={clsx("min-h-8 rounded-sm px-2 underline-offset-4 hover:bg-mist hover:underline", metricHealth(m, v) !== "ok" && "bg-critical-soft font-semibold text-critical")}>{num(v, METRIC_SPEC[m].digits)}</button></Td>;
                })}
                <Td><Tag tone={h}>{t(`health.${h}`)}</Tag></Td>
              </tr>
            );
          })}
        </Table>
      </Panel>
    </>
  );
}
