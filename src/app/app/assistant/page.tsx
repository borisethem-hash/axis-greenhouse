"use client";

import { BookOpen, FileSearch, Paperclip, Search, SendHorizontal, Trash2 } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { DemoTarget } from "@/components/app/DemoTarget";
import { useMe } from "@/components/app/hooks";
import { Button, EmptyState, ErrorState, Modal, PageHeader, Panel, SimulatedTag, Skeleton, Tag } from "@/components/ui";
import { toast } from "@/components/ui/toast";
import { post } from "@/lib/client/api";
import { findSection, KNOWLEDGE } from "@/lib/domain/knowledge";
import { can } from "@/lib/domain/permissions";
import type { AssistantAnswer } from "@/lib/domain/types";
import { addChatTurn, attachKnowledge, clearChat } from "@/lib/store/actions";
import { useI18n, useRole } from "@/lib/store/prefs";
import { useAppState } from "@/lib/store/store";

function SectionBody({ id }: { id: string }) {
  const { pick, lang, t } = useI18n();
  const hit = findSection(id);
  if (!hit) return null;
  return (
    <div>
      <h3 className="font-semibold">{pick(hit.section.title)}</h3>
      <p className="mt-1.5">{pick(hit.section.body)}</p>
      {hit.section.steps && <ol className="mt-3 list-decimal space-y-1.5 pl-5 marker:font-semibold marker:text-teal">{hit.section.steps[lang].map((s) => <li key={s}>{s}</li>)}</ol>}
      <p className="mt-3 text-sm text-mute">{t("assistant.fictional")}</p>
    </div>
  );
}

export default function AssistantPage() {
  const { t, lang, pick, num } = useI18n();
  const params = useSearchParams();
  const role = useRole();
  const me = useMe();
  const { chat, incidents } = useAppState();
  const incident = incidents.find((i) => i.id === params.get("incident")) ?? null;
  const [draft, setDraft] = useState(params.get("q") ?? "");
  const [asking, setAsking] = useState<string | null>(null);
  const [error, setError] = useState<{ cause: unknown; question: string } | null>(null);
  const [doc, setDoc] = useState<string | null>(() => {
    const s = params.get("section");
    return s ? findSection(s)?.doc.id ?? null : null;
  });
  const [filter, setFilter] = useState("");

  const ask = async (question: string) => {
    const q = question.trim();
    if (q.length < 3 || asking) return;
    setAsking(q);
    setError(null);
    setDraft("");
    try {
      const answer = await post<AssistantAnswer>("/api/ai/assistant", { question: q, lang });
      addChatTurn({ id: `c-${Date.now()}`, question: q, lang, answer });
    } catch (cause) {
      setError({ cause, question: q });
      setDraft(q);
    } finally {
      setAsking(null);
    }
  };

  const suggestions = [
    ...(incident ? [t("assistant.qIncident", { zone: incident.zone })] : []), t("assistant.q1"), t("assistant.q2"), t("assistant.q3"),
  ];
  const docs = KNOWLEDGE.filter((d) => !filter.trim() || `${pick(d.title)} ${d.equipmentModel ?? ""} ${d.sections.map((s) => pick(s.title)).join(" ")}`.toLowerCase().includes(filter.trim().toLowerCase()));
  const open = KNOWLEDGE.find((d) => d.id === doc);
  const attachTo = incident && incident.status !== "resolved" && can(role, "incident.manage") ? incident : null;

  return (
    <>
      <PageHeader title={t("nav.assistant")} lead={t("assistant.lead")} actions={chat.length > 0 && <Button variant="secondary" icon={Trash2} onClick={clearChat}>{t("assistant.clear")}</Button>} />
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
        <Panel>
          {attachTo && <p className="mb-4 rounded-md bg-mist px-4 py-2.5 text-sm">{t("assistant.context", { id: attachTo.id, title: pick(attachTo.title) })}</p>}
          <div className="space-y-8" aria-live="polite">
            {chat.length === 0 && !asking && <EmptyState icon={FileSearch} title={t("assistant.empty")} text={t("assistant.emptyText")} />}
            {chat.map((turn) => (
              <article key={turn.id} data-testid="answer" lang={turn.lang}>
                <h2 className="text-lg font-semibold">{turn.question}</h2>
                <div className="mt-2 mb-3" lang={lang}><SimulatedTag /></div>
                {turn.answer.matched ? (
                  <>
                    <p>{turn.answer.summary}</p>
                    {turn.answer.steps.length > 0 && <ol className="mt-3 list-decimal space-y-1.5 pl-5 marker:font-semibold marker:text-teal">{turn.answer.steps.map((s) => <li key={s}>{s}</li>)}</ol>}
                    <div className="mt-4 space-y-2" lang={lang}>
                      <p className="text-sm text-mute">{t("assistant.sources")}</p>
                      {turn.answer.citations.map((c, i) => {
                        const attached = attachTo?.knowledge.some((k) => k.sectionId === c.sectionId);
                        return (
                          <div key={c.sectionId} className="flex flex-wrap items-center gap-3 rounded-md border border-line px-4 py-2.5">
                            <button type="button" onClick={() => setDoc(findSection(c.sectionId)?.doc.id ?? null)} className="min-w-52 flex-1 text-left hover:underline"><span className="block text-sm font-medium">{pick(c.sectionTitle)}</span><span className="text-sm text-mute">{pick(c.docTitle)}</span></button>
                            <span className="text-sm text-mute tabular-nums">{t("assistant.match", { n: num(c.score * 100) })}</span>
                            {attachTo && (attached ? <Tag tone="ok">{t("assistant.attached")}</Tag>
                              : i === 0
                                ? <DemoTarget step="ask"><Button small icon={Paperclip} data-testid="attach" onClick={() => { attachKnowledge(attachTo.id, { sectionId: c.sectionId, docTitle: c.docTitle, sectionTitle: c.sectionTitle }, me.id); toast(t("assistant.attachedToast", { id: attachTo.id })); }}>{t("assistant.attach", { id: attachTo.id })}</Button></DemoTarget>
                                : <Button small variant="ghost" icon={Paperclip} onClick={() => { attachKnowledge(attachTo.id, { sectionId: c.sectionId, docTitle: c.docTitle, sectionTitle: c.sectionTitle }, me.id); toast(t("assistant.attachedToast", { id: attachTo.id })); }}>{t("assistant.attachShort")}</Button>)}
                          </div>
                        );
                      })}
                    </div>
                  </>
                ) : <p>{t("assistant.noMatch")}</p>}
              </article>
            ))}
            {asking && <div aria-busy="true"><h2 className="text-lg font-semibold">{asking}</h2><p className="mt-2 mb-3 text-sm text-mute">{t("assistant.searching")}</p><div className="space-y-2"><Skeleton className="h-4" /><Skeleton className="h-4 w-11/12" /><Skeleton className="h-4 w-2/3" /></div></div>}
            {error && <ErrorState error={error.cause} onRetry={() => ask(error.question)} />}
          </div>
          <div className="mt-6 border-t border-line pt-4">
            <div className="mb-3 flex flex-wrap gap-2">{suggestions.map((s, i) => {
              const button = <button type="button" data-suggestion={i} disabled={asking !== null} onClick={() => ask(s)} className="min-h-9 rounded-md border border-[#b9c5bd] px-3 py-1.5 text-left text-sm hover:border-forest hover:bg-mist disabled:opacity-50">{s}</button>;
              return incident && i === 0 && !chat.length ? <DemoTarget key={s} step="ask">{button}</DemoTarget> : <span key={s}>{button}</span>;
            })}</div>
            <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); ask(draft); }}>
              <input aria-label={t("assistant.placeholder")} placeholder={t("assistant.placeholder")} maxLength={500} value={draft} onChange={(e) => setDraft(e.target.value)} className="field" />
              <Button type="submit" icon={SendHorizontal} loading={asking !== null} disabled={draft.trim().length < 3}>{t("assistant.ask")}</Button>
            </form>
          </div>
        </Panel>
        <Panel title={t("assistant.library")}>
          <div className="relative mb-3"><Search size={17} className="pointer-events-none absolute top-3 left-3 text-mute" /><input type="search" aria-label={t("assistant.filter")} placeholder={t("assistant.filter")} value={filter} onChange={(e) => setFilter(e.target.value)} className="field pl-9" /></div>
          {docs.length === 0 && <p className="py-4 text-center text-mute">{t("common.noResults")}</p>}
          <ul className="divide-y divide-line">{docs.map((d) => <li key={d.id}><button type="button" onClick={() => setDoc(d.id)} className="flex w-full gap-3 py-3 text-left hover:bg-paper"><BookOpen size={18} className="mt-0.5 shrink-0 text-teal" /><span><span className="block font-medium">{pick(d.title)}</span><span className="text-sm text-mute">{t(`doc.${d.kind}`)}, {d.revision}</span></span></button></li>)}</ul>
        </Panel>
      </div>
      {open && <Modal wide title={pick(open.title)} onClose={() => setDoc(null)}><div className="space-y-7">{open.sections.map((s) => <SectionBody key={s.id} id={s.id} />)}</div></Modal>}
    </>
  );
}
