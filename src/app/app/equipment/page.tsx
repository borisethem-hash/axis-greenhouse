"use client";

import clsx from "clsx";
import { CalendarPlus, Check, Download, LifeBuoy, SearchX } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { useFormat, useMe, usePersonName } from "@/components/app/hooks";
import { TranslatedText } from "@/components/app/TranslatedText";
import { Button, EmptyState, Field, LinkButton, Modal, PageHeader, Panel, Tag } from "@/components/ui";
import { toast } from "@/components/ui/toast";
import { saveCsv } from "@/lib/client/download";
import { can } from "@/lib/domain/permissions";
import { FIELD_STAFF } from "@/lib/domain/seed";
import type { Equipment, EquipmentCategory } from "@/lib/domain/types";
import { completeService, saveTask } from "@/lib/store/actions";
import { useI18n, useRole } from "@/lib/store/prefs";
import { useAppState } from "@/lib/store/store";

const CATEGORIES: EquipmentCategory[] = ["ventilation", "climate", "irrigation", "lighting", "sensing", "energy"];

function Detail({ item }: { item: Equipment }) {
  const { t, pick, num, lang } = useI18n();
  const role = useRole();
  const me = useMe();
  const { clock, tasks } = useAppState();
  const fmt = useFormat();
  const name = usePersonName();
  const [modal, setModal] = useState<"plan" | "done" | null>(null);
  const [who, setWho] = useState("sho");
  const [days, setDays] = useState("1");
  const [note, setNote] = useState("");
  const [touched, setTouched] = useState(false);
  const daysNumber = Number(days);
  const daysError = Number.isInteger(daysNumber) && daysNumber >= 0 && daysNumber <= 365 && days !== "" ? null : t("equipment.daysError");
  const planned = tasks.find((x) => x.equipmentId === item.id && x.kind === "maintenance" && x.status !== "done");
  const left = Math.ceil((item.nextService - clock) / 1440);
  const used = Math.min(100, Math.max(0, (1 - (item.nextService - clock) / (item.serviceIntervalDays * 1440)) * 100));
  return (
    <Panel title={pick(item.name)} action={<Tag tone={item.health}>{t(`health.${item.health}`)}</Tag>} className="xl:sticky xl:top-22">
      {item.healthNote && <p className={clsx("mb-4 rounded-md px-4 py-2.5 text-sm", item.health === "critical" ? "bg-critical-soft text-critical" : "bg-warning-soft text-warning")}>{pick(item.healthNote)}</p>}
      <dl className="grid grid-cols-2 gap-x-6 gap-y-3 text-sm">
        {([[t("equipment.model"), item.model], [t("common.zone"), item.zone ?? t("schedule.wholeSite")], [t("equipment.installed"), item.installed], [t("equipment.runtime"), `${num(item.runtimeHours)} ${t("equipment.hours")}`]] as const).map(([k, v]) => <div key={k}><dt className="text-mute">{k}</dt><dd className="font-medium">{v}</dd></div>)}
      </dl>
      <div className="mt-5 border-t border-line pt-4">
        <div className="flex justify-between gap-3 text-sm"><span className="font-medium">{t("equipment.next")}</span><span className={clsx("tabular-nums", left < 0 && "font-semibold text-critical")}>{fmt.date(item.nextService)} ({left < 0 ? t("equipment.late", { n: -left }) : t("equipment.inDays", { n: left })})</span></div>
        <div className="mt-2 h-2 overflow-hidden rounded-sm bg-mist"><div className={clsx("h-full", left < 0 ? "bg-critical" : "bg-teal")} style={{ width: `${used}%` }} /></div>
        <p className="mt-1.5 text-sm text-mute">{t("equipment.interval", { n: item.serviceIntervalDays })}{planned && `. ${t("equipment.planned", { id: planned.id, name: name(planned.assignee) })}`}</p>
      </div>
      {can(role, "equipment.manage") && <div className="mt-4 flex flex-wrap gap-2"><Button small icon={CalendarPlus} variant="secondary" disabled={!!planned} onClick={() => setModal("plan")}>{t("equipment.plan")}</Button><Button small icon={Check} onClick={() => setModal("done")}>{t("equipment.log")}</Button>{can(role, "ticket.create") && <LinkButton small variant="ghost" icon={LifeBuoy} href="/app/support/new">{t("support.new")}</LinkButton>}</div>}
      <h3 className="mt-6 mb-2 font-semibold">{t("equipment.history")}</h3>
      <ul className="divide-y divide-line border-t border-line text-sm">{item.history.map((h, i) => <li key={i} className="py-3"><p className="font-medium">{pick(h.summary)}</p><p className="text-mute">{fmt.date(h.at)}, {name(h.by)}</p>{h.note && <div className="mt-1.5"><TranslatedText source={h.note} /></div>}</li>)}</ul>
      {modal === "plan" && (
        <Modal title={t("equipment.plan")} onClose={() => setModal(null)}>
          <form noValidate className="space-y-4" onSubmit={(e) => {
            e.preventDefault();
            setTouched(true);
            if (daysError) return;
            const id = saveTask({ title: { en: `Service ${item.name.en}`, nl: `Onderhoud ${item.name.nl}`, ja: `${item.name.ja}の点検` }, kind: "maintenance", zone: item.zone, assignee: who, due: clock + Math.max(daysNumber * 1440, 60), status: "todo", priority: item.health === "ok" ? "normal" : "high", incidentId: null, equipmentId: item.id });
            toast(t("equipment.plannedToast", { id }));
            setModal(null);
          }}>
            <p className="text-mute">{pick(item.name)}, {item.model}</p>
            <Field label={t("incidents.assignee")}>{(p) => <select {...p} className="field" value={who} onChange={(e) => setWho(e.target.value)}>{FIELD_STAFF.map((s) => <option key={s.id} value={s.id}>{name(s.id)}, {pick(s.title)}</option>)}</select>}</Field>
            <Field label={t("equipment.days")} error={touched ? daysError : null}>{(p) => <input {...p} type="number" min={0} max={365} className="field w-32" value={days} onChange={(e) => setDays(e.target.value)} />}</Field>
            <Button type="submit">{t("equipment.planSave")}</Button>
          </form>
        </Modal>
      )}
      {modal === "done" && (
        <Modal title={t("equipment.log")} onClose={() => setModal(null)}>
          <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); completeService(item.id, me.id, note.trim() ? { lang, text: note.trim() } : null); toast(t("equipment.logged")); setNote(""); setModal(null); }}>
            <p className="text-mute">{t("equipment.logText", { n: item.serviceIntervalDays })}</p>
            <Field label={t("equipment.note")} hint={t("inspection.optional")}>{(p) => <textarea {...p} rows={3} maxLength={500} className="field" value={note} onChange={(e) => setNote(e.target.value)} />}</Field>
            <Button type="submit">{t("equipment.logSave")}</Button>
          </form>
        </Modal>
      )}
    </Panel>
  );
}

export default function EquipmentPage() {
  const { t, pick, num } = useI18n();
  const { equipment, clock } = useAppState();
  const fmt = useFormat();
  const router = useRouter();
  const params = useSearchParams();
  const [category, setCategory] = useState<EquipmentCategory | "all">("all");
  const [attention, setAttention] = useState(false);
  const rank = { critical: 0, warning: 1, ok: 2 };
  const list = equipment.filter((e) => (category === "all" || e.category === category) && (!attention || e.health !== "ok" || e.nextService < clock)).sort((a, b) => rank[a.health] - rank[b.health] || a.nextService - b.nextService);
  const selected = equipment.find((e) => e.id === params.get("id")) ?? list[0] ?? equipment[0];
  const open = (id: string) => {
    router.replace(`/app/equipment?id=${id}`, { scroll: false });
    if (window.innerWidth < 1280) document.getElementById("equipment-detail")?.scrollIntoView();
  };
  return (
    <>
      <PageHeader title={t("nav.equipment")} lead={t("equipment.lead")} actions={<Button variant="secondary" icon={Download} onClick={() => {
        saveCsv("axis-equipment.csv", ["id", "name", "model", "category", "zone", "status", "runtime h", "next service", "source"], list.map((e) => [e.id, pick(e.name), e.model, e.category, e.zone ?? "site", e.health, e.runtimeHours, fmt.date(e.nextService), "simulated"]));
        toast(t("common.exported"));
      }}>{t("common.exportCsv")}</Button>} />
      <div className="mb-5 flex flex-wrap items-center gap-4">
        <CategoryFilter value={category} onChange={setCategory} />
        <label className="flex min-h-10 items-center gap-2 text-sm"><input type="checkbox" className="size-4 accent-teal" checked={attention} onChange={(e) => setAttention(e.target.checked)} />{t("equipment.attention")}</label>
      </div>
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
        <Panel flush>
          {list.length === 0 ? <EmptyState icon={SearchX} title={t("common.noResults")} action={<Button variant="secondary" onClick={() => { setCategory("all"); setAttention(false); }}>{t("common.clearFilters")}</Button>} /> : (
            <ul className="divide-y divide-line">{list.map((e) => (
              <li key={e.id}><button type="button" onClick={() => open(e.id)} aria-pressed={e.id === selected.id} className={clsx("flex w-full flex-wrap items-center gap-x-4 gap-y-1 border-l-4 px-5 py-3.5 text-left hover:bg-paper", e.id === selected.id ? "border-teal bg-paper" : "border-transparent")}>
                <span className="min-w-44 flex-1"><span className="block font-medium">{pick(e.name)}</span><span className="text-sm text-mute">{e.model}, {t(`category.${e.category}`)}, {num(e.runtimeHours)} {t("equipment.hours")}</span></span>
                <span className={clsx("text-sm tabular-nums", e.nextService < clock ? "font-medium text-critical" : "text-mute")}>{fmt.day(e.nextService)}</span><Tag tone={e.health}>{t(`health.${e.health}`)}</Tag>
              </button></li>))}</ul>
          )}
        </Panel>
        <div id="equipment-detail" className="scroll-mt-20 xl:h-full"><Detail key={selected.id} item={selected} /></div>
      </div>
    </>
  );
}

function CategoryFilter({ value, onChange }: { value: EquipmentCategory | "all"; onChange: (v: EquipmentCategory | "all") => void }) {
  const { t } = useI18n();
  return <select aria-label={t("equipment.category")} className="field w-auto" value={value} onChange={(e) => onChange(e.target.value as EquipmentCategory | "all")}><option value="all">{t("equipment.allCategories")}</option>{CATEGORIES.map((c) => <option key={c} value={c}>{t(`category.${c}`)}</option>)}</select>;
}
