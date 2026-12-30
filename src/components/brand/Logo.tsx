/** Two Venlo glasshouse gables sharing one axis; together they read as the letter A. */
export function LogoMark({ size = 32, tone = "forest" }: { size?: number; tone?: "forest" | "white" }) {
  const bg = tone === "forest" ? "#123E35" : "#FFFFFF";
  const fg = tone === "forest" ? "#FFFFFF" : "#123E35";
  const leaf = tone === "forest" ? "#7FD1BF" : "#087B71";
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true" className="shrink-0">
      <rect width="40" height="40" rx="8" fill={bg} />
      <path d="M8 31V19.5L20 8l12 11.5V31" fill="none" stroke={fg} strokeWidth="3" strokeLinejoin="miter" strokeLinecap="square" />
      <path d="M20 32.5V17" stroke={fg} strokeWidth="3" />
      <path d="M20 26c0-4.2 2.6-6.6 7.2-6.8 0 4.500-2.700 6.800-7.200 6.800Z" fill={leaf} />
      <path d="M20 30.500c0-4.200-2.600-6.600-7.200-6.800 0 4.500 2.700 6.800 7.200 6.800Z" fill={leaf} />
    </svg>
  );
}

export function Logo({ tone = "forest", size = 32 }: { tone?: "forest" | "white"; size?: number }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <LogoMark size={size} tone={tone} />
      <span className={`text-[17px] leading-none whitespace-nowrap font-semibold tracking-tight ${tone === "white" ? "text-white" : "text-forest"}`}>Axis Greenhouse</span>
    </span>
  );
}
