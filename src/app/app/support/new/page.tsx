"use client";

import { ArrowLeft, Languages, Lock, Send } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { DemoTarget } from "@/components/app/DemoTarget";
import { useMe } from "@/components/app/hooks";
import { Button, EmptyState, ErrorState, Field, PageHeader, Panel, SimulatedTag, Tag } from "@/components/ui";
import { toast } from "@/components/ui/toast";
import { post } from "@/lib/client/api";
import { can } from "@/lib/domain/permissions";
import { TICKET_PHRASES } from "@/lib/domain/phrases";
import { METRIC_SPEC, reading, ventPosition } from "@/lib/domain/sensors";
import { SITE } from "@/lib/domain/seed";
import type { Incident, Inspection, Lang, Localized, Metric, TranslationResult } from "@/lib/domain/types";
import { LANG_NAME, localiseValue, withUnit } from "@/lib/i18n";
import { createTicket } from "@/lib/store/actions";
import { useI18n, useRole } from "@/lib/store/prefs";
import { useAppState } from "@/lib/store/store";

/** Drafts the Japanese request from recorded facts; the observation is quoted word for word. */
function draft(incident: Incident, inspection: Inspection | undefined): string {
  const p = TICKET_PHRASES;
  const lines = [
    p.greeting.ja,
    incident.metric === "humidity" ? p.problem.ja.replace("B3", incident.zone) + p.values.ja.replace("93.4", String(incident.value)).replace("85", String(incident.limit)) : incident.title.ja + "。",
  ];
  if (inspection?.observation.lang === "ja") lines.push(p.findings.ja, inspection.observation.text);
  lines.push(p.request.ja);
  return lines.join("\n");
}

export default function NewTicketPage() {
  const { t, pick, num, lang } = useI18n();
  const role = useRole();
  const me = useMe();
  const state = useAppState();
  const router = useRouter();
  const params = useSearchParams();
  const incident = state.incidents.find((i) => i.id === params.get("incident")) ?? null;
  const inspection = state.inspections.find((x) => x.id === incident?.inspectionId);
  const [equipmentId, setEquipmentId] = useState(incident?.equipmentId ?? "RV-B3");
  const [subject, setSubject] = useState(incident ? `${incident.zone}: ${pick(incident.title)}` : "");
  const [priority, setPriority] = useState<"urgent" | "normal" | "low">(incident?.severity === "critical" ? "urgent" : "normal");
  const [body, setBody] = useState(incident ? draft(incident, inspection) : "");
  const [translation, setTranslation] = useState("");
  const [result, setResult] = useState<TranslationResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [touched, setTouched] = useState(false);
  const source: Lang = "ja";

  if (!can(role, "ticket.create")) return <Panel><EmptyState icon={Lock} title={t("support.managerOnly")} /></Panel>;

  const equipment = state.equipment.find((e) => e.id === equipmentId) ?? state.equipment[0];
  const metric = incident && incident.metric in METRIC_SPEC ? (incident.metric as Metric) : null;
  const vent = incident ? ventPosition(incident.zone, state.clock, state.scenario) : null;
  const l = (en: string, nl: string, ja: string): Localized => ({ en, nl, ja });
  const evidence: { label: Localized; value: string }[] = [
    { label: l("Model", "Model", "型式"), value: equipment.model },
    { label: l("Installed", "Geïnstalleerd", "設置年月"), value: equipment.installed },
    { label: l("Runtime", "Draaiuren", "稼働時間"), value: `${equipment.runtimeHours} h` },
    ...(incident && metric ? [
      { label: l("Value at detection", "Waarde bij detectie", "検知時の値"), value: withUnit(incident.value, incident.unit) },
      { label: l("Current value", "Huidige waarde", "現在の値"), value: withUnit(reading(incident.zone, metric, state.clock, state.scenario), incident.unit) },
    ] : []),
    ...(incident && vent && metric === "humidity" ? [{ label: l("Vent position (actual / commanded)", "Raamstand (werkelijk / ingesteld)", "天窓開度（実測／指令）"), value: `${inspection?.ventPosition ?? vent.actual}% / ${vent.target}%` }] : []),
  ];
  const errors = { subject: subject.trim().length < 5 ? t("form.tooShort") : null, body: body.trim().length < 10 ? t("form.tooShort") : null, translation: !translation.trim() ? t("support.needTranslation") : null };
  const untranslated = result?.segments.filter((s) => !s.matched).length ?? 0;

  const translate = async () => {
    setBusy(true);
    setError(null);
    try {
      const r = await post<TranslationResult>("/api/ai/translate", { text: body, from: source, to: "nl" });
      setResult(r);
      setTranslation(r.text);
    } catch (e) {
      setError(e);
    } finally {
      setBusy(false);
    }
  };
  const submit = () => {
    setTouched(true);
    if (errors.subject || errors.body || errors.translation) return;
    const text = subject.trim();
    const same = incident && text === `${incident.zone}: ${pick(incident.title)}`;
    const id = createTicket({
      subject: same ? { en: `${incident.zone}: ${incident.title.en}`, nl: `${incident.zone}: ${incident.title.nl}`, ja: `${incident.zone}：${incident.title.ja}` } : { en: text, nl: text, ja: text },
      equipmentId, incidentId: incident?.id ?? null, priority, evidence, body: { lang: source, text: body.trim() }, translation: { lang: "nl", text: translation.trim() }, by: me.id,
    });
    toast(t("support.sentToast", { id }));
    router.push(`/app/support/${id}`);
  };

  return (
    <>
      <Link href={incident ? `/app/incidents/${incident.id}` : "/app/support"} className="mb-3 inline-flex min-h-8 items-center gap-1.5 text-sm font-medium text-teal hover:underline"><ArrowLeft size={16} />{incident ? incident.id : t("nav.support")}</Link>
      <PageHeader title={t("support.new")} lead={t("support.newLead", { supplier: SITE.supplier })} />
      <form noValidate className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.9fr)_minmax(0,1fr)]" onSubmit={(e) => { e.preventDefault(); submit(); }}>
        <Panel>
          <div className="space-y-5">
            <div className="grid gap-4 md:grid-cols-[1fr_11rem]">
              <Field label={t("support.subject")} error={touched ? errors.subject : null}>{(p) => <input {...p} className="field" maxLength={140} value={subject} onChange={(e) => setSubject(e.target.value)} />}</Field>
              <Field label={t("schedule.priority")}>{(p) => <select {...p} className="field" value={priority} onChange={(e) => setPriority(e.target.value as typeof priority)}>{(["urgent", "normal", "low"] as const).map((k) => <option key={k} value={k}>{t(`ticket.priority.${k}`)}</option>)}</select>}</Field>
            </div>
            <div className="grid gap-5 lg:grid-cols-2">
              <Field label={t("support.original", { language: LANG_NAME[source] })} hint={incident ? t("support.draftHint") : undefined} error={touched ? errors.body : null}>{(p) => <textarea {...p} lang={source} rows={12} maxLength={3000} className="field" value={body} onChange={(e) => { setBody(e.target.value); setTranslation(""); setResult(null); }} />}</Field>
              <div>
                <Field label={t("support.translation", { language: LANG_NAME.nl })} hint={t("support.translationHint")} error={touched ? errors.translation : null}>{(p) => <textarea {...p} lang="nl" rows={12} maxLength={4000} aria-busy={busy} data-testid="ticket-translation" placeholder={busy ? t("support.translating") : t("support.translationEmpty")} className="field" value={translation} onChange={(e) => setTranslation(e.target.value)} />}</Field>
                {result && <div className="mt-2 flex flex-wrap items-center gap-2"><SimulatedTag /><Tag tone={untranslated ? "warning" : "ok"}>{t("translate.confidence", { n: num(result.confidence * 100) })}</Tag></div>}
                {untranslated > 0 && <p className="mt-2 text-sm text-warning">{t("translate.unknown", { n: untranslated })}</p>}
              </div>
            </div>
            {error !== null && <ErrorState error={error} onRetry={translate} />}
            <DemoTarget step="ticket" className="w-fit">
              {translation ? <Button type="submit" icon={Send} data-testid="send-ticket">{t("support.send")}</Button> : <Button icon={Languages} loading={busy} disabled={body.trim().length < 10} onClick={translate} data-testid="translate-ticket">{t("support.translate")}</Button>}
            </DemoTarget>
            <p className="text-sm text-mute">{t("support.notSent")}</p>
          </div>
        </Panel>
        <Panel title={t("support.evidence")}>
          <Field label={t("support.equipment")}>{(p) => <select {...p} className="field" value={equipmentId} onChange={(e) => setEquipmentId(e.target.value)}>{state.equipment.map((e) => <option key={e.id} value={e.id}>{pick(e.name)} ({e.model})</option>)}</select>}</Field>
          <dl className="mt-3 divide-y divide-line text-sm">{evidence.map((e) => <div key={e.label.en} className="flex justify-between gap-4 py-2.5"><dt className="text-mute">{pick(e.label)}</dt><dd className="text-right font-medium tabular-nums">{localiseValue(e.value, lang)}</dd></div>)}</dl>
          {incident && incident.knowledge.length > 0 && <div className="mt-3 border-t border-line pt-3 text-sm"><p className="text-mute">{t("incident.sources")}</p>{incident.knowledge.map((k) => <p key={k.sectionId} className="mt-1 font-medium">{pick(k.sectionTitle)}</p>)}</div>}
        </Panel>
      </form>
    </>
  );
}
