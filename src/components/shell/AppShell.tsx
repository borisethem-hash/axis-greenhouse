"use client";

import clsx from "clsx";
import { ListChecks, Lock, Menu, TriangleAlert, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useEffect, useEffectEvent, useState, type ReactNode } from "react";
import { Logo, LogoMark } from "@/components/brand/Logo";
import { Button, EmptyState, IconButton, LinkButton, Skeleton, useErrorText } from "@/components/ui";
import { toast, Toaster } from "@/components/ui/toast";
import { ACCESS, sectionFromPath, sectionPath, type Section } from "@/lib/domain/permissions";
import { SITE } from "@/lib/domain/seed";
import type { Role } from "@/lib/domain/types";
import { runDetection, tick } from "@/lib/store/actions";
import { setRole, useI18n, useRole } from "@/lib/store/prefs";
import { getState, useMaybeState, usePersistFailed } from "@/lib/store/store";
import { Clocks, LanguageSwitch, Notifications, ROLE_ORDER, RoleSwitcher } from "./controls";
import { DemoGuide } from "./DemoGuide";
import { MOBILE_TABS, NAV_GROUPS, NAV_ICON } from "./nav";

const TICK_MS = 6000;

function useLiveClock(enabled: boolean) {
  const errorText = useErrorText();
  const step = useEffectEvent(() => {
    // Only the window in use moves time forward, so two open windows do not double the pace.
    if (document.hidden || !document.hasFocus()) return;
    tick(1);
    if (getState().clock % 5 === 0) runDetection().catch((e: unknown) => toast(errorText(e), "error"));
  });
  useEffect(() => {
    if (!enabled) return;
    const id = setInterval(() => step(), TICK_MS);
    return () => clearInterval(id);
  }, [enabled]);
}

function NavLinks({ role, section, onNavigate }: { role: Role; section: Section; onNavigate?: () => void }) {
  const { t } = useI18n();
  return (
    <nav aria-label={t("shell.nav")} className="space-y-5">
      {NAV_GROUPS.map((g) => {
        const items = g.sections.filter((s) => ACCESS[role].includes(s));
        if (!items.length) return null;
        return (
          <div key={g.id}>
            <p className="px-3 pb-1 text-[13px] text-white/65">{t(`navGroup.${g.id}`)}</p>
            {items.map((s) => {
              const Icon = NAV_ICON[s];
              return (
                <Link key={s} href={sectionPath(s)} onClick={onNavigate} aria-current={s === section ? "page" : undefined}
                  className={clsx("flex min-h-10 items-center gap-3 rounded-md px-3 text-[15px] transition-colors focus-visible:outline-white", s === section ? "bg-white font-medium text-forest" : "text-white/90 hover:bg-white/10")}>
                  <Icon size={18} strokeWidth={1.8} />{t(`nav.${s}`)}
                </Link>
              );
            })}
          </div>
        );
      })}
    </nav>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const { t, pick } = useI18n();
  const state = useMaybeState();
  const persistFailed = usePersistFailed();
  const role = useRole();
  const path = usePathname();
  const section = sectionFromPath(path);
  const [menu, setMenu] = useState(false);
  const [guide, setGuide] = useState(true);
  useLiveClock(state?.live ?? false);

  if (!state) {
    return (
      <div role="status" aria-label={t("common.loading")} className="lg:pl-60">
        <div className="fixed inset-y-0 left-0 hidden w-60 bg-forest p-5 lg:block"><Logo tone="white" /></div>
        <div className="h-16 border-b border-line bg-white" />
        <div className="space-y-5 p-6"><Skeleton className="h-9 w-72" /><Skeleton className="h-28" /><div className="grid gap-5 lg:grid-cols-3"><Skeleton className="h-96 lg:col-span-2" /><Skeleton className="h-96" /></div></div>
      </div>
    );
  }

  const allowed = ACCESS[role].includes(section);
  const owner = ROLE_ORDER.find((r) => ACCESS[r].includes(section)) ?? "manager";

  return (
    <div className="min-h-dvh lg:pl-60">
      <a href="#main" className="sr-only z-50 rounded-md bg-white px-4 py-2 focus:not-sr-only focus:fixed focus:top-2 focus:left-2">{t("shell.skip")}</a>
      <div className="fixed inset-y-0 left-0 z-20 hidden w-60 flex-col overflow-y-auto bg-forest px-3 py-5 lg:flex">
        <Link href="/" className="mb-7 px-3 focus-visible:outline-white"><Logo tone="white" /></Link>
        <NavLinks role={role} section={section} />
        <p className="mt-auto px-3 pt-6 text-[13px] leading-snug text-white/70">{t("shell.simulated")}</p>
      </div>

      <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-2 border-b border-line bg-white px-3 sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <Link href="/" aria-label="Axis Greenhouse" className="lg:hidden"><LogoMark size={32} /></Link>
          <div className="hidden min-w-0 leading-tight xl:block">
            <p className="truncate font-semibold">{SITE.name}</p>
            <p className="text-[13px] text-mute">{pick(SITE.place)}</p>
          </div>
          <div className="xl:ml-4 xl:border-l xl:border-line xl:pl-5"><Clocks /></div>
        </div>
        <div className="flex items-center gap-1 sm:gap-2">
          <div className="hidden sm:block"><LanguageSwitch /></div>
          {!guide && <IconButton icon={ListChecks} label={t("guide.show")} onClick={() => setGuide(true)} />}
          <Notifications />
          <RoleSwitcher />
        </div>
      </header>

      {persistFailed && <p role="alert" className="flex items-center gap-2 bg-warning-soft px-6 py-2 text-sm text-warning"><TriangleAlert size={16} />{t("error.storage")}</p>}

      <main id="main" className="mx-auto max-w-[1400px] px-4 pt-6 pb-48 sm:px-6 lg:pb-32">
        {allowed ? <Suspense fallback={<Skeleton className="h-80" />}>{children}</Suspense> : (
          <div className="rounded-lg border border-line bg-white">
            <EmptyState icon={Lock} title={t("access.title", { section: t(`nav.${section}`) })} text={t("access.text", { role: t(`role.${role}`) })}
              action={<div className="flex flex-wrap justify-center gap-2"><Button onClick={() => setRole(owner)}>{t("access.switch", { role: t(`role.${owner}`) })}</Button><LinkButton href="/app" variant="secondary">{t("nav.dashboard")}</LinkButton></div>} />
          </div>
        )}
      </main>

      {guide && <Suspense><DemoGuide onHide={() => setGuide(false)} /></Suspense>}

      <nav aria-label={t("shell.nav")} className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-line bg-white pb-[env(safe-area-inset-bottom)] lg:hidden">
        {MOBILE_TABS[role].map((s) => {
          const Icon = NAV_ICON[s];
          return (
            <Link key={s} href={sectionPath(s)} aria-current={s === section ? "page" : undefined} className={clsx("flex h-15 min-w-0 flex-col items-center justify-center gap-0.5 px-1 text-xs", s === section ? "font-semibold text-teal" : "text-mute")}>
              <Icon size={21} strokeWidth={s === section ? 2.2 : 1.7} /><span className="max-w-full truncate">{t(`navShort.${s}`)}</span>
            </Link>
          );
        })}
        <button type="button" onClick={() => setMenu(true)} aria-expanded={menu} className="flex h-15 flex-col items-center justify-center gap-0.5 text-xs text-mute"><Menu size={21} strokeWidth={1.7} />{t("shell.more")}</button>
      </nav>

      {menu && (
        <div role="dialog" aria-modal="true" aria-label={t("shell.nav")} className="fixed inset-0 z-40 overflow-y-auto bg-forest px-4 pt-4 pb-10 lg:hidden">
          <div className="mb-6 flex items-center justify-between"><Logo tone="white" /><button type="button" autoFocus onClick={() => setMenu(false)} aria-label={t("common.close")} className="grid size-11 place-items-center rounded-md text-white hover:bg-white/10"><X size={22} /></button></div>
          <div className="mb-6"><LanguageSwitch onDark /></div>
          <NavLinks role={role} section={section} onNavigate={() => setMenu(false)} />
        </div>
      )}
      <Toaster />
    </div>
  );
}
