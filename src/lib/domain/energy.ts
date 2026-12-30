import type { Minute, ZoneId } from "./types";
import { START_OF_DAY_MINUTE, ZONES } from "./sensors";

export const LOADS = ["climate", "lighting", "irrigation", "heating"] as const;
export type Load = (typeof LOADS)[number];
export type EnergyRow = { t: Minute } & Record<Load, number>;

export const PEAK_LIMIT_KW = 210;
export const YEN_PER_KWH = 27.5;
export const KG_CO2_PER_KWH = 0.42;

const ZONE_SHARE: Record<ZoneId, number> = { A1: 0.18, A2: 0.18, A3: 0.17, B1: 0.15, B2: 0.14, B3: 0.18 };

/** Days before "today" on which lighting in A2 kept running after the schedule ended. */
export const OVERRUN_DAY = 3;

function wobble(n: number): number {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return (x - Math.floor(x)) * 2 - 1;
}

/** Simulated consumption (kWh) for the clock hour that starts `hoursAgo` hours before the current one. */
export function hourly(hourIndex: number, zone: ZoneId | "all"): Record<Load, number> {
  const hour = ((hourIndex % 24) + 24) % 24;
  const day = Math.floor(hourIndex / 24);
  const share = zone === "all" ? 1 : ZONE_SHARE[zone];
  const lit = (hour >= 4 && hour < 8) || (hour >= 15 && hour < 19);
  const overrun = day === -OVERRUN_DAY && hour >= 19 && hour < 22 && (zone === "all" || zone === "A2");
  const sun = hour > 6 && hour < 17 ? Math.sin(((hour - 6) / 11) * Math.PI) : 0;
  const w = (k: number) => 1 + wobble(hourIndex * 5 + k) * 0.07;
  const dayFactor = 1 + wobble(day * 13 + 3) * 0.05;
  const lighting = (lit ? 74 : 3) * share + (overrun ? 58 * (zone === "all" ? 1 : 0.9) : 0);
  return {
    climate: r((24 + sun * 11) * share * w(1) * dayFactor),
    lighting: r(lighting * w(2)),
    irrigation: r((hour >= 7 && hour < 17 ? 13 : 2.5) * share * w(3)),
    heating: r((58 - sun * 41) * share * w(4) * dayFactor),
  };
}

const r = (v: number) => Math.round(v * 10) / 10;

/** Index of the simulated clock hour; 0 is midnight on the anchor day in Sendai. */
export const hourIndexAt = (minute: Minute) => Math.floor((minute + START_OF_DAY_MINUTE) / 60);
export const minuteOfHourIndex = (h: number): Minute => h * 60 - START_OF_DAY_MINUTE;

export function energyRows(range: "today" | "7d" | "30d", clock: Minute, zone: ZoneId | "all"): EnergyRow[] {
  const nowHour = hourIndexAt(clock);
  const today = Math.floor(nowHour / 24);
  if (range === "today") {
    return Array.from({ length: nowHour - today * 24 + 1 }, (_, i) => {
      const h = today * 24 + i;
      const part = h === nowHour ? (((clock + START_OF_DAY_MINUTE) % 60) + 60) % 60 / 60 : 1;
      return { t: minuteOfHourIndex(h), ...scale(hourly(h, zone), part) };
    });
  }
  const days = range === "7d" ? 7 : 30;
  return Array.from({ length: days }, (_, i) => dayTotal(today - days + i, zone));
}

/** Full-day total for a day index (0 = anchor day). */
export function dayTotal(day: number, zone: ZoneId | "all"): EnergyRow {
  const sum: Record<Load, number> = { climate: 0, lighting: 0, irrigation: 0, heating: 0 };
  for (let h = 0; h < 24; h++) {
    const v = hourly(day * 24 + h, zone);
    for (const l of LOADS) sum[l] += v[l];
  }
  return { t: minuteOfHourIndex(day * 24), ...scale(sum, 1) };
}

function scale(row: Record<Load, number>, f: number): Record<Load, number> {
  return { climate: r(row.climate * f), lighting: r(row.lighting * f), irrigation: r(row.irrigation * f), heating: r(row.heating * f) };
}

export const rowTotal = (row: Record<Load, number>) => r(LOADS.reduce((s, l) => s + row[l], 0));
export const total = (rows: EnergyRow[]) => Math.round(rows.reduce((s, x) => s + rowTotal(x), 0));

/** Total for the equally long period directly before the selected one. */
export function previousTotal(range: "today" | "7d" | "30d", clock: Minute, zone: ZoneId | "all"): number {
  if (range === "today") return total(energyRows("today", clock - 1440, zone));
  const days = range === "7d" ? 7 : 30;
  const today = Math.floor(hourIndexAt(clock) / 24);
  return total(Array.from({ length: days }, (_, i) => dayTotal(today - days * 2 + i, zone)));
}

/** Highest hourly average demand (kW) in the hours covered by the range. */
export function peakDemand(range: "today" | "7d" | "30d", clock: Minute, zone: ZoneId | "all"): { kw: number; t: Minute } {
  const nowHour = hourIndexAt(clock);
  const today = Math.floor(nowHour / 24);
  const from = range === "today" ? today * 24 : (today - (range === "7d" ? 7 : 30)) * 24;
  const to = range === "today" ? nowHour : today * 24 - 1;
  let best = { kw: 0, t: 0 };
  for (let h = from; h <= to; h++) {
    const kw = rowTotal(hourly(h, zone));
    if (kw > best.kw) best = { kw, t: minuteOfHourIndex(h) };
  }
  return best;
}

export function zoneShares(range: "today" | "7d" | "30d", clock: Minute): { zone: ZoneId; kwh: number }[] {
  return ZONES.map((zone) => ({ zone, kwh: total(energyRows(range, clock, zone)) })).sort((a, b) => b.kwh - a.kwh);
}
