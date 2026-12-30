"use client";

import { useMemo } from "react";
import { PEOPLE, personById, personForRole } from "@/lib/domain/seed";
import type { Role } from "@/lib/domain/types";
import { makeFormat } from "@/lib/i18n";
import { useI18n, useRole } from "@/lib/store/prefs";
import { useAppState } from "@/lib/store/store";

/** Formatters in greenhouse time (Sendai). */
export function useFormat(timeZone?: string) {
  const { lang } = useI18n();
  const { anchor } = useAppState();
  return useMemo(() => makeFormat(lang, anchor, timeZone), [lang, anchor, timeZone]);
}

export function usePersonName() {
  const { lang, t } = useI18n();
  return (id: string | null) => {
    if (id === "axis") return "Axis";
    const p = personById(id);
    return p ? (lang === "ja" ? p.nameJa : p.name) : t("common.unassigned");
  };
}

/** The signed-in demonstration user for the current role. */
export const useMe = () => personForRole(useRole());
export const roleHolder = (role: Role) => PEOPLE.find((p) => p.role === role)!;
