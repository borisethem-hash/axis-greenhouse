"use client";

import clsx from "clsx";
import { Download, FileDown, FileText, Sparkles, Trash2 } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { DemoTarget } from "@/components/app/DemoTarget";
import { useFormat, useMe, usePersonName } from "@/components/app/hooks";
import { LineChart } from "@/components/charts/LineChart";
import { LogoMark } from "@/components/brand/Logo";
import { Button, EmptyState, ErrorState, Field, PageHeader, Panel, SimulatedTag, Skeleton, useErrorText } from "@/components/ui";
import { toast } from "@/components/ui/toast";
import { postForBlob } from "@/lib/client/api";
import { saveBlob, saveCsv } from "@/lib/client/download";
import { generateReport } from "@/lib/client/report-facts";
import { SITE } from "@/lib/domain/seed";
import { LANGS, type Lang, type Report, type ReportKind } from "@/lib/domain/types";
import { LANG_NAME, makeFormat, makeI18n } from "@/lib/i18n";
import { addReport, deleteReport } from "@/lib/store/actions";
import { useI18n } from "@/lib/store/prefs";
import { getState, useAppState } from "@/lib/store/store";

function ReportView({ report }: { report: Report }) {
  const { t } = useI18n();
  const name = usePersonName();
  const errorText = useErrorText();
  const { anchor } = useAppState();
  const [busy, setBusy] = useState(false);
  // The document keeps its own language, whatever language the screen is in.
  const doc = makeI18n(report.lang);
  const fmt = makeFormat(report.lang, anchor);
  const chart = report.chart;

  const pdf = async () => {
    setBusy(true);
    try {
      const blob = await postForBlob("/api/reports/pdf", {
        fileName: `${report.id}-${report.kind}-${report.lang}`, title: report.title, subtitle: report.subtitle, pageLabel: doc.t("report.page"), notice: doc.t("report.notice"),
        meta: [[doc.t("report.number"), report.id], [doc.t("report.site"), `${SITE.name}, ${doc.pick(SITE.place)}`], [doc.t("report.created"), fmt.dateTime(report.createdAt)], [doc.t("report.by"), name(report.createdBy)]],
        sections: report.sections, chart: report.chart,
      });
      saveBlob(blob, `${report.id}-${report.kind}-${report.lang}.pdf`);
      toast(t("common.exported"));
    } catch (e) {
      toast(errorText(e), "error");
    } finally {
      setBusy(false);
    }
  };
  const csv = () => {
    const rows: (string | number)[][] = [];
    for (const s of report.sections) {
      for (const p of [...s.paragraphs, ...(s.bullets ?? [])]) rows.push([s.heading, p]);
      if (s.table) { rows.push([s.heading, ...s.table.columns]); for (const r of s.table.rows) rows.push([s.heading, ...r]); }
    }
    if (chart) for (const [x, v] of chart.points) rows.push([`${chart.title} (${chart.unit})`, x, v]);
    saveCsv(`${report.id}-${report.kind}-${report.lang}.csv`, [report.title, doc.t("report.notice")], rows);
    toast(t("common.exported"));
  };
  const values = chart?.points.map((p) => p[1]) ?? [];
  const lo = Math.min(...values, chart?.limit ?? Infinity), hi = Math.max(...values, chart?.limit ?? -Infinity), pad = (hi - lo || 1) * 0.12;

  return (
    <Panel flush action={<div className="flex w-full flex-wrap gap-2"><Button small icon={FileDown} loading={busy} onClick={pdf} data-testid="export-pdf">{t("report.pdf")}</Button><Button small variant="secondary" icon={Download} onClick={csv} data-testid="export-csv">{t("common.exportCsv")}</Button><Button small variant="ghost" icon={Trash2} className="ml-auto" onClick={() => { deleteReport(report.id); toast(t("report.deleted")); }}>{t("common.delete")}</Button></div>}>
      <article lang={report.lang} data-testid="report" className="border-t border-line px-5 py-7 sm:px-9">
        <div className="mb-6 flex items-center gap-3 border-b border-line pb-4 text-sm font-semibold text-forest"><LogoMark size={26} />Axis Greenhouse</div>
        <h2 className="text-2xl font-semibold sm:text-3xl">{report.title}</h2>
        <p className="mt-1 text-lg text-mute">{report.subtitle}</p>
        <p className="mt-3 text-sm text-mute">{report.id}, {SITE.name}, {fmt.dateTime(report.createdAt)}, {name(report.createdBy)}</p>
        <p className="mt-4 flex gap-2 rounded-md bg-teal-soft px-4 py-2.5 text-sm text-[#075f57]"><Sparkles size={16} className="mt-0.5 shrink-0" />{doc.t("report.notice")}</p>
        {chart && chart.points.length > 1 && (
          <figure className="mt-7"><figcaption className="mb-2 font-semibold">{chart.title} ({chart.unit})</figcaption>
            <LineChart height={210} unit={chart.unit} domain={[Math.floor(lo - pad), Math.ceil(hi + pad)]} limits={chart.limit !== null ? [{ value: chart.limit, label: chart.limitLabel ?? "" }] : []} ariaLabel={chart.title} hint={t("common.chartHint")}
              formatX={(i) => chart.points[Math.round(i)]?.[0] ?? ""} formatValue={(v) => doc.num(v, chart.unit === "%" && v % 1 ? 1 : 0)} series={[{ id: "r", label: chart.title, focus: true, points: chart.points.map((p, i) => ({ t: i, v: p[1] })) }]} />
          </figure>
        )}
        {report.sections.map((s) => (
          <section key={s.heading} className="mt-7">
            <h3 className="mb-2 text-lg font-semibold text-forest">{s.heading}</h3>
            {s.paragraphs.map((p, i) => <p key={i} className="mb-2 max-w-[70ch] whitespace-pre-line">{p}</p>)}
            {s.bullets && s.bullets.length > 0 && <ul className="list-disc space-y-1 pl-5 marker:text-teal">{s.bullets.map((b) => <li key={b}>{b}</li>)}</ul>}
            {s.table && <div className="overflow-x-auto"><table className="w-full border-collapse text-sm"><thead><tr>{s.table.columns.map((c) => <th key={c} scope="col" className="border-b border-ink/30 py-2 pr-4 text-left font-medium text-mute">{c}</th>)}</tr></thead><tbody>{s.table.rows.map((r, i) => <tr key={i} className="border-b border-line">{r.map((c, j) => <td key={j} className="py-2 pr-4 align-top tabular-nums">{c}</td>)}</tr>)}</tbody></table></div>}
          </section>
        ))}
      </article>
    </Panel>
  );
}

export default function ReportsPage() {
  const { t, lang, pick } = useI18n();
  const { reports, incidents } = useAppState();
  const me = useMe();
  const fmt = useFormat();
  const params = useSearchParams();
  const fromIncident = incidents.find((i) => i.id === params.get("incident"));
  const [kind, setKind] = useState<ReportKind>(fromIncident ? "incident" : params.get("kind") === "energy" ? "energy" : "weekly");
  const [incidentId, setIncidentId] = useState(fromIncident?.id ?? incidents[0]?.id ?? "");
  const [language, setLanguage] = useState<Lang>(lang);
  const [selected, setSelected] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const report = reports.find((r) => r.id === selected) ?? reports[0] ?? null;

  const generate = async () => {
    setBusy(true);
    setError(null);
    try {
      const composed = await generateReport(kind, language, incidentId, me.id);
      // The demo may have been reset while the report was being written.
      if (kind === "incident" && !getState().incidents.some((i) => i.id === incidentId)) return;
      setSelected(addReport(composed));
      toast(t("report.ready"));
    } catch (e) {
      setError(e);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHeader title={t("nav.reports")} lead={t("report.lead")} />
      <div className="grid items-start gap-5 xl:grid-cols-[21rem_minmax(0,1fr)]">
        <div className="space-y-5">
          <Panel title={t("report.create")}>
            <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); generate(); }}>
              <Field label={t("report.kind")}>{(p) => <select {...p} className="field" value={kind} onChange={(e) => setKind(e.target.value as ReportKind)}>{(["incident", "weekly", "energy"] as const).map((k) => <option key={k} value={k}>{t(`report.${k}`)}</option>)}</select>}</Field>
              {kind === "incident" && <Field label={t("incidents.incident")}>{(p) => <select {...p} className="field" value={incidentId} onChange={(e) => setIncidentId(e.target.value)}>{incidents.map((i) => <option key={i.id} value={i.id}>{i.id}, {pick(i.title)}</option>)}</select>}</Field>}
              <Field label={t("report.language")}>{(p) => <select {...p} className="field" value={language} onChange={(e) => setLanguage(e.target.value as Lang)}>{LANGS.map((l) => <option key={l} value={l}>{LANG_NAME[l]}</option>)}</select>}</Field>
              {error !== null && <ErrorState compact error={error} />}
              <DemoTarget step="report"><Button type="submit" icon={Sparkles} loading={busy} className="w-full" data-testid="generate">{t("report.generate")}</Button></DemoTarget>
              <SimulatedTag />
            </form>
          </Panel>
          <Panel flush title={t("report.list")}>
            {reports.length === 0 ? <p className="px-5 pb-5 text-mute">{t("report.none")}</p> : <ul className="divide-y divide-line border-t border-line">{reports.map((r) => <li key={r.id}><button type="button" aria-pressed={r.id === report?.id} onClick={() => setSelected(r.id)} className={clsx("w-full border-l-4 px-4 py-3 text-left hover:bg-paper", r.id === report?.id ? "border-teal bg-paper" : "border-transparent")}><span lang={r.lang} className="block font-medium">{r.title}</span><span className="text-sm text-mute">{r.id}, {LANG_NAME[r.lang]}, {fmt.dateTime(r.createdAt)}</span></button></li>)}</ul>}
          </Panel>
        </div>
        {busy ? <Panel><div className="space-y-4 py-4" role="status" aria-label={t("report.writing")}><p className="text-mute">{t("report.writing")}</p><Skeleton className="h-9 w-2/3" /><Skeleton className="h-52" /><Skeleton className="h-4" /><Skeleton className="h-4 w-5/6" /></div></Panel>
          : report ? <ReportView key={report.id} report={report} />
          : <Panel><EmptyState icon={FileText} title={t("report.empty")} text={t("report.emptyText")} /></Panel>}
      </div>
    </>
  );
}
