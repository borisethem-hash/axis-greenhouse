import type { Lang, TimelineEntry } from "@/lib/domain/types";
import { localiseValue } from "@/lib/i18n";

/** Fills a timeline sentence for one language: names, decimal separator and all. */
export function timelineVars(e: TimelineEntry, lang: Lang, name: (id: string) => string): Record<string, string | number> {
  const vars: Record<string, string | number> = { ...e.vars };
  if (vars.person) vars.person = name(String(vars.person));
  for (const k of ["value", "limit"]) if (k in vars) vars[k] = localiseValue(vars[k], lang);
  return vars;
}
