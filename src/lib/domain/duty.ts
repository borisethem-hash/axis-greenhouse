import { START_OF_DAY_MINUTE } from "./sensors";
import { SHIFT_HOURS, weekdayAt } from "./seed";
import type { AppState, Minute } from "./types";

/** Whether a person's shift covers the given minute, in Sendai time. */
export function onDuty(state: AppState, person: string, minute: Minute = state.clock): boolean {
  const shift = state.shifts[person]?.[weekdayAt(state.anchor, minute)] ?? "off";
  if (shift === "off") return false;
  const hour = ((((minute + START_OF_DAY_MINUTE) / 60) % 24) + 24) % 24;
  return hour >= SHIFT_HOURS[shift][0] && hour < SHIFT_HOURS[shift][1];
}
