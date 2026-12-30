"use client";

import clsx from "clsx";
import { ArrowRight, Check, ChevronDown, ChevronUp, ListChecks, RotateCcw } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { roleHolder } from "@/components/app/hooks";
import { useCurrentStep } from "@/components/app/DemoTarget";
import { useErrorText } from "@/components/ui";
import { toast } from "@/components/ui/toast";
import type { DemoStep } from "@/lib/domain/scenario";
import { resetDemo, triggerAnomaly } from "@/lib/store/actions";
import { setRole, useI18n, useRole } from "@/lib/store/prefs";

export function DemoGuide({ onHide }: { onHide: () => void }) {
  const { t, lang } = useI18n();
  const { steps, current } = useCurrentStep();
  const role = useRole();
  const router = useRouter();
  const path = usePathname();
  const query = useSearchParams().toString();
  const errorText = useErrorText();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const index = current ? steps.indexOf(current) : steps.length;
  const here = current !== null && role === current.role && `${path}${query ? `?${query}` : ""}`.startsWith(current.href) && (current.href !== "/app" || path === "/app");

  const go = async (step: DemoStep) => {
    setRole(step.role);
    router.push(step.href);
    if (step.id === "detect" && !step.done) {
      setBusy(true);
      try {
        await triggerAnomaly();
      } catch (e) {
        toast(errorText(e), "error");
      } finally {
        setBusy(false);
      }
    }
  };

  const name = (s: DemoStep) => { const p = roleHolder(s.role); return lang === "ja" ? p.nameJa : p.name; };

  return (
    <aside aria-label={t("guide.title")} data-testid="demo-guide" className="fixed inset-x-0 bottom-[calc(3.75rem+env(safe-area-inset-bottom))] z-30 px-2 lg:bottom-4 lg:left-60 lg:px-6">
      <div className="mx-auto max-w-4xl rounded-lg bg-forest text-white shadow-xl">
        {open && (
          <ol className="grid max-h-[45dvh] gap-x-6 overflow-y-auto border-b border-white/15 p-3 sm:grid-cols-2">
            {steps.map((s, i) => (
              <li key={s.id} aria-current={s === current ? "step" : undefined} className={clsx("flex items-start gap-3 rounded-md px-2 py-2", s === current && "bg-white/10")}>
                <span className={clsx("grid size-6 shrink-0 place-items-center rounded-full text-xs font-semibold", s.done ? "bg-[#7fd1bf] text-forest" : "border border-white/50")}>{s.done ? <Check size={14} strokeWidth={3} /> : i + 1}</span>
                <span className="text-sm leading-snug">{t(`guide.${s.id}`)}<span className="block text-white/75">{name(s)}</span></span>
              </li>
            ))}
          </ol>
        )}
        <div className="flex items-center gap-2 py-2 pr-2 pl-3 sm:gap-4 sm:pl-4">
          <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="flex min-w-0 flex-1 items-center gap-3 rounded-md py-1 text-left focus-visible:outline-white">
            <span className="hidden text-sm tabular-nums text-white/80 sm:block">{Math.min(index + 1, steps.length)}/{steps.length}</span>
            <span className="min-w-0">
              <span className="line-clamp-2 text-sm font-medium sm:text-[15px]">{current ? t(`guide.${current.id}`) : t("guide.done")}</span>
              <span className="block truncate text-[13px] text-white/75">{current ? name(current) : t("guide.doneText")}</span>
            </span>
            {open ? <ChevronDown size={18} className="shrink-0" /> : <ChevronUp size={18} className="shrink-0" />}
          </button>
          {current ? (
            here && current.id !== "detect"
              ? <span className="max-w-40 rounded-md bg-white/10 px-3 py-2 text-[13px] leading-tight sm:max-w-none">{t(`guide.${current.id}.hint`)}</span>
              : <button type="button" data-testid="guide-next" disabled={busy} onClick={() => go(current)} className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-md bg-white px-4 text-[15px] font-semibold text-forest hover:bg-[#dff1ec] focus-visible:outline-white disabled:opacity-60">
                  {t(current.id === "detect" ? "guide.start" : "guide.go")}<ArrowRight size={17} />
                </button>
          ) : (
            <button type="button" onClick={() => { resetDemo(); setRole("manager"); router.push("/app"); toast(t("settings.resetDone")); }} className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-md bg-white px-4 text-[15px] font-semibold text-forest hover:bg-[#dff1ec] focus-visible:outline-white"><RotateCcw size={16} />{t("guide.restart")}</button>
          )}
          <button type="button" onClick={onHide} aria-label={t("guide.hide")} title={t("guide.hide")} className="hidden size-10 place-items-center rounded-md hover:bg-white/15 focus-visible:outline-white sm:grid"><ListChecks size={18} /></button>
        </div>
      </div>
    </aside>
  );
}
