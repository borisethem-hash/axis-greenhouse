"use client";

import { useState } from "react";
import { ticks } from "@/lib/domain/ticks";
import { useWidth } from "./useWidth";

export interface BarKey { id: string; label: string; color: string }
const M = { top: 12, right: 4, bottom: 26, left: 48 };

export function StackedBars({ rows, keys, unit, formatX, formatValue, height = 280, ariaLabel, totalLabel, hint }: {
  rows: { t: number; values: Record<string, number> }[];
  keys: BarKey[];
  unit: string;
  formatX: (t: number) => string;
  formatValue: (v: number) => string;
  height?: number;
  ariaLabel: string;
  totalLabel: string;
  hint: string;
}) {
  const [ref, width] = useWidth();
  const [active, setActive] = useState<number | null>(null);
  const sums = rows.map((r) => keys.reduce((s, k) => s + r.values[k.id], 0));
  const scale = ticks(0, Math.max(...sums, 1) * 1.05);
  const top = Math.max(scale[scale.length - 1], Math.max(...sums, 1) * 1.05);
  const w = width - M.left - M.right, h = height - M.top - M.bottom;
  const band = w / rows.length;
  const bw = Math.min(24, Math.max(3, band * 0.66));
  const y = (v: number) => M.top + h - (v / top) * h;
  const every = Math.ceil(rows.length / Math.max(2, Math.floor(w / 62)));
  const idx = active === null || active >= rows.length ? null : active;
  const cx = (i: number) => M.left + band * i + band / 2;

  return (
    <div ref={ref} className="relative">
      <svg width={width} height={height} role="img" aria-label={`${ariaLabel}. ${hint}`} tabIndex={0} className="block rounded-sm"
        onPointerLeave={() => setActive(null)} onBlur={() => setActive(null)}
        onKeyDown={(e) => {
          if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
          e.preventDefault();
          setActive(Math.max(0, Math.min(rows.length - 1, (idx ?? rows.length) + (e.key === "ArrowRight" ? 1 : -1))));
        }}>
        {scale.map((v) => (
          <g key={v}>
            <line x1={M.left} x2={width - M.right} y1={y(v)} y2={y(v)} stroke="#E4EAE5" />
            <text x={M.left - 8} y={y(v)} dy="0.32em" textAnchor="end" className="fill-mute text-xs tabular-nums">{formatValue(v)}</text>
          </g>
        ))}
        {rows.map((r, i) => {
          const last = keys.reduce((l, k, j) => (r.values[k.id] > 0 ? j : l), 0);
          const starts = keys.map((_, j) => keys.slice(0, j).reduce((s, k) => s + r.values[k.id], 0));
          return (
            <g key={r.t} opacity={idx === null || idx === i ? 1 : 0.45}>
              {keys.map((k, j) => {
                const v = r.values[k.id];
                const y1 = y(starts[j] + v), y0 = y(starts[j]) - (j > 0 ? 2 : 0);
                const hh = y0 - y1;
                if (hh <= 0.5) return null;
                const rad = j === last ? Math.min(4, hh, bw / 2) : 0;
                const x0 = cx(i) - bw / 2;
                return <path key={k.id} fill={k.color} d={`M${x0} ${y0}V${y1 + rad}q0 ${-rad} ${rad} ${-rad}h${bw - rad * 2}q${rad} 0 ${rad} ${rad}V${y0}Z`} />;
              })}
              {i % every === 0 && <text x={cx(i)} y={height - 6} textAnchor="middle" className="fill-mute text-xs tabular-nums">{formatX(r.t)}</text>}
              <rect x={M.left + band * i} y={M.top} width={band} height={h} fill="transparent" onPointerEnter={() => setActive(i)} onPointerDown={() => setActive(i)} />
            </g>
          );
        })}
      </svg>
      {idx !== null && (
        <div className="pointer-events-none absolute top-1 z-10 min-w-44 rounded-md border border-line bg-white px-3 py-2 text-sm shadow-md"
          style={cx(idx) > width / 2 ? { right: width - cx(idx) + bw } : { left: cx(idx) + bw }}>
          <div className="text-mute">{formatX(rows[idx].t)}</div>
          <div className="mb-1 font-semibold tabular-nums">{formatValue(sums[idx])} {unit} <span className="font-normal text-mute">{totalLabel}</span></div>
          {[...keys].reverse().map((k) => (
            <div key={k.id} className="flex items-center gap-2">
              <span className="h-0.5 w-3" style={{ background: k.color }} />
              <span className="font-medium tabular-nums">{formatValue(rows[idx].values[k.id])}</span>
              <span className="text-mute">{k.label}</span>
            </div>
          ))}
        </div>
      )}
      <ul className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm">
        {keys.map((k) => <li key={k.id} className="flex items-center gap-2"><span className="size-2.5 rounded-[2px]" style={{ background: k.color }} />{k.label}</li>)}
      </ul>
    </div>
  );
}
