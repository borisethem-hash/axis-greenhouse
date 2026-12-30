"use client";

import clsx from "clsx";
import { AlertTriangle, CheckCircle2, CircleAlert, Info, LoaderCircle, RotateCw, Sparkles, X, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { useEffect, useId, useRef, type ButtonHTMLAttributes, type ReactNode } from "react";
import { ApiError } from "@/lib/client/api";
import { useI18n } from "@/lib/store/prefs";

type Variant = "primary" | "secondary" | "ghost" | "danger";
const VARIANT: Record<Variant, string> = {
  primary: "bg-forest text-white hover:bg-teal border border-transparent",
  secondary: "bg-white text-ink border border-[#b9c5bd] hover:border-forest hover:bg-mist",
  ghost: "text-forest hover:bg-mist border border-transparent",
  danger: "bg-white text-critical border border-critical/50 hover:bg-critical-soft",
};
const buttonClass = (variant: Variant, small?: boolean) => clsx(
  "inline-flex items-center justify-center gap-2 rounded-md font-medium transition-colors text-center disabled:opacity-50 disabled:pointer-events-none",
  small ? "min-h-9 px-3 py-1.5 text-sm" : "min-h-11 px-4 py-2 text-[15px]", VARIANT[variant],
);

export function Button({ variant = "primary", small, loading, icon: Icon, children, className, disabled, ...rest }:
  ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; small?: boolean; loading?: boolean; icon?: LucideIcon }) {
  return (
    <button type="button" {...rest} disabled={disabled || loading} aria-busy={loading || undefined} className={clsx(buttonClass(variant, small), className)}>
      {loading ? <LoaderCircle size={17} className="animate-spin" /> : Icon ? <Icon size={17} strokeWidth={1.9} className="shrink-0" /> : null}
      {children}
    </button>
  );
}

export function LinkButton({ href, variant = "primary", small, icon: Icon, children, className }:
  { href: string; variant?: Variant; small?: boolean; icon?: LucideIcon; children: ReactNode; className?: string }) {
  return <Link href={href} className={clsx(buttonClass(variant, small), className)}>{Icon && <Icon size={17} strokeWidth={1.9} className="shrink-0" />}{children}</Link>;
}

export function IconButton({ label, icon: Icon, className, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { label: string; icon: LucideIcon }) {
  return (
    <button type="button" {...rest} aria-label={label} title={label} className={clsx("inline-grid size-10 place-items-center rounded-md text-ink hover:bg-mist", className)}>
      <Icon size={19} strokeWidth={1.8} />
    </button>
  );
}

export function PageHeader({ title, lead, actions }: { title: string; lead?: string; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
      <div className="max-w-2xl">
        <h1 className="text-[26px] font-semibold text-forest sm:text-3xl">{title}</h1>
        {lead && <p className="mt-1.5 text-mute">{lead}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function Panel({ title, action, children, className, flush, id }:
  { title?: ReactNode; action?: ReactNode; children: ReactNode; className?: string; flush?: boolean; id?: string }) {
  return (
    <section id={id} className={clsx("min-w-0 rounded-lg border border-line bg-white", className)}>
      {(title || action) && (
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-5 pt-4 pb-3">
          {title && <h2 className="text-[17px] font-semibold">{title}</h2>}
          {action}
        </div>
      )}
      <div className={flush ? "" : clsx("px-5 pb-5", !title && !action && "pt-5")}>{children}</div>
    </section>
  );
}

export type Tone = "ok" | "warning" | "critical" | "info" | "neutral";
const TONE: Record<Tone, { cls: string; icon: LucideIcon | null }> = {
  ok: { cls: "bg-teal-soft text-[#075f57]", icon: CheckCircle2 },
  warning: { cls: "bg-warning-soft text-warning", icon: AlertTriangle },
  critical: { cls: "bg-critical-soft text-critical", icon: CircleAlert },
  info: { cls: "bg-mist text-forest", icon: Info },
  neutral: { cls: "bg-mist text-mute", icon: null },
};
export function Tag({ tone = "neutral", icon, children }: { tone?: Tone; icon?: LucideIcon | null; children: ReactNode }) {
  const Icon = icon === undefined ? TONE[tone].icon : icon;
  return (
    <span className={clsx("inline-flex items-center gap-1.5 rounded-sm px-2 py-0.5 text-[13px] font-medium whitespace-nowrap", TONE[tone].cls)}>
      {Icon && <Icon size={14} strokeWidth={2.1} />}{children}
    </span>
  );
}

export function SimulatedTag({ kind = "ai" }: { kind?: "ai" | "sensor" }) {
  const { t } = useI18n();
  return (
    <span className="inline-flex items-center gap-1.5 rounded-sm border border-dashed border-teal/60 px-2 py-0.5 text-[13px] text-[#075f57]">
      {kind === "ai" && <Sparkles size={13} />}{t(kind === "ai" ? "common.simulatedAi" : "common.simulatedData")}
    </span>
  );
}

export function Field({ label, hint, error, children }:
  { label: string; hint?: string; error?: string | null; children: (p: { id: string; "aria-invalid"?: true; "aria-describedby"?: string }) => ReactNode }) {
  const id = useId();
  const note = error || hint;
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium">{label}</label>
      {children({ id, "aria-invalid": error ? true : undefined, "aria-describedby": note ? `${id}-note` : undefined })}
      {note && <p id={`${id}-note`} className={clsx("mt-1.5 text-sm", error ? "text-critical" : "text-mute")}>{note}</p>}
    </div>
  );
}

export function Segmented<T extends string>({ label, value, options, onChange, className }:
  { label: string; value: T; options: { value: T; label: string }[]; onChange: (v: T) => void; className?: string }) {
  return (
    <div role="group" aria-label={label} className={clsx("inline-flex max-w-full overflow-x-auto rounded-md border border-[#b9c5bd] bg-white p-0.5", className)}>
      {options.map((o) => (
        <button key={o.value} type="button" aria-pressed={o.value === value} onClick={() => onChange(o.value)}
          className={clsx("min-h-9 rounded-sm px-3 text-sm whitespace-nowrap transition-colors", o.value === value ? "bg-forest font-medium text-white" : "text-ink hover:bg-mist")}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function EmptyState({ icon: Icon, title, text, action }: { icon: LucideIcon; title: string; text?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center px-6 py-12 text-center">
      <Icon size={30} strokeWidth={1.5} className="text-teal" />
      <p className="mt-3 font-semibold">{title}</p>
      {text && <p className="mt-1 max-w-md text-mute">{text}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function useErrorText() {
  const { t } = useI18n();
  return (e: unknown) => {
    const code = e instanceof ApiError ? e.code : "";
    if (code === "simulated_failure") return t("error.simulated");
    if (code === "network" || code === "timeout") return t("error.network");
    if (code === "invalid_input" || code === "too_large") return t("error.input");
    return t("error.generic");
  };
}

export function ErrorState({ error, onRetry, compact }: { error: unknown; onRetry?: () => void; compact?: boolean }) {
  const { t } = useI18n();
  const text = useErrorText();
  return (
    <div role="alert" className={clsx("flex flex-wrap items-center gap-3 rounded-md bg-critical-soft text-critical", compact ? "px-3 py-2 text-sm" : "px-4 py-3")}>
      <AlertTriangle size={18} className="shrink-0" />
      <span className="min-w-40 flex-1">{text(error)}</span>
      {onRetry && <Button small variant="danger" icon={RotateCw} onClick={onRetry}>{t("common.retry")}</Button>}
    </div>
  );
}

export const Skeleton = ({ className }: { className?: string }) => <div aria-hidden="true" className={clsx("animate-pulse rounded-md bg-[#e1e8e2]", className)} />;

/** Native dialog: focus trapping, Escape and inert background come from the browser. */
export function Modal({ title, onClose, children, wide }: { title: string; onClose: () => void; children: ReactNode; wide?: boolean }) {
  const { t } = useI18n();
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
    return () => d?.close();
  }, []);
  return (
    <dialog ref={ref} aria-labelledby={titleId} onCancel={(e) => { e.preventDefault(); onClose(); }}
      onMouseDown={(e) => { if (e.target === ref.current) onClose(); }}
      className={clsx("max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] animate-rise overflow-y-auto rounded-lg bg-white p-0", wide ? "max-w-3xl" : "max-w-lg")}>
      <div className="sticky top-0 z-10 flex items-center justify-between gap-4 border-b border-line bg-white px-5 py-3">
        <h2 id={titleId} className="text-lg font-semibold">{title}</h2>
        <IconButton icon={X} label={t("common.close")} onClick={onClose} />
      </div>
      <div className="p-5">{children}</div>
    </dialog>
  );
}

export function Avatar({ initials, dark }: { initials: string; dark?: boolean }) {
  return <span aria-hidden="true" className={clsx("inline-grid size-8 shrink-0 place-items-center rounded-full text-xs font-semibold", dark ? "bg-white text-forest" : "bg-mist text-forest")}>{initials}</span>;
}

export const Th = ({ children, right }: { children?: ReactNode; right?: boolean }) =>
  <th scope="col" className={clsx("px-3 py-2.5 text-[13px] font-medium whitespace-nowrap text-mute first:pl-5 last:pr-5", right ? "text-right" : "text-left")}>{children}</th>;
export const Td = ({ children, right, className }: { children?: ReactNode; right?: boolean; className?: string }) =>
  <td className={clsx("px-3 py-3 align-middle first:pl-5 last:pr-5", right && "text-right tabular-nums", className)}>{children}</td>;
export const Table = ({ head, children }: { head: ReactNode; children: ReactNode }) => (
  <div className="overflow-x-auto"><table className="w-full border-collapse text-sm"><thead className="border-y border-line bg-paper/70"><tr>{head}</tr></thead><tbody className="divide-y divide-line">{children}</tbody></table></div>
);
