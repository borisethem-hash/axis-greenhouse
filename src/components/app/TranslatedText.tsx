"use client";

import { Languages } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { ErrorState, Skeleton } from "@/components/ui";
import type { AuthoredText } from "@/lib/domain/types";
import type { Key } from "@/lib/i18n";
import { ensureTranslation, translationKey } from "@/lib/store/actions";
import { useI18n } from "@/lib/store/prefs";
import { useAppState } from "@/lib/store/store";

/** Shows a person's text in the reader's language, always with the original at hand. */
export function TranslatedText({ source, approved, showOriginal = true }: { source: AuthoredText; approved?: AuthoredText | null; showOriginal?: boolean }) {
  const { lang, t } = useI18n();
  const { translations } = useAppState();
  const [error, setError] = useState<unknown>(null);
  const [open, setOpen] = useState(false);
  const same = source.lang === lang;
  const text = same ? source.text : approved?.lang === lang ? approved.text : translations[translationKey(source.lang, lang, source.text)];
  const missing = text === undefined;

  const load = useCallback(() => {
    ensureTranslation(source, lang).then(() => setError(null), setError);
  }, [source, lang]);
  useEffect(() => { if (missing) load(); }, [missing, load]);

  if (same) return <p lang={lang} className="whitespace-pre-line">{source.text}</p>;
  if (missing) {
    return error
      ? <div className="space-y-2"><ErrorState compact error={error} onRetry={() => { setError(null); load(); }} /><p lang={source.lang} className="whitespace-pre-line">{source.text}</p></div>
      : <div className="space-y-2" aria-busy="true"><Skeleton className="h-4 w-full" /><Skeleton className="h-4 w-2/3" /></div>;
  }
  return (
    <div>
      <p lang={lang} className="whitespace-pre-line">{text}</p>
      <div className="mt-1.5 flex flex-wrap items-center gap-x-2 text-[13px] text-mute">
        <span className="flex items-start gap-1.5"><Languages size={14} className="mt-0.5 shrink-0" />{t("translated.from", { language: t(`lang.${source.lang}` as Key) })}</span>
        {showOriginal && <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="min-h-6 font-medium text-teal underline underline-offset-2 hover:text-forest">{t(open ? "translated.hide" : "translated.show")}</button>}
      </div>
      {open && <p lang={source.lang} className="mt-2 border-l-2 border-line pl-3 whitespace-pre-line text-mute">{source.text}</p>}
    </div>
  );
}
