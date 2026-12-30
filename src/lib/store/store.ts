"use client";

import { useSyncExternalStore } from "react";
import { createSeed, STATE_VERSION } from "@/lib/domain/seed";
import type { AppState } from "@/lib/domain/types";

const KEY = "axis-greenhouse/state";

let state: AppState | null = null;
let persistFailed = false;
let started = false;
let timer: ReturnType<typeof setTimeout> | null = null;
const listeners = new Set<() => void>();

const emit = () => listeners.forEach((l) => l());

function parse(raw: string | null): AppState | null {
  if (!raw) return null;
  try {
    const s = JSON.parse(raw) as AppState;
    const valid = s.version === STATE_VERSION && typeof s.anchor === "number" && typeof s.clock === "number"
      && Array.isArray(s.incidents) && Array.isArray(s.tasks) && Array.isArray(s.tickets) && Array.isArray(s.equipment);
    return valid ? s : null;
  } catch {
    return null;
  }
}

function write() {
  if (timer) clearTimeout(timer);
  timer = null;
  if (!state) return;
  let failed = false;
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    failed = true;
  }
  if (failed !== persistFailed) {
    persistFailed = failed;
    emit();
  }
}

/** Loads saved data once per tab and keeps open tabs in step with each other. */
function start() {
  if (started || typeof window === "undefined") return;
  started = true;
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(KEY);
  } catch {
    persistFailed = true;
  }
  state = parse(raw) ?? createSeed(Date.now());
  if (!raw) write();
  window.addEventListener("storage", (e) => {
    if (e.key !== KEY) return;
    const next = parse(e.newValue);
    if (next) {
      state = next;
      emit();
    }
  });
  window.addEventListener("pagehide", () => { if (timer) write(); });
}

function subscribe(l: () => void) {
  const first = !started;
  start();
  listeners.add(l);
  if (first) queueMicrotask(emit);
  return () => { listeners.delete(l); };
}

export function getState(): AppState {
  start();
  if (!state) throw new Error("Application state is only available in the browser");
  return state;
}

export function update(fn: (s: AppState) => AppState) {
  state = fn(getState());
  emit();
  if (timer) clearTimeout(timer);
  timer = setTimeout(write, 60);
}

export function resetState() {
  state = createSeed(Date.now());
  emit();
  write();
}

export const useMaybeState = () => useSyncExternalStore(subscribe, () => state, () => null);
export const usePersistFailed = () => useSyncExternalStore(subscribe, () => persistFailed, () => false);

/** For components rendered inside the app shell, which waits until data is loaded. */
export function useAppState(): AppState {
  const s = useMaybeState();
  if (!s) throw new Error("useAppState must be used inside the app shell");
  return s;
}
