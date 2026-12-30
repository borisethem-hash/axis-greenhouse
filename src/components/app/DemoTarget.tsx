"use client";

import clsx from "clsx";
import type { ReactNode } from "react";
import { demoSteps, type DemoStepId } from "@/lib/domain/scenario";
import { useRole } from "@/lib/store/prefs";
import { useAppState } from "@/lib/store/store";

export function useCurrentStep() {
  const steps = demoSteps(useAppState());
  return { steps, current: steps.find((s) => !s.done) ?? null };
}

/** Draws attention to the control that completes the current demo step. */
export function DemoTarget({ step, children, className }: { step: DemoStepId; children: ReactNode; className?: string }) {
  const { current } = useCurrentStep();
  const role = useRole();
  const on = current?.id === step && current.role === role && step !== "detect";
  return <div data-demo-step={step} className={clsx("rounded-md", on && "animate-beacon", className)}>{children}</div>;
}
