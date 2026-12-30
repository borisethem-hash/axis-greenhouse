import type { Health, Metric, Minute, Scenario, ZoneId } from "./types";

export const ZONES: readonly ZoneId[] = ["A1", "A2", "A3", "B1", "B2", "B3"];
export const METRICS: readonly Metric[] = ["humidity", "temperature", "co2", "vpd", "light", "substrate"];

/** Minute 0 is 16:10 in Sendai. */
export const START_OF_DAY_MINUTE = 16 * 60 + 10;
export const SAMPLE_MINUTES = 5;

export interface MetricSpec {
  unit: string;
  digits: number;
  min: number;
  max: number;
  /** Display domain for charts and gauges. */
  scale: [number, number];
}

export const METRIC_SPEC: Record<Metric, MetricSpec> = {
  humidity: { unit: "%", digits: 1, min: 55, max: 85, scale: [40, 100] },
  temperature: { unit: "°C", digits: 1, min: 15, max: 27, scale: [10, 30] },
  co2: { unit: "ppm", digits: 0, min: 380, max: 1100, scale: [300, 1200] },
  vpd: { unit: "kPa", digits: 2, min: 0.25, max: 1.6, scale: [0, 2] },
  light: { unit: "µmol/m²s", digits: 0, min: 0, max: 900, scale: [0, 1000] },
  substrate: { unit: "%", digits: 1, min: 55, max: 80, scale: [40, 90] },
};

export const HUMIDITY_PEAK = 93.4;
export const RISE_MINUTES = 30;
const RECOVERY_TAU = 13;

const ZONE_OFFSET: Record<ZoneId, { rh: number; t: number; co2: number; light: number; sub: number }> = {
  A1: { rh: -1.4, t: 0.3, co2: 15, light: 8, sub: 0.4 },
  A2: { rh: -0.6, t: 0.1, co2: 5, light: 0, sub: -0.7 },
  A3: { rh: 1.8, t: 0.6, co2: -10, light: -12, sub: 1.6 },
  B1: { rh: -3.2, t: -2.4, co2: -25, light: -30, sub: -2.2 },
  B2: { rh: 2.2, t: 1.1, co2: -40, light: -45, sub: 2.4 },
  B3: { rh: 0.4, t: -0.2, co2: 10, light: 4, sub: 0.1 },
};

function hash(n: number): number {
  let x = Math.imul(n ^ 0x9e3779b9, 0x85ebca6b);
  x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35);
  return ((x ^ (x >>> 16)) >>> 0) / 4294967295;
}

/** Smooth deterministic noise in [-1, 1]. The same minute always yields the same value. */
function noise(seed: number, minute: number, period: number): number {
  const p = minute / period;
  const i = Math.floor(p);
  const f = p - i;
  const s = f * f * (3 - 2 * f);
  const a = hash(seed * 7919 + i);
  const b = hash(seed * 7919 + i + 1);
  return (a + (b - a) * s) * 2 - 1;
}

function daylight(minute: Minute): number {
  const hour = (((minute + START_OF_DAY_MINUTE) / 60) % 24 + 24) % 24;
  return hour <= 6.6 || hour >= 17 ? 0 : Math.sin(((hour - 6.6) / 10.4) * Math.PI);
}

function anomalyFactor(minute: Minute, scenario: Scenario): number {
  const { startedAt, fixedAt } = scenario;
  if (startedAt === null || minute <= startedAt) return 0;
  const p = Math.min(1, (minute - startedAt) / RISE_MINUTES);
  const risen = 1 - (1 - p) * (1 - p);
  if (fixedAt === null || minute <= fixedAt) return risen;
  return risen * Math.exp(-(minute - fixedAt) / RECOVERY_TAU);
}

/** Past CO2 excursion in A1, recorded as incident INC-1040. */
const CO2_EVENT = { at: -8 * 1440 + 40, rise: 590 };

/** Period and sampling step for the chart of one incident. Keeps the number of points bounded. */
export function incidentWindow(i: { detectedAt: Minute; resolvedAt: Minute | null }, clock: Minute): { from: Minute; to: Minute; step: number } {
  const from = Math.min(clock, i.detectedAt) - 180;
  const to = i.resolvedAt === null ? clock : Math.min(i.resolvedAt, i.detectedAt + 360);
  return { from, to, step: Math.max(SAMPLE_MINUTES, Math.ceil((to - from) / 300 / SAMPLE_MINUTES) * SAMPLE_MINUTES) };
}

/** Saturation vapour pressure (kPa), Tetens equation. */
function saturation(t: number): number {
  return 0.6108 * Math.exp((17.27 * t) / (t + 237.3));
}

/** Simulated measurement. Pure, so client, API and tests always agree. */
export function reading(zone: ZoneId, metric: Metric, minute: Minute, scenario: Scenario): number {
  const o = ZONE_OFFSET[zone];
  const seed = ZONES.indexOf(zone) * 10 + METRICS.indexOf(metric) + 1;
  const sun = daylight(minute);
  const n = noise(seed, minute, 47) * 0.7 + noise(seed + 500, minute, 13) * 0.3;
  switch (metric) {
    case "temperature":
      return round(18.1 + o.t + sun * 4.9 + n * 0.5, 1);
    case "humidity": {
      const base = 77.6 + o.rh - sun * 9.5 + n * 1.5;
      const f = zone === "B3" ? anomalyFactor(minute, scenario) : 0;
      return round(base + (HUMIDITY_PEAK + n * 0.4 - base) * f, 1);
    }
    case "co2":
      return Math.round(610 + o.co2 + sun * 235 + n * 28 + (zone === "A1" ? CO2_EVENT.rise * Math.exp(-(((minute - CO2_EVENT.at) / 70) ** 2)) : 0));
    case "light":
      return Math.max(0, Math.round((sun > 0 ? sun * 610 + 22 + n * 32 : 0) + (sun > 0 ? o.light * sun : 0)));
    case "substrate":
      return round(68.5 + o.sub - sun * 3.2 + n * 1.3, 1);
    case "vpd": {
      const t = reading(zone, "temperature", minute, scenario);
      const rh = reading(zone, "humidity", minute, scenario);
      return round(saturation(t) * (1 - rh / 100), 2);
    }
  }
}

/** Ridge vent opening (%). In B3 the vent stops at 4 % while the anomaly is active. */
export function ventPosition(zone: ZoneId, minute: Minute, scenario: Scenario): { actual: number; target: number } {
  const target = zone === "B3" && scenario.startedAt !== null && minute > scenario.startedAt ? 30 : 12;
  const stuck = zone === "B3" && scenario.startedAt !== null && minute > scenario.startedAt
    && (scenario.fixedAt === null || minute <= scenario.fixedAt);
  return { actual: stuck ? 4 : target, target };
}

export function series(
  zone: ZoneId, metric: Metric, from: Minute, to: Minute, scenario: Scenario, step = SAMPLE_MINUTES,
): { t: Minute; v: number }[] {
  const out: { t: Minute; v: number }[] = [];
  for (let t = Math.ceil(from / step) * step; t < to; t += step) out.push({ t, v: reading(zone, metric, t, scenario) });
  out.push({ t: to, v: reading(zone, metric, to, scenario) });
  return out;
}

export function metricHealth(metric: Metric, value: number): Health {
  const { min, max } = METRIC_SPEC[metric];
  if (value >= min && value <= max) return "ok";
  const over = value > max ? value - max : min - value;
  return over > (max - min) * 0.17 ? "critical" : "warning";
}

export function zoneHealth(zone: ZoneId, minute: Minute, scenario: Scenario): Health {
  let worst: Health = "ok";
  for (const m of METRICS) {
    const h = metricHealth(m, reading(zone, m, minute, scenario));
    if (h === "critical") return "critical";
    if (h === "warning") worst = "warning";
  }
  return worst;
}

/** Number of consecutive samples, ending now, that sit inside the allowed band. */
export function consecutiveInRange(zone: ZoneId, metric: Metric, minute: Minute, scenario: Scenario, max = 6): number {
  let n = 0;
  while (n < max && metricHealth(metric, reading(zone, metric, minute - n * SAMPLE_MINUTES, scenario)) === "ok") n++;
  return n;
}

export function round(v: number, digits: number): number {
  const f = 10 ** digits;
  return Math.round(v * f) / f;
}
