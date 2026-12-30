"use client";

import { createContext, useContext, useEffect, useMemo, useSyncExternalStore } from "react";
import { makeI18n, type I18n } from "@/lib/i18n";
import { LANGS, type Lang, type Role } from "@/lib/domain/types";

/**
 * Role and language are kept per tab, so two windows can show the Japanese manager and the
 * Dutch engineer side by side while sharing the same data.
 */
const ROLES: readonly Role[] = ["manager", "technician", "support", "director"];
const listeners = new Set<() => void>();
const memory: Record<string, string | null> = {};

/** Read once per tab: a choice made later in another window must not change this one. */
function read(key: string): string | null {
  if (key in memory) return memory[key];
  try {
    memory[key] = sessionStorage.getItem(`axis-greenhouse/${key}`) ?? localStorage.getItem(`axis-greenhouse/${key}`);
  } catch {
    memory[key] = null;
  }
  return memory[key];
}

function save(key: string, value: string) {
  memory[key] = value;
  try {
    sessionStorage.setItem(`axis-greenhouse/${key}`, value);
    localStorage.setItem(`axis-greenhouse/${key}`, value);
  } catch {
    // Storage can be blocked; the in-memory value still applies to this tab.
  }
  listeners.forEach((l) => l());
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => { listeners.delete(l); };
};

export function setLang(lang: Lang) {
  document.cookie = `axis-lang=${lang}; path=/; max-age=31536000; samesite=lax`;
  save("lang", lang);
}
export const setRole = (role: Role) => save("role", role);

export function getRole(): Role {
  const r = read("role") as Role | null;
  return r && ROLES.includes(r) ? r : "manager";
}
export function useRole(): Role {
  return useSyncExternalStore(subscribe, getRole, () => "manager");
}

const I18nContext = createContext<I18n | null>(null);

export function LanguageProvider({ initial, children }: { initial: Lang; children: React.ReactNode }) {
  const lang = useSyncExternalStore(
    subscribe,
    () => {
      const l = read("lang") as Lang | null;
      return l && LANGS.includes(l) ? l : initial;
    },
    () => initial,
  );
  useEffect(() => { document.documentElement.lang = lang; }, [lang]);
  const value = useMemo(() => makeI18n(lang), [lang]);
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18n {
  const v = useContext(I18nContext);
  if (!v) throw new Error("useI18n must be used inside LanguageProvider");
  return v;
}
