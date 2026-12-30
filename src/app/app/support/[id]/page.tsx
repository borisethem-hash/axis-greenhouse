"use client";

import clsx from "clsx";
import { ArrowLeft, Check, Languages, SearchX, Send } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useRef, useState } from "react";
import { DemoTarget } from "@/components/app/DemoTarget";
import { useFormat, useMe, usePersonName } from "@/components/app/hooks";
import { TicketStatusTag } from "@/components/app/IncidentBits";
import { TranslatedText } from "@/components/app/TranslatedText";
import { Avatar, Button, EmptyState, ErrorState, Field, LinkButton, Panel, SimulatedTag, Tag } from "@/components/ui";
import { toast } from "@/components/ui/toast";
import { post } from "@/lib/client/api";
import { can } from "@/lib/domain/permissions";
import { demoReply, GENERAL_PHRASES, REPLY_PHRASES } from "@/lib/domain/phrases";
import { personById, SITE } from "@/lib/domain/seed";
import type { Lang, Ticket, TranslationResult } from "@/lib/domain/types";
import { localiseValue } from "@/lib/i18n";
import { addTicketMessage, closeTicket } from "@/lib/store/actions";
import { useI18n, useRole } from "@/lib/store/prefs";
import { useAppState } from "@/lib/store/store";

function Reply({ ticket }: { ticket: Ticket }) {
  const { t, num } = useI18n();
  const role = useRole();
  const me = useMe();
  const support = role === "support";
  const from: Lang = support ? "nl" : "ja", to: Lang = support ? "ja" : "nl";
  const phrases = support ? REPLY_PHRASES : [GENERAL_PHRASES[14], GENERAL_PHRASES[17], GENERAL_PHRASES[1]];
  const [text, setText] = useState(support && ticket.incidentId && ticket.status === "new" ? demoReply("nl") : "");
  const [preview, setPreview] = useState<TranslationResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [touched, setTouched] = useState(false);
  const actions = useRef<HTMLDivElement>(null);
  const short = text.trim().length < 5;
  const change = (v: string) => { setText(v); setPreview(null); };
  const translate = async () => {
    setTouched(true);
    if (short) return;
    setBusy(true);
    setError(null);
    try {
      setPreview(await post<TranslationResult>("/api/ai/translate", { text: text.trim(), from, to }));
      // Keep the send button clear of the guide bar once the preview pushes it down.
      requestAnimationFrame(() => actions.current?.scrollIntoView({ block: "center" }));
    } catch (e) {
      setError(e);
    } finally {
      setBusy(false);
    }
  };
  const send = () => {
    if (!preview) return;
    addTicketMessage(ticket.id, me.id, { lang: from, text: text.trim() }, { lang: to, text: preview.text }, support);
    toast(t("support.replySent"));
    setText("");
    setPreview(null);
    setTouched(false);
  };
  const unknown = preview?.segments.filter((s) => !s.matched).length ?? 0;
  return (
    <div className="space-y-4 border-t border-line pt-5">
      <div>
        <p className="mb-2 text-sm text-mute">{t("support.phrases")}</p>
        <div className="flex flex-wrap gap-2" lang={from}>{phrases.map((p) => { const s = p[from], on = text.includes(s); return <button key={s} type="button" aria-pressed={on} onClick={() => change(on ? text.replace(s, "").replace(/\s{2,}/g, " ").trim() : `${text.trimEnd()}${text.trim() && from !== "ja" ? " " : ""}${s}`)} className={clsx("min-h-9 rounded-md border px-3 py-1.5 text-left text-sm", on ? "border-teal bg-teal-soft font-medium" : "border-[#b9c5bd] hover:bg-mist")}>{s}</button>; })}</div>
      </div>
      <Field label={t("support.writeIn", { language: t(`lang.${from}`) })} hint={t("support.replyHint", { language: t(`lang.${to}`) })} error={touched && short ? t("form.tooShort") : null}>{(p) => <textarea {...p} lang={from} rows={5} maxLength={3000} className="field" value={text} onChange={(e) => change(e.target.value)} />}</Field>
      {error !== null && <ErrorState error={error} onRetry={translate} />}
      {preview && (
        <div className="rounded-md bg-paper p-4" data-testid="reply-preview">
          <div className="mb-2 flex flex-wrap items-center gap-2"><SimulatedTag /><Tag tone={unknown ? "warning" : "ok"}>{t("translate.confidence", { n: num(preview.confidence * 100) })}</Tag></div>
          <p lang={to} className="whitespace-pre-line">{preview.text}</p>
          {unknown > 0 && <p className="mt-2 text-sm text-warning">{t("translate.unknown", { n: unknown })}</p>}
        </div>
      )}
      <div ref={actions}><DemoTarget step="reply" className="w-fit">
        {preview ? <Button icon={Send} onClick={send} data-testid="send-reply">{t("support.sendReply")}</Button> : <Button icon={Languages} loading={busy} onClick={translate} data-testid="translate-reply">{t("support.translateReply", { language: t(`lang.${to}`) })}</Button>}
      </DemoTarget></div>
    </div>
  );
}

export default function TicketPage() {
  const { id } = useParams<{ id: string }>();
  const { t, pick, num, lang } = useI18n();
  const role = useRole();
  const state = useAppState();
  const jp = useFormat(), nl = useFormat("Europe/Amsterdam");
  const name = usePersonName();
  const ticket = state.tickets.find((x) => x.id === id);
  if (!ticket) return <Panel><EmptyState icon={SearchX} title={t("common.notFound")} text={t("common.notFoundText")} action={<LinkButton href="/app/support">{t("nav.support")}</LinkButton>} /></Panel>;
  const equipment = state.equipment.find((e) => e.id === ticket.equipmentId);
  const incident = state.incidents.find((i) => i.id === ticket.incidentId);
  const mayWrite = ticket.status !== "closed" && (can(role, "ticket.reply") || can(role, "ticket.message"));
  return (
    <>
      <Link href="/app/support" className="mb-3 inline-flex min-h-8 items-center gap-1.5 text-sm font-medium text-teal hover:underline"><ArrowLeft size={16} />{t("nav.support")}</Link>
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div><h1 className="text-[26px] font-semibold text-forest sm:text-3xl">{pick(ticket.subject)}</h1><p className="mt-1 text-mute">{ticket.id}, {SITE.name} – {SITE.supplier}</p></div>
        <div className="flex flex-wrap items-center gap-2">{ticket.priority === "urgent" && <Tag tone="critical">{t("ticket.priority.urgent")}</Tag>}<TicketStatusTag status={ticket.status} />
          {ticket.status === "answered" && !ticket.incidentId && can(role, "ticket.message") && <Button small variant="secondary" icon={Check} onClick={() => { closeTicket(ticket.id); toast(t("support.closed")); }}>{t("support.close")}</Button>}</div>
      </div>
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.9fr)_minmax(0,1fr)]">
        <Panel title={t("support.conversation")}>
          <ol className="space-y-6 pb-5">{ticket.messages.map((m) => {
            const p = personById(m.by);
            return (
              <li key={m.id} data-testid="message" className="flex gap-3.5">
                <Avatar initials={p?.initials ?? "?"} />
                <div className="min-w-0 flex-1">
                  <p className="font-medium">{name(m.by)} <span className="font-normal text-mute">{p && pick(p.title)}</span></p>
                  <p className="mb-2 text-[13px] text-mute">{jp.dateTime(m.at)} {t("place.sendai")}, {nl.time(m.at)} {t("place.delft")}</p>
                  <div className={clsx("rounded-md px-4 py-3", p?.role === "support" ? "bg-teal-soft" : "bg-paper")}><TranslatedText source={m.body} approved={m.translation} /></div>
                </div>
              </li>
            );
          })}</ol>
          {mayWrite ? <Reply key={`${role}-${ticket.messages.length}`} ticket={ticket} /> : ticket.status === "closed" && <p className="border-t border-line pt-4 text-mute">{t("support.closedText")}</p>}
        </Panel>
        <div className="space-y-5">
          <Panel title={t("support.evidence")}>
            <dl className="divide-y divide-line text-sm">{ticket.evidence.map((e) => <div key={e.label.en} className="flex justify-between gap-4 py-2.5"><dt className="text-mute">{pick(e.label)}</dt><dd className="text-right font-medium tabular-nums">{localiseValue(e.value, lang)}</dd></div>)}</dl>
            {equipment && <Link href={`/app/equipment?id=${equipment.id}`} className="mt-3 inline-block text-sm font-medium text-teal hover:underline">{pick(equipment.name)}, {num(equipment.runtimeHours)} {t("equipment.hours")}</Link>}
          </Panel>
          {incident && role !== "support" && <Panel title={t("incidents.incident")}><p className="font-medium">{pick(incident.title)}</p><p className="mb-4 text-sm text-mute">{incident.id}, {t(`incident.status.${incident.status}`)}</p><LinkButton variant="secondary" href={`/app/incidents/${incident.id}`}>{t("dash.openIncident", { id: incident.id })}</LinkButton></Panel>}
          {incident && incident.knowledge.length > 0 && <Panel title={t("incident.sources")}>{incident.knowledge.map((k) => <Link key={k.sectionId} href={`/app/assistant?section=${k.sectionId}`} className="block text-sm font-medium text-teal hover:underline">{pick(k.sectionTitle)}</Link>)}</Panel>}
        </div>
      </div>
    </>
  );
}
