"use client";

import clsx from "clsx";
import { Bell, Check, ChevronDown, Pause, Play } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useFormat, roleHolder } from "@/components/app/hooks";
import { Avatar, IconButton } from "@/components/ui";
import { ACCESS, sectionFromPath } from "@/lib/domain/permissions";
import { LANGS, type Role } from "@/lib/domain/types";
import { LANG_NAME } from "@/lib/i18n";
import { markRead, setLive } from "@/lib/store/actions";
import { setLang, setRole, useI18n, useRole } from "@/lib/store/prefs";
import { useAppState } from "@/lib/store/store";

export const ROLE_ORDER: Role[] = ["manager", "technician", "support", "director"];

export function LanguageSwitch({ onDark }: { onDark?: boolean }) {
  const { lang, t } = useI18n();
  return (
    <div role="group" aria-label={t("shell.language")} className={clsx("inline-flex rounded-md border p-0.5", onDark ? "border-white/35" : "border-[#b9c5bd]")}>
      {LANGS.map((l) => (
        <button key={l} type="button" lang={l} aria-label={LANG_NAME[l]} aria-pressed={l === lang} onClick={() => setLang(l)}
          className={clsx("min-h-8 min-w-9 rounded-sm px-1.5 text-sm font-medium transition-colors", l === lang ? (onDark ? "bg-white text-forest" : "bg-forest text-white") : onDark ? "text-white hover:bg-white/15" : "hover:bg-mist")}>
          {l === "ja" ? "日本" : l.toUpperCase()}
        </button>
      ))}
    </div>
  );
}

function Popover({ label, trigger, children, align = "right" }:
  { label: string; trigger: (p: { onClick: () => void; "aria-expanded": boolean }) => ReactNode; children: (close: () => void) => ReactNode; align?: "right" | "left" }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const down = (e: PointerEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(false); ref.current?.querySelector("button")?.focus(); } };
    document.addEventListener("pointerdown", down);
    document.addEventListener("keydown", key);
    return () => { document.removeEventListener("pointerdown", down); document.removeEventListener("keydown", key); };
  }, [open]);
  return (
    <div ref={ref} className="relative">
      {trigger({ onClick: () => setOpen(!open), "aria-expanded": open })}
      {open && (
        <div role="region" aria-label={label} className={clsx("absolute top-full z-40 mt-2 max-h-[70dvh] w-[min(22rem,calc(100vw-2rem))] animate-rise overflow-y-auto rounded-lg border border-line bg-white p-2 shadow-xl", align === "right" ? "right-0" : "left-0")}>
          {children(() => setOpen(false))}
        </div>
      )}
    </div>
  );
}

export function RoleSwitcher() {
  const { t, lang } = useI18n();
  const role = useRole();
  const router = useRouter();
  const me = roleHolder(role);
  return (
    <Popover label={t("shell.switchRole")} trigger={(p) => (
      <button type="button" {...p} data-testid="role-switcher" className="flex min-h-11 items-center gap-2.5 rounded-md px-2 text-left hover:bg-mist">
        <Avatar initials={me.initials} />
        <span className="hidden leading-tight md:block">
          <span className="block text-sm font-medium">{lang === "ja" ? me.nameJa : me.name}</span>
          <span className="block text-[13px] text-mute">{t(`role.${role}`)}</span>
        </span>
        <ChevronDown size={16} className="text-mute" /><span className="sr-only">{t("shell.switchRole")}</span>
      </button>
    )}>
      {(close) => (
        <>
          <p className="px-3 pt-2 pb-2 text-sm text-mute">{t("shell.switchRoleText")}</p>
          {ROLE_ORDER.map((r) => {
            const p = roleHolder(r);
            return (
              <button key={r} type="button" data-testid={`role-${r}`} aria-pressed={r === role}
                onClick={() => {
                  setRole(r);
                  close();
                  if (!ACCESS[r].includes(sectionFromPath(window.location.pathname))) router.push("/app");
                }}
                className={clsx("flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-left hover:bg-mist", r === role && "bg-mist")}>
                <Avatar initials={p.initials} dark={r === role} />
                <span className="flex-1 leading-tight">
                  <span className="block font-medium">{lang === "ja" ? p.nameJa : p.name}</span>
                  <span className="block text-sm text-mute">{t(`role.${r}`)}, {t(r === "support" ? "place.nl" : "place.jp")}</span>
                </span>
                {r === role && <Check size={18} className="text-teal" />}
              </button>
            );
          })}
        </>
      )}
    </Popover>
  );
}

export function Notifications() {
  const { t, pick } = useI18n();
  const role = useRole();
  const { notifications } = useAppState();
  const fmt = useFormat();
  const mine = notifications.filter((n) => n.roles.includes(role));
  const unread = mine.filter((n) => !n.readBy.includes(role));
  return (
    <Popover label={t("shell.notifications")} trigger={(p) => (
      <span className="relative">
        <IconButton icon={Bell} label={`${t("shell.notifications")} (${unread.length})`} {...p} />
        {unread.length > 0 && <span className="pointer-events-none absolute top-0.5 right-0.5 grid h-4.5 min-w-4.5 place-items-center rounded-full bg-critical px-1 text-[11px] font-semibold text-white">{unread.length}</span>}
      </span>
    )}>
      {(close) => (
        <>
          <div className="flex items-center justify-between px-3 py-1.5">
            <p className="font-semibold">{t("shell.notifications")}</p>
            {unread.length > 0 && <button type="button" onClick={() => markRead(role, mine.map((n) => n.id))} className="min-h-8 text-sm font-medium text-teal hover:underline">{t("shell.markRead")}</button>}
          </div>
          {mine.length === 0 && <p className="px-3 py-6 text-center text-mute">{t("shell.noNotifications")}</p>}
          {mine.map((n) => (
            <Link key={n.id} href={n.href} onClick={() => { markRead(role, [n.id]); close(); }} className="flex gap-3 rounded-md px-3 py-2.5 hover:bg-mist">
              <span className={clsx("mt-2 size-2 shrink-0 rounded-full", n.readBy.includes(role) ? "bg-line" : n.tone === "critical" ? "bg-critical" : n.tone === "warning" ? "bg-[#c77f0a]" : "bg-teal")} />
              <span><span className={clsx("block text-sm", !n.readBy.includes(role) && "font-medium")}>{pick(n.text)}</span><span className="text-[13px] text-mute">{fmt.dateTime(n.at)}</span></span>
            </Link>
          ))}
        </>
      )}
    </Popover>
  );
}

export function Clocks() {
  const { t } = useI18n();
  const { clock, live } = useAppState();
  const jp = useFormat(), nl = useFormat("Europe/Amsterdam");
  return (
    <div className="flex items-center gap-1">
      <div className="flex gap-4 text-sm leading-tight tabular-nums" aria-label={t("shell.clock")}>
        <span><span className="block text-[13px] text-mute">{t("place.sendai")}</span><span className="font-medium">{jp.time(clock)}</span></span>
        <span className="hidden sm:block"><span className="block text-[13px] text-mute">{t("place.delft")}</span><span className="font-medium">{nl.time(clock)}</span></span>
      </div>
      <IconButton icon={live ? Pause : Play} label={t(live ? "shell.pause" : "shell.play")} onClick={() => setLive(!live)} />
    </div>
  );
}
