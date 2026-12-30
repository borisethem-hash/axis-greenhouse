"use client";

import { AlertTriangle, CheckCircle2, X } from "lucide-react";
import { useSyncExternalStore } from "react";
import { useI18n } from "@/lib/store/prefs";

interface Toast { id: number; tone: "ok" | "error"; text: string }
const EMPTY: Toast[] = [];
let toasts: Toast[] = EMPTY;
let next = 1;
const listeners = new Set<() => void>();
const set = (t: Toast[]) => { toasts = t; listeners.forEach((l) => l()); };
const dismiss = (id: number) => set(toasts.filter((t) => t.id !== id));

export function toast(text: string, tone: Toast["tone"] = "ok") {
  const id = next++;
  set([...toasts.filter((t) => t.text !== text), { id, tone, text }].slice(-3));
  setTimeout(() => dismiss(id), tone === "error" ? 7000 : 4000);
}

export function Toaster() {
  const { t } = useI18n();
  const list = useSyncExternalStore((l) => { listeners.add(l); return () => { listeners.delete(l); }; }, () => toasts, () => EMPTY);
  return (
    <div aria-live="polite" className="pointer-events-none fixed inset-x-4 top-3 z-50 flex flex-col items-center gap-2 lg:left-64">
      {list.map((x) => (
        <div key={x.id} role={x.tone === "error" ? "alert" : "status"} className={`flex max-w-sm animate-rise items-start gap-3 rounded-md px-4 py-3 text-sm text-white shadow-lg ${x.tone === "error" ? "bg-critical" : "bg-forest"}`}>
          {x.tone === "error" ? <AlertTriangle size={18} className="mt-0.5 shrink-0" /> : <CheckCircle2 size={18} className="mt-0.5 shrink-0" />}
          <span className="flex-1">{x.text}</span>
          <button type="button" onClick={() => dismiss(x.id)} aria-label={t("common.close")} className="pointer-events-auto -m-1 rounded p-1 hover:bg-white/15 focus-visible:outline-white"><X size={16} /></button>
        </div>
      ))}
    </div>
  );
}
