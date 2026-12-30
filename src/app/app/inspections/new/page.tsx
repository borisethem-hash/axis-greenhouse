"use client";

import clsx from "clsx";
import { ArrowLeft, Camera, ImageOff, Send, X } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useRef, useState } from "react";
import { DemoTarget } from "@/components/app/DemoTarget";
import { useFormat, useMe } from "@/components/app/hooks";
import { Button, Field, PageHeader, Panel, SimulatedTag } from "@/components/ui";
import { toast } from "@/components/ui/toast";
import { OBSERVATION_PHRASES } from "@/lib/domain/phrases";
import { METRIC_SPEC, metricHealth, METRICS, reading, ventPosition, ZONES } from "@/lib/domain/sensors";
import { INSPECTION_CHECKS } from "@/lib/domain/seed";
import { LANGS, type CheckResult, type Lang, type ZoneId } from "@/lib/domain/types";
import { LANG_NAME, withUnit } from "@/lib/i18n";
import { submitInspection } from "@/lib/store/actions";
import { useI18n, useRole } from "@/lib/store/prefs";
import { useAppState } from "@/lib/store/store";

const RESULTS: CheckResult[] = ["ok", "attention", "fail"];

/** Shrinks a photo in the browser; it is stored locally and never uploaded. */
async function shrink(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const f = Math.min(1, 640 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * f);
  canvas.height = Math.round(bitmap.height * f);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return canvas.toDataURL("image/jpeg", 0.72);
}

export default function NewInspectionPage() {
  const { t, pick, num } = useI18n();
  const state = useAppState();
  const role = useRole();
  const me = useMe();
  const fmt = useFormat();
  const router = useRouter();
  const params = useSearchParams();
  const incident = state.incidents.find((i) => i.id === params.get("incident") && i.status !== "resolved") ?? null;
  const task = state.tasks.find((x) => (incident ? x.incidentId === incident.id : x.id === params.get("task"))) ?? null;
  const [zone, setZone] = useState<ZoneId>(incident?.zone ?? task?.zone ?? "B3");
  const [checks, setChecks] = useState<Record<string, CheckResult>>({});
  const [vent, setVent] = useState("");
  const [language, setLanguage] = useState<Lang>("ja");
  const [text, setText] = useState("");
  const [photo, setPhoto] = useState<string | null>(null);
  const [photoError, setPhotoError] = useState(false);
  const [touched, setTouched] = useState(false);
  const file = useRef<HTMLInputElement>(null);

  const ventNumber = vent.trim() === "" ? null : Number(vent);
  const missing = INSPECTION_CHECKS.filter((c) => !checks[c.id]).length;
  const errors = {
    checks: missing ? t("inspection.missing", { n: missing }) : null,
    vent: ventNumber !== null && !(ventNumber >= 0 && ventNumber <= 100) ? t("inspection.ventRange") : null,
    text: text.trim().length < 5 ? t("form.tooShort") : null,
  };
  const phrases = OBSERVATION_PHRASES.map((p) => p[language]);
  const togglePhrase = (p: string) => {
    const joiner = language === "ja" ? "" : " ";
    setText((cur) => (cur.includes(p) ? cur.replace(p, "").replace(/\s{2,}/g, " ").trim() : `${cur.trimEnd()}${cur.trim() ? joiner : ""}${p}`));
  };
  const actual = ventPosition(zone, state.clock, state.scenario);

  const submit = () => {
    setTouched(true);
    if (errors.checks || errors.vent || errors.text) return;
    const id = submitInspection({ by: role === "technician" ? me.id : incident?.assignee ?? me.id, zone, incidentId: incident?.id ?? null, taskId: task?.id ?? null, checks, ventPosition: ventNumber, observation: { lang: language, text: text.trim() }, photo });
    toast(t("inspection.submitted", { id }));
    router.push(incident ? `/app/incidents/${incident.id}` : "/app/inspections");
  };

  return (
    <>
      <Link href="/app/inspections" className="mb-3 inline-flex min-h-8 items-center gap-1.5 text-sm font-medium text-teal hover:underline"><ArrowLeft size={16} />{t("nav.inspections")}</Link>
      <PageHeader title={t("inspection.formTitle", { zone })} lead={incident ? `${incident.id}, ${pick(incident.title)}` : task ? pick(task.title) : t("inspection.formLead")} />
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,34rem)_minmax(0,1fr)]">
        <form noValidate className="space-y-6 rounded-lg border border-line bg-white p-5" onSubmit={(e) => { e.preventDefault(); submit(); }}>
          {!incident && <Field label={t("common.zone")}>{(p) => <select {...p} className="field" value={zone} onChange={(e) => setZone(e.target.value as ZoneId)}>{ZONES.map((z) => <option key={z}>{z}</option>)}</select>}</Field>}
          <fieldset aria-describedby="checks-error">
            <legend className="mb-2 font-semibold">{t("inspection.checks")}</legend>
            <div className="space-y-3">
              {INSPECTION_CHECKS.map((c) => (
                <div key={c.id} role="radiogroup" aria-label={pick(c.label)}>
                  <p className="mb-1.5 text-sm">{pick(c.label)}</p>
                  <div className="grid grid-cols-3 gap-2">
                    {RESULTS.map((r) => (
                      <label key={r} data-check={`${c.id}-${r}`} className={clsx("flex min-h-12 cursor-pointer items-center justify-center rounded-md border px-1 text-center text-sm font-medium has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-teal",
                        checks[c.id] === r ? (r === "ok" ? "border-teal bg-teal text-white" : r === "attention" ? "border-warning bg-warning text-white" : "border-critical bg-critical text-white") : "border-[#b9c5bd] hover:bg-mist")}>
                        <input type="radio" name={c.id} className="sr-only" checked={checks[c.id] === r} onChange={() => setChecks({ ...checks, [c.id]: r })} />{t(`check.${r}`)}
                      </label>
                    ))}
                  </div>
                </div>
              ))}
            </div>
            <p id="checks-error" className="mt-1.5 text-sm text-critical">{touched && errors.checks}</p>
          </fieldset>
          <Field label={t("inspection.ventMeasured")} hint={t("inspection.optional")} error={touched ? errors.vent : null}>{(p) => <div className="flex items-center gap-2"><input {...p} type="number" inputMode="numeric" min={0} max={100} className="field w-28" value={vent} onChange={(e) => setVent(e.target.value)} /><span>%</span></div>}</Field>
          <div className="space-y-3">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <p className="font-semibold">{t("inspection.observation")}</p>
              <label className="flex items-center gap-2 text-sm">{t("inspection.language")}<select className="field min-h-9 w-auto py-1 text-sm" value={language} onChange={(e) => { setLanguage(e.target.value as Lang); setText(""); }}>{LANGS.map((l) => <option key={l} value={l}>{LANG_NAME[l]}</option>)}</select></label>
            </div>
            <div className="flex flex-wrap gap-2" lang={language}>
              {phrases.map((p, i) => <button key={i} type="button" data-phrase={i} aria-pressed={text.includes(p)} onClick={() => togglePhrase(p)} className={clsx("min-h-9 rounded-md border px-3 py-1.5 text-left text-sm", text.includes(p) ? "border-teal bg-teal-soft font-medium" : "border-[#b9c5bd] hover:bg-mist")}>{p}</button>)}
            </div>
            <Field label={t("inspection.text")} hint={t("inspection.textHint")} error={touched ? errors.text : null}>{(p) => <textarea {...p} lang={language} rows={5} maxLength={1200} className="field" value={text} onChange={(e) => setText(e.target.value)} />}</Field>
          </div>
          <div>
            <p className="mb-2 font-semibold">{t("inspection.photo")}</p>
            <input ref={file} type="file" accept="image/*" capture="environment" className="sr-only" tabIndex={-1} aria-hidden="true" onChange={async (e) => {
              const f = e.target.files?.[0];
              e.target.value = "";
              if (!f) return;
              try { setPhoto(await shrink(f)); setPhotoError(false); } catch { setPhotoError(true); }
            }} />
            {photo ? (
              <div className="relative w-fit">
                {/* eslint-disable-next-line @next/next/no-img-element -- local data URL */}
                <img src={photo} alt={t("inspection.photo")} className="max-h-52 rounded-md" />
                <button type="button" onClick={() => setPhoto(null)} aria-label={t("inspection.removePhoto")} className="absolute top-2 right-2 grid size-10 place-items-center rounded-full bg-white shadow"><X size={18} /></button>
              </div>
            ) : <Button variant="secondary" icon={Camera} onClick={() => file.current?.click()}>{t("inspection.addPhoto")}</Button>}
            {photoError && <p role="alert" className="mt-2 flex items-center gap-2 text-sm text-critical"><ImageOff size={16} />{t("inspection.photoError")}</p>}
          </div>
          <DemoTarget step="inspect"><Button type="submit" icon={Send} className="w-full" data-testid="submit-inspection">{t("inspection.submit")}</Button></DemoTarget>
        </form>
        <Panel title={<span className="flex flex-wrap items-center gap-3">{t("inspection.live", { zone })}<SimulatedTag kind="sensor" /></span>}>
          <ul className="divide-y divide-line text-sm">
            {METRICS.map((m) => { const v = reading(zone, m, state.clock, state.scenario); return <li key={m} className="flex justify-between gap-4 py-2.5"><span>{t(`metric.${m}`)}</span><span className={clsx("font-semibold tabular-nums", metricHealth(m, v) !== "ok" && "text-critical")}>{withUnit(num(v, METRIC_SPEC[m].digits), METRIC_SPEC[m].unit)}</span></li>; })}
            <li className="flex justify-between gap-4 py-2.5"><span>{t("dash.vent")}</span><span className={clsx("font-semibold tabular-nums", Math.abs(actual.actual - actual.target) > 5 && "text-critical")}>{actual.actual}% ({t("dash.ventTarget", { value: actual.target })})</span></li>
          </ul>
          <p className="mt-3 text-sm text-mute">{t("inspection.liveNote", { time: fmt.time(state.clock) })}</p>
        </Panel>
      </div>
    </>
  );
}
