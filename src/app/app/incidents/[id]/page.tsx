"use client";

import clsx from "clsx";
import { ArrowLeft, BookOpen, Check, CheckCircle2, CircleDashed, ClipboardCheck, FastForward, FileText, LifeBuoy, SearchX, UserPlus, Wrench } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useState, type ReactNode } from "react";
import { DemoTarget } from "@/components/app/DemoTarget";
import { useFormat, useMe, usePersonName } from "@/components/app/hooks";
import { IncidentStatusTag, SeverityTag } from "@/components/app/IncidentBits";
import { TranslatedText } from "@/components/app/TranslatedText";
import { LineChart } from "@/components/charts/LineChart";
import { Button, EmptyState, Field, LinkButton, Panel, SimulatedTag, Tag, useErrorText } from "@/components/ui";
import { toast } from "@/components/ui/toast";
import { onDuty } from "@/lib/domain/duty";
import { can } from "@/lib/domain/permissions";
import { demoResolution } from "@/lib/domain/phrases";
import { consecutiveInRange, incidentWindow, METRIC_SPEC, reading, series } from "@/lib/domain/sensors";
import { FIELD_STAFF, INSPECTION_CHECKS } from "@/lib/domain/seed";
import type { Incident, Metric, TimelineEntry } from "@/lib/domain/types";
import { timelineVars } from "@/lib/client/timeline";
import { withUnit } from "@/lib/i18n";
import { addNote, advance, applyFix, assignIncident, closeIncident, reviewInspection } from "@/lib/store/actions";
import { useI18n, useRole } from "@/lib/store/prefs";
import { useAppState } from "@/lib/store/store";

/** Readings that must be back inside the limits before an incident can be closed. */
const REQUIRED_READINGS = 3;

function Assign({ incident }: { incident: Incident }) {
  const { t, pick } = useI18n();
  const state = useAppState();
  const me = useMe();
  const name = usePersonName();
  const [person, setPerson] = useState(incident.assignee ?? FIELD_STAFF.find((p) => onDuty(state, p.id))?.id ?? "");
  const off = person !== "" && !onDuty(state, person);
  return (
    <form onSubmit={(e) => { e.preventDefault(); if (!person) return; assignIncident(incident.id, person, me.id); toast(t("incident.assignedToast", { name: name(person) })); }} className="flex flex-wrap items-end gap-3">
      <div className="min-w-60 flex-1">
        <Field label={t("incident.assignTo")} hint={off ? t("incident.offDuty") : undefined}>
          {(p) => (
            <select {...p} className="field" value={person} onChange={(e) => setPerson(e.target.value)}>
              <option value="" disabled>{t("common.choose")}</option>
              {FIELD_STAFF.map((s) => <option key={s.id} value={s.id}>{name(s.id)}, {pick(s.title)} ({t(onDuty(state, s.id) ? "incident.onDuty" : "incident.notOnDuty")})</option>)}
            </select>
          )}
        </Field>
      </div>
      <Button type="submit" icon={UserPlus} disabled={!person} data-testid="assign">{t(incident.assignee ? "incident.reassign" : "incident.assign")}</Button>
    </form>
  );
}

function Close({ incident }: { incident: Incident }) {
  const { t, lang, num } = useI18n();
  const { clock, scenario } = useAppState();
  const me = useMe();
  const errorText = useErrorText();
  const [busy, setBusy] = useState(false);
  const metric = incident.metric in METRIC_SPEC ? (incident.metric as Metric) : null;
  const [text, setText] = useState(incident.zone === "B3" && metric === "humidity" ? demoResolution(lang) : "");
  const [touched, setTouched] = useState(false);
  const good = metric ? consecutiveInRange(incident.zone, metric, clock, scenario, REQUIRED_READINGS) : REQUIRED_READINGS;
  const verified = good >= REQUIRED_READINGS;
  const wait = async () => {
    setBusy(true);
    try {
      await advance(30);
    } catch (e) {
      toast(errorText(e), "error");
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="space-y-4">
      <ul className="space-y-1.5" data-testid="verification">
        {Array.from({ length: REQUIRED_READINGS }, (_, i) => {
          const at = clock - (REQUIRED_READINGS - 1 - i) * 5;
          const pass = REQUIRED_READINGS - i <= good;
          return (
            <li key={i} className={clsx("flex items-center gap-2.5 text-sm", pass ? "" : "text-mute")}>
              {pass ? <CheckCircle2 size={18} className="text-teal" /> : <CircleDashed size={18} />}
              {t("incident.reading", { n: i + 1 })}{metric && <span className="font-medium tabular-nums">{withUnit(num(reading(incident.zone, metric, at, scenario), METRIC_SPEC[metric].digits), incident.unit)}</span>}<span>{t(pass ? "incident.inRange" : "incident.outOfRange")}</span>
            </li>
          );
        })}
      </ul>
      {!verified ? (
        <div className="flex flex-wrap items-center gap-3"><Button icon={FastForward} loading={busy} onClick={wait} data-testid="advance">{t("incident.advance")}</Button><p className="text-sm text-mute">{t("incident.advanceText")}</p></div>
      ) : (
        <form className="space-y-3" onSubmit={(e) => {
          e.preventDefault();
          setTouched(true);
          if (text.trim().length < 5) return;
          closeIncident(incident.id, me.id, { lang, text: text.trim() }, metric ? { value: withUnit(reading(incident.zone, metric, clock, scenario), incident.unit), n: REQUIRED_READINGS } : null);
          toast(t("incident.closedToast", { id: incident.id }));
        }}>
          <Field label={t("incident.resolution")} error={touched && text.trim().length < 5 ? t("form.tooShort") : null}>{(p) => <textarea {...p} rows={3} maxLength={600} className="field" value={text} onChange={(e) => setText(e.target.value)} />}</Field>
          <Button type="submit" icon={Check} data-testid="close-incident">{t("incident.close")}</Button>
        </form>
      )}
    </div>
  );
}

function NextStep({ incident }: { incident: Incident }) {
  const { t } = useI18n();
  const role = useRole();
  const me = useMe();
  const state = useAppState();
  const manage = can(role, "incident.manage");
  const ticket = state.tickets.find((x) => x.id === incident.ticketId);
  const inspection = state.inspections.find((x) => x.id === incident.inspectionId);

  if (incident.status === "resolved") {
    return (
      <Panel title={t("incident.resolvedTitle")}>
        {incident.resolution && <TranslatedText source={incident.resolution} />}
        {can(role, "report.create") && <DemoTarget step="report" className="mt-4 inline-block"><LinkButton href={`/app/reports?incident=${incident.id}`} icon={FileText}>{t("incident.makeReport")}</LinkButton></DemoTarget>}
      </Panel>
    );
  }
  if (!manage) {
    const mine = role === "technician" && incident.status === "assigned";
    return (
      <Panel title={t("incident.next")}>
        {mine
          ? <DemoTarget step="inspect" className="inline-block"><LinkButton href={`/app/inspections/new?incident=${incident.id}`} icon={ClipboardCheck}>{t("incident.startInspection")}</LinkButton></DemoTarget>
          : <p className="text-mute">{t("incident.managerActs")}</p>}
      </Panel>
    );
  }
  const block = (title: string, text: string, node: ReactNode) => <Panel title={title}><p className="mb-4 text-mute">{text}</p>{node}</Panel>;
  switch (incident.status) {
    case "open":
      return block(t("incident.step.assign"), t("incident.step.assignText"), <DemoTarget step="assign"><Assign incident={incident} /></DemoTarget>);
    case "assigned":
      return block(t("incident.step.wait"), t("incident.step.waitText"), <Assign incident={incident} />);
    case "inspected":
      return block(t("incident.step.review"), t("incident.step.reviewText"), inspection && <DemoTarget step="review" className="inline-block"><Button icon={Check} data-testid="review" onClick={() => { reviewInspection(inspection.id, me.id); toast(t("incident.reviewedToast")); }}>{t("incident.review")}</Button></DemoTarget>);
    case "reviewed":
      return block(t("incident.step.solve"), t("incident.step.solveText"), (
        <div className="flex flex-wrap gap-3">
          <DemoTarget step="ask"><LinkButton href={`/app/assistant?incident=${incident.id}`} variant={incident.knowledge.length ? "secondary" : "primary"} icon={BookOpen}>{t("incident.ask")}</LinkButton></DemoTarget>
          <DemoTarget step="ticket"><LinkButton href={`/app/support/new?incident=${incident.id}`} variant={incident.knowledge.length ? "primary" : "secondary"} icon={LifeBuoy}>{t("incident.escalate")}</LinkButton></DemoTarget>
          <Button variant="ghost" icon={Wrench} onClick={() => { applyFix(incident.id, me.id); toast(t("incident.fixedToast")); }}>{t("incident.fixDirect")}</Button>
        </div>
      ));
    case "escalated": {
      const answered = ticket && ticket.status !== "new";
      return block(t(answered ? "incident.step.fix" : "incident.step.reply"), t(answered ? "incident.step.fixText" : "incident.step.replyText"), (
        <div className="space-y-4">
          {answered && ticket && (() => { const last = [...ticket.messages].reverse().find((m) => m.by === "daan"); return last && <div className="rounded-md bg-paper p-4"><TranslatedText source={last.body} approved={last.translation} /></div>; })()}
          <div className="flex flex-wrap gap-3">
            {answered && <DemoTarget step="fix"><Button icon={Wrench} data-testid="apply-fix" onClick={() => { applyFix(incident.id, me.id); toast(t("incident.fixedToast")); }}>{t("incident.fix")}</Button></DemoTarget>}
            <LinkButton variant="secondary" href={`/app/support/${incident.ticketId}`} icon={LifeBuoy}>{t("incident.openTicket", { id: incident.ticketId ?? "" })}</LinkButton>
          </div>
        </div>
      ));
    }
    case "monitoring":
      return block(t("incident.step.verify"), t("incident.step.verifyText", { n: REQUIRED_READINGS }), <DemoTarget step="close"><Close incident={incident} /></DemoTarget>);
  }
}

function Timeline({ incident }: { incident: Incident }) {
  const { t, lang } = useI18n();
  const fmt = useFormat();
  const name = usePersonName();
  const me = useMe();
  const [note, setNote] = useState("");
  const describe = (e: TimelineEntry) => t(`timeline.${e.kind}`, timelineVars(e, lang, name));
  return (
    <Panel title={t("incident.timeline")}>
      <ol data-testid="timeline">
        {incident.timeline.map((e, i) => (
          <li key={i} className="grid grid-cols-[3.75rem_1fr] gap-x-4">
            <div className="pt-0.5 text-right text-sm leading-tight text-mute tabular-nums">{fmt.time(e.at)}<span className="block text-[13px]">{fmt.day(e.at)}</span></div>
            <div className="relative border-l border-line pb-5 pl-5">
              <span className={clsx("absolute top-1.5 -left-[5px] size-2.5 rounded-full ring-4 ring-white", e.kind === "detected" ? "bg-critical" : e.kind === "resolved" || e.kind === "verified" ? "bg-teal" : "bg-forest")} />
              <p className="font-medium">{describe(e)}</p><p className="text-sm text-mute">{name(e.actor)}</p>
              {e.note && e.kind !== "replied" && <div className="mt-2 rounded-md bg-paper px-4 py-3 text-sm"><TranslatedText source={e.note} /></div>}
            </div>
          </li>
        ))}
      </ol>
      <form className="mt-1 flex flex-wrap gap-2" onSubmit={(e) => { e.preventDefault(); if (!note.trim()) return; addNote(incident.id, me.id, { lang, text: note.trim() }); setNote(""); }}>
        <input aria-label={t("incident.note")} placeholder={t("incident.note")} maxLength={400} value={note} onChange={(e) => setNote(e.target.value)} className="field min-w-52 flex-1" />
        <Button type="submit" variant="secondary" disabled={!note.trim()}>{t("incident.addNote")}</Button>
      </form>
    </Panel>
  );
}

export default function IncidentPage() {
  const { id } = useParams<{ id: string }>();
  const { t, pick, num } = useI18n();
  const state = useAppState();
  const fmt = useFormat();
  const name = usePersonName();
  const incident = state.incidents.find((i) => i.id === id);
  if (!incident) return <Panel><EmptyState icon={SearchX} title={t("common.notFound")} text={t("common.notFoundText")} action={<LinkButton href="/app/incidents">{t("nav.incidents")}</LinkButton>} /></Panel>;

  const metric = incident.metric in METRIC_SPEC ? (incident.metric as Metric) : null;
  const spec = metric ? METRIC_SPEC[metric] : null;
  const chart = incidentWindow(incident, state.clock);
  const end = incident.resolvedAt === null ? state.clock : Math.min(state.clock, incident.resolvedAt + 60);
  const inspection = state.inspections.find((x) => x.id === incident.inspectionId);
  const equipment = state.equipment.find((e) => e.id === incident.equipmentId);
  const now = metric ? reading(incident.zone, metric, end, state.scenario) : null;
  const duration = (incident.resolvedAt ?? state.clock) - incident.detectedAt;

  return (
    <>
      <Link href="/app/incidents" className="mb-3 inline-flex min-h-8 items-center gap-1.5 text-sm font-medium text-teal hover:underline"><ArrowLeft size={16} />{t("nav.incidents")}</Link>
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-[26px] font-semibold text-forest sm:text-3xl">{pick(incident.title)}</h1>
          <p className="mt-1 text-mute">{incident.id}, {t("common.zone").toLowerCase()} {incident.zone}, {t("incidents.detected").toLowerCase()} {fmt.dateTime(incident.detectedAt)}</p>
        </div>
        <div className="flex flex-wrap gap-2"><SeverityTag severity={incident.severity} /><IncidentStatusTag status={incident.status} /></div>
      </div>
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
        <div className="space-y-5">
          <NextStep incident={incident} />
          {metric && spec && (
            <Panel title={<span className="flex flex-wrap items-center gap-3">{t(`metric.${metric}`)}<SimulatedTag kind="sensor" /></span>} action={<Link href={`/app/sensors?zone=${incident.zone}&metric=${metric}`} className="text-sm font-medium text-teal hover:underline">{t("incident.allReadings")}</Link>}>
              <LineChart height={250} unit={spec.unit} domain={metric === "humidity" ? [60, 100] : spec.scale} ariaLabel={t(`metric.${metric}`)} hint={t("common.chartHint")}
                limits={[{ value: incident.limit, label: `${t("incident.limit")} ${withUnit(num(incident.limit), spec.unit)}` }]} formatX={fmt.time} formatValue={(v) => num(v, v % 1 ? spec.digits : 0)}
                series={[{ id: "m", label: `${t("common.zone")} ${incident.zone}`, focus: true, points: series(incident.zone, metric, chart.from, chart.to, state.scenario, chart.step) }]} />
            </Panel>
          )}
          {inspection && (
            <Panel title={t("incident.observation")} action={<Tag tone={inspection.reviewed ? "ok" : "warning"}>{t(inspection.reviewed ? "inspection.reviewed" : "inspection.toReview")}</Tag>}>
              <p className="mb-3 text-sm text-mute">{name(inspection.by)}, {fmt.dateTime(inspection.at)}, {inspection.id}</p>
              <TranslatedText source={inspection.observation} />
              <div className="mt-4 flex flex-wrap gap-5">
                <ul className="min-w-56 flex-1 space-y-1.5 text-sm">
                  {INSPECTION_CHECKS.map((c) => { const r = inspection.checks[c.id]; return <li key={c.id} className="flex items-center justify-between gap-3 border-b border-line pb-1.5"><span>{pick(c.label)}</span><Tag tone={r === "ok" ? "ok" : r === "fail" ? "critical" : "warning"}>{t(`check.${r}`)}</Tag></li>; })}
                  {inspection.ventPosition !== null && <li className="flex justify-between gap-3 pt-0.5"><span>{t("inspection.vent")}</span><span className="font-semibold tabular-nums">{inspection.ventPosition}%</span></li>}
                </ul>
                {/* eslint-disable-next-line @next/next/no-img-element -- photo is a local data URL */}
                {inspection.photo && <img src={inspection.photo} alt={t("inspection.photo")} className="h-40 w-56 rounded-md object-cover" />}
              </div>
            </Panel>
          )}
          <Timeline incident={incident} />
        </div>
        <div className="space-y-5">
          <Panel title={t("incident.facts")}>
            <dl className="divide-y divide-line text-sm [&>div]:flex [&>div]:justify-between [&>div]:gap-4 [&>div]:py-2.5 [&_dd]:text-right [&_dd]:font-medium [&_dt]:text-mute">
              <div><dt>{t("incident.atDetection")}</dt><dd className="tabular-nums">{withUnit(num(incident.value, incident.value % 1 ? 1 : 0), incident.unit)}</dd></div>
              <div><dt>{t("incident.limit")}</dt><dd className="tabular-nums">{withUnit(num(incident.limit), incident.unit)}</dd></div>
              {now !== null && spec && <div><dt>{t(incident.status === "resolved" ? "incident.atClose" : "sensors.now")}</dt><dd data-testid="current-reading" className={clsx("tabular-nums", now > spec.max && "text-critical")}>{withUnit(num(now, spec.digits), spec.unit)}</dd></div>}
              <div><dt>{t("incident.confidence")}</dt><dd>{num(incident.confidence * 100)}%</dd></div>
              <div><dt>{t("incident.source")}</dt><dd>{t(`incident.source.${incident.source}`)}</dd></div>
              <div><dt>{t("incidents.assignee")}</dt><dd>{name(incident.assignee)}</dd></div>
              <div><dt>{t("incident.duration")}</dt><dd className="tabular-nums">{duration >= 1440 ? t("incident.days", { n: num(duration / 1440, 1) }) : duration >= 120 ? t("incident.hours", { n: num(duration / 60, 1) }) : t("incident.minutes", { n: num(duration) })}</dd></div>
            </dl>
          </Panel>
          {equipment && (
            <Panel title={t("incident.equipment")}>
              <Link href={`/app/equipment?id=${equipment.id}`} className="font-medium text-teal hover:underline">{pick(equipment.name)}</Link>
              <p className="text-sm text-mute">{equipment.model}, {num(equipment.runtimeHours)} {t("equipment.hours")}</p>
              {equipment.healthNote && <p className="mt-3 rounded-md bg-critical-soft px-3 py-2 text-sm text-critical">{pick(equipment.healthNote)}</p>}
            </Panel>
          )}
          {incident.knowledge.length > 0 && (
            <Panel title={t("incident.sources")}>
              <ul className="space-y-3 text-sm">{incident.knowledge.map((k) => <li key={k.sectionId} className="flex gap-2.5"><BookOpen size={17} className="mt-0.5 shrink-0 text-teal" /><Link href={`/app/assistant?section=${k.sectionId}`} className="hover:underline"><span className="block font-medium">{pick(k.sectionTitle)}</span><span className="text-mute">{pick(k.docTitle)}</span></Link></li>)}</ul>
            </Panel>
          )}
        </div>
      </div>
    </>
  );
}
