import { METRIC_SPEC, round } from "./sensors";
import type { Metric, Minute, Severity, ZoneId } from "./types";

export interface SeriesInput {
  zone: ZoneId;
  metric: Metric;
  points: { t: Minute; v: number }[];
}

export interface Detection {
  zone: ZoneId;
  metric: Metric;
  value: number;
  limit: number;
  direction: "high" | "low";
  since: Minute;
  samples: number;
  /** Robust z-score against the zone's own earlier readings. */
  deviation: number;
  severity: Severity;
  confidence: number;
}

/** A breach must persist for this many consecutive samples before it counts. */
export const MIN_SAMPLES = 3;

const median = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

/**
 * Two conditions must agree before an incident is raised: the readings stay outside the
 * configured band, and they deviate clearly from the zone's own baseline.
 */
export function detect(inputs: SeriesInput[]): Detection[] {
  const found: Detection[] = [];
  for (const { zone, metric, points } of inputs) {
    if (points.length < MIN_SAMPLES * 2) continue;
    const { min, max } = METRIC_SPEC[metric];
    const last = points[points.length - 1];
    const high = last.v > max;
    if (!high && last.v >= min) continue;

    let samples = 0;
    while (samples < points.length) {
      const v = points[points.length - 1 - samples].v;
      if (high ? v > max : v < min) samples++;
      else break;
    }
    if (samples < MIN_SAMPLES) continue;

    const before = points.slice(0, points.length - samples).map((p) => p.v);
    const base = before.length >= MIN_SAMPLES ? before : points.map((p) => p.v);
    const mid = median(base);
    const mad = median(base.map((v) => Math.abs(v - mid))) * 1.4826;
    const deviation = Math.abs(last.v - mid) / Math.max(mad, (max - min) * 0.02);
    if (deviation < 3) continue;

    const limit = high ? max : min;
    const severity: Severity = Math.abs(last.v - limit) > (max - min) * 0.17 ? "critical" : "warning";
    found.push({
      zone, metric, value: last.v, limit, direction: high ? "high" : "low",
      since: points[points.length - samples].t, samples,
      deviation: round(deviation, 1), severity,
      confidence: Math.min(0.98, round(0.7 + Math.min(samples, 6) * 0.03 + Math.min(deviation, 10) * 0.01, 2)),
    });
  }
  return found;
}
