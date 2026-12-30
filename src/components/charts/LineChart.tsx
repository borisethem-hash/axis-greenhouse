"use client";

import { useState } from "react";
import { ticks } from "@/lib/domain/ticks";
import { useWidth } from "./useWidth";

export interface LineSeries {
  id: string;
  label: string;
  /** Focus lines carry colour; context lines stay grey. */
  focus: boolean;
  points: { t: number; v: number }[];
}

const M = { top: 14, right: 14, bottom: 26, left: 44 };

export function LineChart({ series, domain, limits, unit, formatX, formatValue, height = 260, ariaLabel, hint }: {
  series: LineSeries[];
  domain: [number, number];
  limits: { value: number; label: string }[];
  unit: string;
  formatX: (t: number) => string;
  formatValue: (v: number) => string;
  height?: number;
  ariaLabel: string;
  hint: string;
}) {
  const [ref, width] = useWidth();
  const [active, setActive] = useState<number | null>(null);
  const focus = series.find((s) => s.focus) ?? series[0];
  const pts = focus.points;
  const t0 = pts[0].t, t1 = pts[pts.length - 1].t;
  const w = width - M.left - M.right, h = height - M.top - M.bottom;
  const x = (t: number) => M.left + ((t - t0) / (t1 - t0 || 1)) * w;
  const y = (v: number) => M.top + h - ((Math.min(domain[1], Math.max(domain[0], v)) - domain[0]) / (domain[1] - domain[0])) * h;
  const path = (p: { t: number; v: number }[]) => p.map((q, i) => `${i ? "L" : "M"}${x(q.t).toFixed(1)} ${y(q.v).toFixed(1)}`).join("");
  const idx = active === null ? null : Math.min(active, pts.length - 1);
  const labels = width < 420 ? 3 : 5;
  const xTicks = Array.from({ length: labels }, (_, i) => t0 + ((t1 - t0) * i) / (labels - 1));

  const locate = (clientX: number, el: Element) => {
    const t = t0 + ((clientX - el.getBoundingClientRect().left - M.left) / w) * (t1 - t0);
    let best = 0;
    for (let i = 1; i < pts.length; i++) if (Math.abs(pts[i].t - t) < Math.abs(pts[best].t - t)) best = i;
    setActive(best);
  };

  return (
    <div ref={ref} className="relative">
      <svg width={width} height={height} role="img" aria-label={`${ariaLabel}. ${hint}`} tabIndex={0} className="block touch-pan-y rounded-sm"
        onPointerMove={(e) => locate(e.clientX, e.currentTarget)} onPointerDown={(e) => locate(e.clientX, e.currentTarget)}
        onPointerLeave={() => setActive(null)} onBlur={() => setActive(null)}
        onKeyDown={(e) => {
          if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
          e.preventDefault();
          setActive(Math.max(0, Math.min(pts.length - 1, (idx ?? pts.length - 1) + (e.key === "ArrowRight" ? 1 : -1))));
        }}>
        {ticks(domain[0], domain[1]).map((v) => (
          <g key={v}>
            <line x1={M.left} x2={width - M.right} y1={y(v)} y2={y(v)} stroke="#E4EAE5" />
            <text x={M.left - 8} y={y(v)} dy="0.32em" textAnchor="end" className="fill-mute text-xs tabular-nums">{formatValue(v)}</text>
          </g>
        ))}
        {xTicks.map((t, i) => (
          <text key={i} x={x(t)} y={height - 6} textAnchor={i === 0 ? "start" : i === labels - 1 ? "end" : "middle"} className="fill-mute text-xs tabular-nums">{formatX(t)}</text>
        ))}
        {series.filter((s) => !s.focus).map((s) => <path key={s.id} d={path(s.points)} fill="none" stroke="#C3CEC7" strokeWidth="1.5" strokeLinejoin="round" />)}
        {limits.map((l) => (
          <g key={l.label}>
            <line x1={M.left} x2={width - M.right} y1={y(l.value)} y2={y(l.value)} stroke="#566762" strokeWidth="1.5" strokeDasharray="6 4" />
            <text x={M.left + 6} y={y(l.value) - 6} className="fill-mute text-xs" stroke="white" strokeWidth="3" paintOrder="stroke">{l.label}</text>
          </g>
        ))}
        <path d={path(pts)} fill="none" stroke="#087B71" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <circle cx={x(t1)} cy={y(pts[pts.length - 1].v)} r="4.5" fill="#087B71" stroke="white" strokeWidth="2" />
        {idx !== null && (
          <g>
            <line x1={x(pts[idx].t)} x2={x(pts[idx].t)} y1={M.top} y2={M.top + h} stroke="#192C29" strokeOpacity="0.35" />
            <circle cx={x(pts[idx].t)} cy={y(pts[idx].v)} r="5" fill="#087B71" stroke="white" strokeWidth="2" />
          </g>
        )}
      </svg>
      {idx !== null && (
        <div className="pointer-events-none absolute top-2 z-10 rounded-md border border-line bg-white px-3 py-2 text-sm shadow-md"
          style={x(pts[idx].t) > width / 2 ? { right: width - x(pts[idx].t) + 12 } : { left: x(pts[idx].t) + 12 }}>
          <div className="font-semibold tabular-nums">{formatValue(pts[idx].v)}{unit === "%" ? "%" : ` ${unit}`}</div>
          <div className="text-mute">{focus.label}, {formatX(pts[idx].t)}</div>
        </div>
      )}
    </div>
  );
}

export function Sparkline({ points, limit, tone = "ok", className }: { points: number[]; limit?: number; tone?: "ok" | "bad"; className?: string }) {
  const lo = Math.min(...points, limit ?? Infinity), hi = Math.max(...points, limit ?? -Infinity);
  const pad = (hi - lo || 1) * 0.12;
  const y = (v: number) => 38 - ((v - lo + pad) / (hi - lo + pad * 2)) * 36;
  const d = points.map((v, i) => `${i ? "L" : "M"}${((i / (points.length - 1)) * 160).toFixed(1)} ${y(v).toFixed(1)}`).join("");
  return (
    <svg viewBox="0 0 160 40" preserveAspectRatio="none" aria-hidden="true" className={className}>
      {limit !== undefined && <line x1="0" x2="160" y1={y(limit)} y2={y(limit)} stroke="#566762" strokeOpacity="0.6" strokeDasharray="4 3" vectorEffect="non-scaling-stroke" />}
      <path d={d} fill="none" stroke={tone === "ok" ? "#087B71" : "#B3261E"} strokeWidth="2" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}
