"use client";

import clsx from "clsx";
import { AlertTriangle, CircleAlert } from "lucide-react";
import { METRIC_SPEC, metricHealth, reading, ventPosition, zoneHealth, ZONES } from "@/lib/domain/sensors";
import type { Health, Metric, Minute, Scenario, ZoneId } from "@/lib/domain/types";
import { useI18n } from "@/lib/store/prefs";

type P3 = [number, number, number];
const W = 12, D = 11, GAP_X = 1.4, GAP_Y = 4, EAVE = 2.9, RIDGE = 1.15, SPANS = 4, SPAN = W / SPANS, S = 13;

const project = ([x, y, z]: P3): [number, number] => [(x - y) * 0.866 * S, (x + y) * 0.5 * S - z * S * 1.05];
const pts = (...p: P3[]) => p.map((q) => project(q).map((n) => n.toFixed(1)).join(",")).join(" ");
const origin = (zone: ZoneId): [number, number] => [(Number(zone[1]) - 1) * (W + GAP_X), zone[0] === "A" ? 0 : D + GAP_Y];

const TOTAL_X = W * 3 + GAP_X * 2, TOTAL_Y = D * 2 + GAP_Y, PAD = 2;
const left = project([-PAD, TOTAL_Y + PAD, 0])[0], right = project([TOTAL_X + PAD, -PAD, 0])[0];
const top = project([0, 0, EAVE + RIDGE])[1] - 34, bottom = project([TOTAL_X + PAD, TOTAL_Y + PAD, 0])[1] + 4;
const VIEW = { x: left, y: top, w: right - left, h: bottom - top };

const STATUS: Record<Health, { fill: string; stroke: string }> = {
  ok: { fill: "8,123,113", stroke: "#3E8A80" },
  warning: { fill: "214,137,16", stroke: "#9A5B00" },
  critical: { fill: "196,52,40", stroke: "#B3261E" },
};

function Zone({ zone, tone, strength, vent, selected, onSelect }:
  { zone: ZoneId; tone: Health; strength: number; vent: number; selected: boolean; onSelect: () => void }) {
  const [ox, oy] = origin(zone);
  const p = (x: number, y: number, z: number): P3 => [ox + x, oy + y, z];
  const { fill, stroke } = STATUS[tone];
  const gable: P3[] = Array.from({ length: SPANS }, (_, i) => [p(i * SPAN, D, EAVE), p(i * SPAN + SPAN / 2, D, EAVE + RIDGE)]).flat();
  const lift = (vent / 100) * 2.4;
  return (
    <g onClick={onSelect} className="group cursor-pointer">
      <polygon points={pts(p(0, 0, 0), p(W, 0, 0), p(W, D, 0), p(0, D, 0))} fill="#DDE5DC" />
      {Array.from({ length: 8 }, (_, i) => {
        const x = 0.7 + i * 1.45;
        const crop = tone === "critical" ? "#7E9A62" : "#5C9A5E";
        return (
          <g key={i}>
            <polygon points={pts(p(x, 0.6, 1.7), p(x + 0.75, 0.6, 1.7), p(x + 0.75, D - 0.6, 1.7), p(x, D - 0.6, 1.7))} fill={crop} />
            <polygon points={pts(p(x + 0.75, 0.6, 1.7), p(x + 0.75, D - 0.6, 1.7), p(x + 0.75, D - 0.6, 0.2), p(x + 0.75, 0.6, 0.2))} fill={crop} fillOpacity="0.75" />
            <polygon points={pts(p(x, D - 0.6, 1.7), p(x + 0.75, D - 0.6, 1.7), p(x + 0.75, D - 0.6, 0.2), p(x, D - 0.6, 0.2))} fill="#3F7A49" />
          </g>
        );
      })}
      <g stroke={stroke} strokeWidth="0.9" strokeLinejoin="round">
        <polygon points={pts(p(W, 0, 0), p(W, D, 0), p(W, D, EAVE), p(W, 0, EAVE))} fill="white" fillOpacity="0.35" />
        <polygon points={pts(p(0, D, 0), ...gable, p(W, D, EAVE), p(W, D, 0))} fill="white" fillOpacity="0.32" />
        {Array.from({ length: SPANS }, (_, i) => {
          const a = i * SPAN, r = a + SPAN / 2, b = a + SPAN, zr = EAVE + RIDGE;
          return (
            <g key={i}>
              <polygon points={pts(p(a, 0, EAVE), p(r, 0, zr), p(r, D, zr), p(a, D, EAVE))} fill={`rgba(${fill},${(strength * 0.75).toFixed(2)})`} className="transition-[fill] duration-700" />
              <polygon points={pts(p(r, 0, zr), p(b, 0, EAVE), p(b, D, EAVE), p(r, D, zr))} fill={`rgba(${fill},${strength.toFixed(2)})`} className="transition-[fill] duration-700" />
              {[2.75, 5.5, 8.25].map((y) => <polyline key={y} points={pts(p(a, y, EAVE), p(r, y, zr), p(b, y, EAVE))} fill="none" strokeOpacity="0.35" strokeWidth="0.6" />)}
              <polygon points={pts(p(r, 1.4, zr), p(r + 0.95, 1.4, zr - 0.72 + lift), p(r + 0.95, D - 1.4, zr - 0.72 + lift), p(r, D - 1.4, zr))} fill="white" fillOpacity="0.82" strokeWidth="0.8" />
            </g>
          );
        })}
      </g>
      <polygon points={pts(p(0, D, 0), ...gable, p(W, D, EAVE), p(W, 0, EAVE), ...Array.from({ length: SPANS }, (_, k) => { const i = SPANS - 1 - k; return [p(i * SPAN + SPAN / 2, 0, EAVE + RIDGE), p(i * SPAN, 0, EAVE)] as P3[]; }).flat(), p(0, D, EAVE))}
        fill="white" fillOpacity="0" stroke={selected ? "#123E35" : "transparent"} strokeWidth="2.6" strokeLinejoin="round" className={selected ? "" : "group-hover:stroke-[#123E35]/50"} />
      {tone === "critical" && [0, 1, 2, 3].map((i) => {
        const [cx, cy] = project(p(2.4 + i * 2.4, 3 + (i % 2) * 5, EAVE + 1.4));
        return <ellipse key={i} cx={cx} cy={cy} rx="26" ry="9" fill="white" className="pointer-events-none animate-mist" style={{ animationDelay: `${i * 0.9}s` }} />;
      })}
    </g>
  );
}

export function GreenhouseMap({ metric, clock, scenario, selected, onSelect }:
  { metric: Metric; clock: Minute; scenario: Scenario; selected: ZoneId; onSelect: (z: ZoneId) => void }) {
  const { t, num } = useI18n();
  const spec = METRIC_SPEC[metric];
  const slab = pts([-PAD, -PAD, 0], [TOTAL_X + PAD, -PAD, 0], [TOTAL_X + PAD, TOTAL_Y + PAD, 0], [-PAD, TOTAL_Y + PAD, 0]);
  return (
    <div className="relative">
      <svg viewBox={`${VIEW.x} ${VIEW.y} ${VIEW.w} ${VIEW.h}`} aria-hidden="true" className="block h-auto w-full">
        <polygon points={slab} fill="#EDF2EC" stroke="#D8DFD9" />
        <polygon points={pts([-PAD, D + 0.7, 0], [TOTAL_X + PAD, D + 0.7, 0], [TOTAL_X + PAD, D + GAP_Y - 0.7, 0], [-PAD, D + GAP_Y - 0.7, 0])} fill="#FBFCFA" />
        {ZONES.map((z) => {
          const v = reading(z, metric, clock, scenario);
          const h = metricHealth(metric, v);
          const pos = Math.min(1, Math.max(0, (v - spec.min) / (spec.max - spec.min)));
          return <Zone key={z} zone={z} tone={h} strength={h === "ok" ? 0.1 + pos * 0.32 : 0.46} vent={ventPosition(z, clock, scenario).actual} selected={z === selected} onSelect={() => onSelect(z)} />;
        })}
      </svg>
      {ZONES.map((z) => {
        const [ox, oy] = origin(z);
        const [px, py] = project([ox + W / 2, oy + D / 2, EAVE + RIDGE + 0.6]);
        const v = reading(z, metric, clock, scenario);
        const h = metricHealth(metric, v);
        const overall = zoneHealth(z, clock, scenario);
        return (
          <button key={z} type="button" onClick={() => onSelect(z)} aria-pressed={z === selected}
            aria-label={`${t("common.zone")} ${z}: ${num(v, spec.digits)} ${spec.unit}, ${t(`health.${overall}`)}`}
            style={{ left: `${((px - VIEW.x) / VIEW.w) * 100}%`, top: `${((py - VIEW.y) / VIEW.h) * 100}%` }}
            className={clsx("absolute flex -translate-x-1/2 -translate-y-1/2 items-center gap-1 rounded-sm border px-1.5 py-0.5 text-xs leading-tight whitespace-nowrap shadow-sm transition-colors sm:gap-1.5 sm:px-2 sm:py-1 sm:text-sm",
              h === "critical" ? "border-critical bg-critical text-white" : h === "warning" ? "border-warning bg-warning-soft text-warning" : z === selected ? "border-forest bg-forest text-white" : "border-line bg-white text-ink hover:border-forest")}>
            {h === "critical" ? <CircleAlert size={14} /> : h === "warning" || overall !== "ok" ? <AlertTriangle size={14} /> : null}
            <span className="font-semibold">{z}</span>
            <span className="tabular-nums">{num(v, spec.digits)}<span className="hidden sm:inline">{spec.unit === "%" || spec.unit === "°C" ? spec.unit : ` ${spec.unit}`}</span></span>
          </button>
        );
      })}
    </div>
  );
}
