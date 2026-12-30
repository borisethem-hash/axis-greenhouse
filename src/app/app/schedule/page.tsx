"use client";

import clsx from "clsx";
import { ChevronRight, ClipboardList, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useFormat, useMe, usePersonName } from "@/components/app/hooks";
import { Button, EmptyState, Field, Modal, PageHeader, Panel, Segmented, Tag } from "@/components/ui";
import { toast } from "@/components/ui/toast";
import { onDuty } from "@/lib/domain/duty";
import { can } from "@/lib/domain/permissions";
import { START_OF_DAY_MINUTE, ZONES } from "@/lib/domain/sensors";
import { FIELD_STAFF, ROSTER, SHIFT_HOURS, weekdayAt } from "@/lib/domain/seed";
import type { Shift, Task, TaskKind, TaskStatus, ZoneId } from "@/lib/domain/types";
import { deleteTask, patchTask, saveTask, setShift } from "@/lib/store/actions";
import { useI18n, useRole } from "@/lib/store/prefs";
import { useAppState } from "@/lib/store/store";

const SHIFTS: Shift[] = ["early", "day", "late", "off"];
const SHIFT_CLASS: Record<Shift, string> = { early: "bg-warning-soft text-warning", day: "bg-teal-soft text-[#075f57]", late: "bg-forest text-white", off: "bg-white text-mute" };
const COLUMNS: TaskStatus[] = ["todo", "doing", "done"];

function TaskForm({ task, onClose }: { task: Task | null; onClose: () => void }) {
  const { t, lang } = useI18n();
  const state = useAppState();
  const name = usePersonName();
  const [title, setTitle] = useState(task ? task.title[lang] : "");
  const [kind, setKind] = useState<TaskKind>(task?.kind ?? "inspection");
  const [zone, setZone] = useState(task?.zone ?? "");
  const [assignee, setAssignee] = useState(task?.assignee ?? "");
  const [priority, setPriority] = useState<Task["priority"]>(task?.priority ?? "normal");
  // datetime-local values are treated as Sendai time.
  const toInput = (m: number) => new Date(state.anchor + m * 60_000 + 9 * 3600_000).toISOString().slice(0, 16);
  const [due, setDue] = useState(toInput(task?.due ?? Math.ceil((state.clock + 60) / 30) * 30 - (START_OF_DAY_MINUTE % 30)));
  const [touched, setTouched] = useState(false);
  const dueMinute = due ? Math.round((Date.parse(`${due}:00Z`) - 9 * 3600_000 - state.anchor) / 60_000) : NaN;
  const titleError = title.trim().length < 4 ? t("form.tooShort") : null;
  const dueError = Number.isNaN(dueMinute) ? t("form.required") : !task && dueMinute < state.clock ? t("form.past") : null;
  const offDuty = assignee !== "" && !Number.isNaN(dueMinute) && !onDuty(state, assignee, dueMinute);
  const submit = () => {
    setTouched(true);
    if (titleError || dueError) return;
    const text = title.trim();
    // An edited title replaces every language version, because one text cannot stand for three.
    const titles = task && text === task.title[lang] ? task.title : { en: text, nl: text, ja: text };
    saveTask({ id: task?.id, title: titles, kind, zone: (zone || null) as ZoneId | null, assignee: assignee || null, due: dueMinute, status: task?.status ?? "todo", priority, incidentId: task?.incidentId ?? null, equipmentId: task?.equipmentId ?? null });
    toast(t("schedule.saved"));
    onClose();
  };
  return (
    <Modal title={t(task ? "schedule.edit" : "schedule.new")} onClose={onClose}>
      <form className="space-y-4" noValidate onSubmit={(e) => { e.preventDefault(); submit(); }}>
        <Field label={t("schedule.title")} error={touched ? titleError : null}>{(p) => <input {...p} className="field" maxLength={120} value={title} onChange={(e) => setTitle(e.target.value)} />}</Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t("schedule.kind")}>{(p) => <select {...p} className="field" value={kind} onChange={(e) => setKind(e.target.value as TaskKind)}>{(["inspection", "maintenance", "crop", "cleaning"] as const).map((k) => <option key={k} value={k}>{t(`task.${k}`)}</option>)}</select>}</Field>
          <Field label={t("common.zone")}>{(p) => <select {...p} className="field" value={zone} onChange={(e) => setZone(e.target.value)}><option value="">{t("schedule.wholeSite")}</option>{ZONES.map((z) => <option key={z}>{z}</option>)}</select>}</Field>
          <Field label={t("schedule.due")} error={touched ? dueError : null}>{(p) => <input {...p} type="datetime-local" className="field" value={due} onChange={(e) => setDue(e.target.value)} />}</Field>
          <Field label={t("schedule.priority")}>{(p) => <select {...p} className="field" value={priority} onChange={(e) => setPriority(e.target.value as Task["priority"])}>{(["high", "normal", "low"] as const).map((k) => <option key={k} value={k}>{t(`priority.${k}`)}</option>)}</select>}</Field>
        </div>
        <Field label={t("incidents.assignee")} hint={offDuty ? t("schedule.offDuty") : undefined}>{(p) => <select {...p} className="field" value={assignee} onChange={(e) => setAssignee(e.target.value)}><option value="">{t("common.unassigned")}</option>{FIELD_STAFF.map((s) => <option key={s.id} value={s.id}>{name(s.id)}</option>)}</select>}</Field>
        <div className="flex flex-wrap justify-between gap-2 pt-2">
          <div className="flex gap-2"><Button type="submit">{t("common.save")}</Button><Button variant="ghost" onClick={onClose}>{t("common.cancel")}</Button></div>
          {task && <Button variant="danger" icon={Trash2} onClick={() => { deleteTask(task.id); toast(t("schedule.deleted")); onClose(); }}>{t("common.delete")}</Button>}
        </div>
      </form>
    </Modal>
  );
}

function Roster() {
  const { t, pick } = useI18n();
  const state = useAppState();
  const role = useRole();
  const name = usePersonName();
  const fmt = useFormat();
  const edit = can(role, "schedule.edit");
  const today = weekdayAt(state.anchor, state.clock);
  const dayMinute = (d: number) => state.clock + (d - today) * 1440;
  const cell = (person: string, d: number) => {
    const shift = state.shifts[person][d];
    const hours = shift === "off" ? "" : `${SHIFT_HOURS[shift][0]}–${SHIFT_HOURS[shift][1]}`;
    const label = `${name(person)}, ${fmt.weekday(dayMinute(d))}`;
    const cls = clsx("w-full rounded-sm px-1.5 py-1.5 text-center text-sm leading-tight", SHIFT_CLASS[shift]);
    return edit
      ? <select aria-label={label} value={shift} onChange={(e) => { setShift(person, d, e.target.value as Shift); toast(t("schedule.shiftSaved")); }} className={clsx(cls, "min-h-10 appearance-none border border-transparent hover:border-teal")}>{SHIFTS.map((s) => <option key={s} value={s} className="bg-white text-ink">{t(`shift.${s}`)}{s === "off" ? "" : ` ${SHIFT_HOURS[s][0]}–${SHIFT_HOURS[s][1]}`}</option>)}</select>
      : <div aria-label={label} className={cls}>{t(`shift.${shift}`)} <span className="tabular-nums">{hours}</span></div>;
  };
  return (
    <Panel flush className="mb-5" title={t("schedule.roster")} action={<p className="text-sm text-mute">{t(edit ? "schedule.rosterEdit" : "schedule.rosterView")}</p>}>
      <div className="overflow-x-auto border-t border-line">
        <table className="w-full min-w-[960px] border-collapse">
          <thead><tr><th scope="col" className="w-48 px-5 py-2 text-left text-[13px] font-medium text-mute">{t("schedule.person")}</th>{Array.from({ length: 7 }, (_, d) => <th key={d} scope="col" aria-current={d === today ? "date" : undefined} className={clsx("px-1.5 py-2 text-center text-[13px] font-medium", d === today ? "text-teal" : "text-mute")}>{fmt.weekday(dayMinute(d))}{d === today && <span className="block">{t("schedule.today")}</span>}</th>)}</tr></thead>
          <tbody className="divide-y divide-line">
            {ROSTER.map((p) => (
              <tr key={p.id}><th scope="row" className="px-5 py-2 text-left font-normal"><span className="block text-sm font-medium">{name(p.id)}</span><span className="text-[13px] text-mute">{pick(p.title)}</span></th>{Array.from({ length: 7 }, (_, d) => <td key={d} className={clsx("px-1.5 py-2", d === today && "bg-teal-soft/40")}>{cell(p.id, d)}</td>)}</tr>
            ))}
          </tbody>
        </table>
      </div>
    </Panel>
  );
}

export default function SchedulePage() {
  const { t, pick } = useI18n();
  const { tasks, clock } = useAppState();
  const role = useRole();
  const me = useMe();
  const fmt = useFormat();
  const name = usePersonName();
  const [who, setWho] = useState<"all" | "mine" | "open">(role === "technician" ? "mine" : "all");
  const [form, setForm] = useState<{ task: Task | null } | null>(null);
  const manage = can(role, "task.manage");
  const list = tasks.filter((x) => who === "all" || (who === "mine" ? x.assignee === me.id : x.assignee === null)).sort((a, b) => a.due - b.due);

  return (
    <>
      <PageHeader title={t("nav.schedule")} lead={t("schedule.lead")} actions={manage && <Button icon={Plus} onClick={() => setForm({ task: null })}>{t("schedule.new")}</Button>} />
      <Roster />
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-semibold">{t("schedule.tasks")}</h2>
        <Segmented label={t("schedule.filter")} value={who} onChange={setWho} options={[{ value: "all", label: t("common.all") }, ...(role === "technician" ? [{ value: "mine" as const, label: t("schedule.mine") }] : []), { value: "open", label: t("common.unassigned") }]} />
      </div>
      {list.length === 0 ? <Panel><EmptyState icon={ClipboardList} title={t("schedule.empty")} action={<Button variant="secondary" onClick={() => setWho("all")}>{t("schedule.showAll")}</Button>} /></Panel> : (
        <div className="grid items-start gap-5 lg:grid-cols-3">
          {COLUMNS.map((c) => {
            const col = list.filter((x) => x.status === c);
            return (
              <section key={c} aria-label={t(`task.status.${c}`)} className="rounded-lg bg-mist p-3">
                <h3 className="flex justify-between px-2 pb-2 font-semibold"><span>{t(`task.status.${c}`)}</span><span className="text-mute tabular-nums">{col.length}</span></h3>
                <ul className="space-y-2.5">
                  {col.map((x) => {
                    const mayMove = manage || x.assignee === me.id;
                    return (
                      <li key={x.id} className="rounded-md border border-line bg-white p-3.5">
                        <div className="flex items-start justify-between gap-2">
                          {manage ? <button type="button" onClick={() => setForm({ task: x })} className="text-left font-medium hover:underline">{pick(x.title)}</button> : <p className="font-medium">{pick(x.title)}</p>}
                          {x.priority === "high" && x.status !== "done" && <Tag tone="warning">{t("priority.high")}</Tag>}
                        </div>
                        <p className="mt-1 text-sm text-mute">{t(`task.${x.kind}`)}{x.zone && `, ${t("common.zone").toLowerCase()} ${x.zone}`}</p>
                        <p className={clsx("text-sm", x.status !== "done" && x.due < clock ? "font-medium text-critical" : "text-mute")}>{fmt.dateTime(x.due)}{x.status !== "done" && x.due < clock && ` (${t("schedule.overdue")})`}</p>
                        <div className="mt-3 flex flex-wrap items-center gap-2">
                          {manage
                            ? <select aria-label={`${t("incidents.assignee")}: ${pick(x.title)}`} value={x.assignee ?? ""} onChange={(e) => { patchTask(x.id, { assignee: e.target.value || null }); toast(t("schedule.saved")); }} className="field min-h-9 w-auto flex-1 py-1 text-sm"><option value="">{t("common.unassigned")}</option>{FIELD_STAFF.map((s) => <option key={s.id} value={s.id}>{name(s.id)}</option>)}</select>
                            : <span className="flex-1 text-sm">{name(x.assignee)}</span>}
                          {mayMove && c !== "done" && (x.incidentId && x.kind === "inspection"
                            ? <Link href={`/app/inspections/new?incident=${x.incidentId}`} className="inline-flex min-h-9 items-center gap-1 rounded-md px-2 text-sm font-medium text-teal hover:bg-mist">{t("schedule.inspect")}<ChevronRight size={16} /></Link>
                            : <Button small variant="ghost" onClick={() => patchTask(x.id, { status: c === "todo" ? "doing" : "done" })}>{t(c === "todo" ? "schedule.start" : "schedule.finish")}</Button>)}
                          {mayMove && c === "done" && !x.incidentId && <Button small variant="ghost" onClick={() => patchTask(x.id, { status: "todo" })}>{t("schedule.reopen")}</Button>}
                        </div>
                      </li>
                    );
                  })}
                  {col.length === 0 && <li className="px-2 py-4 text-sm text-mute">{t("schedule.columnEmpty")}</li>}
                </ul>
              </section>
            );
          })}
        </div>
      )}
      {form && <TaskForm task={form.task} onClose={() => setForm(null)} />}
    </>
  );
}
