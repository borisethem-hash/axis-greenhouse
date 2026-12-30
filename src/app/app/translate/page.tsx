"use client";

import clsx from "clsx";
import { ArrowRightLeft, Copy, Languages, TriangleAlert } from "lucide-react";
import { useState } from "react";
import { Button, ErrorState, PageHeader, Panel, SimulatedTag, Skeleton, Tag } from "@/components/ui";
import { toast } from "@/components/ui/toast";
import { post } from "@/lib/client/api";
import { demoObservation, GENERAL_PHRASES, REPLY_PHRASES } from "@/lib/domain/phrases";
import { LANGS, type Lang, type TranslationResult } from "@/lib/domain/types";
import { LANG_NAME } from "@/lib/i18n";
import { useI18n } from "@/lib/store/prefs";

const MAX = 2000;

export default function TranslatePage() {
  const { t, num } = useI18n();
  const [from, setFrom] = useState<Lang>("ja");
  const [to, setTo] = useState<Lang>("nl");
  const [text, setText] = useState(() => demoObservation("ja"));
  const [result, setResult] = useState<TranslationResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);

  const run = async (source = text, a = from, b = to) => {
    if (!source.trim()) return;
    setBusy(true);
    setError(null);
    try {
      setResult(await post<TranslationResult>("/api/ai/translate", { text: source, from: a, to: b }));
    } catch (e) {
      setError(e);
    } finally {
      setBusy(false);
    }
  };
  const swap = () => { setFrom(to); setTo(from); setText(result && result.from === from && result.to === to ? result.text : ""); setResult(null); };
  const pickLang = (l: Lang, side: "from" | "to") => {
    setResult(null);
    if (side === "from") { if (l === to) setTo(from); setFrom(l); } else { if (l === from) setFrom(to); setTo(l); }
  };
  const copy = async () => {
    if (!result) return;
    try { await navigator.clipboard.writeText(result.text); toast(t("translate.copied")); } catch { toast(t("translate.copyFailed"), "error"); }
  };
  const unknown = result?.segments.filter((s) => !s.matched).length ?? 0;
  const samples = [demoObservation(from), REPLY_PHRASES[2][from], GENERAL_PHRASES[2][from], GENERAL_PHRASES[17][from]];
  const select = (v: Lang, side: "from" | "to", label: string) => <select aria-label={label} className="field w-auto" value={v} onChange={(e) => pickLang(e.target.value as Lang, side)}>{LANGS.map((l) => <option key={l} value={l}>{LANG_NAME[l]}</option>)}</select>;

  return (
    <>
      <PageHeader title={t("nav.translate")} lead={t("translate.lead")} />
      <Panel>
        <div className="mb-4 flex flex-wrap items-center gap-2">
          {select(from, "from", t("translate.from"))}
          <Button variant="ghost" icon={ArrowRightLeft} aria-label={t("translate.swap")} title={t("translate.swap")} onClick={swap} />
          {select(to, "to", t("translate.to"))}
        </div>
        <div className="grid gap-5 lg:grid-cols-2">
          <div>
            <textarea aria-label={t("translate.source")} placeholder={t("translate.placeholder")} lang={from} rows={8} maxLength={MAX} value={text} onChange={(e) => { setText(e.target.value); setResult(null); }} className="field text-[17px]" />
            <div className="mt-2 flex items-center justify-between gap-3"><span className="text-sm text-mute tabular-nums">{text.length} / {MAX}</span><Button icon={Languages} loading={busy} disabled={!text.trim()} onClick={() => run()} data-testid="translate">{t("translate.run")}</Button></div>
          </div>
          <div className="flex min-h-48 flex-col rounded-md bg-paper p-4" aria-live="polite">
            {busy ? <div className="space-y-2.5" aria-busy="true"><Skeleton className="h-5" /><Skeleton className="h-5 w-10/12" /><Skeleton className="h-5 w-1/2" /></div>
              : error ? <ErrorState error={error} onRetry={() => run()} />
              : result ? (
                <>
                  <p lang={to} data-testid="translation" className="flex-1 text-[17px] whitespace-pre-line">{result.segments.map((s, i) => <span key={i} className={clsx(!s.matched && "rounded-sm bg-warning-soft text-warning underline decoration-dotted")}>{s.target}{to === "ja" ? "" : " "}</span>)}</p>
                  <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-line pt-3"><SimulatedTag /><Tag tone={unknown ? "warning" : "ok"}>{t("translate.confidence", { n: num(result.confidence * 100) })}</Tag><Button small variant="ghost" icon={Copy} onClick={copy} className="ml-auto">{t("translate.copy")}</Button></div>
                  {unknown > 0 && <p className="mt-3 flex gap-2 text-sm text-warning"><TriangleAlert size={17} className="mt-0.5 shrink-0" />{t("translate.unknown", { n: unknown })}</p>}
                </>
              ) : <p className="m-auto text-center text-mute">{t("translate.empty")}</p>}
          </div>
        </div>
        {result && result.glossary.length > 0 && !busy && (
          <div className="mt-5 border-t border-line pt-4">
            <h2 className="mb-2 font-semibold">{t("translate.terms")}</h2>
            <dl className="flex flex-wrap gap-2">{result.glossary.map((g) => <div key={g.source} className="flex gap-2 rounded-sm bg-mist px-3 py-1.5 text-sm"><dt lang={from}>{g.source}</dt><dd lang={to} className="font-medium">{g.target}</dd></div>)}</dl>
          </div>
        )}
      </Panel>
      <Panel className="mt-5" title={t("translate.samples")}>
        <ul className="grid gap-2.5 md:grid-cols-2">{samples.map((s) => <li key={s}><button type="button" lang={from} onClick={() => { setText(s); run(s); }} className="h-full w-full rounded-md border border-line px-4 py-3 text-left hover:border-forest hover:bg-paper">{s}</button></li>)}</ul>
      </Panel>
    </>
  );
}
