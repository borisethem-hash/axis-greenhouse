"use client";

import clsx from "clsx";
import { Check, RotateCcw } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { roleHolder } from "@/components/app/hooks";
import { ROLE_ORDER } from "@/components/shell/controls";
import { Avatar, Button, Modal, PageHeader, Panel } from "@/components/ui";
import { toast } from "@/components/ui/toast";
import { LANGS } from "@/lib/domain/types";
import { LANG_NAME } from "@/lib/i18n";
import { resetDemo, setLive, setSimulateFailure } from "@/lib/store/actions";
import { setLang, setRole, useI18n, useRole } from "@/lib/store/prefs";
import { useAppState } from "@/lib/store/store";

function Toggle({ label, text, on, onChange, testId }: { label: string; text: string; on: boolean; onChange: (v: boolean) => void; testId?: string }) {
  return (
    <div className="flex items-start justify-between gap-6 border-t border-line py-4 first:border-0 first:pt-0">
      <div><p className="font-medium">{label}</p><p className="text-sm text-mute">{text}</p></div>
      <button type="button" role="switch" aria-checked={on} aria-label={label} data-testid={testId} onClick={() => onChange(!on)} className={clsx("relative mt-1 h-7 w-12 shrink-0 rounded-full transition-colors", on ? "bg-teal" : "bg-[#8a9992]")}><span className={clsx("absolute top-1 left-1 size-5 rounded-full bg-white transition-transform", on && "translate-x-5")} /></button>
    </div>
  );
}

export default function SettingsPage() {
  const { t, lang } = useI18n();
  const role = useRole();
  const { live, simulateFailure } = useAppState();
  const router = useRouter();
  const [confirm, setConfirm] = useState(false);
  return (
    <>
      <PageHeader title={t("nav.settings")} lead={t("settings.lead")} />
      <div className="grid items-start gap-5 lg:grid-cols-2">
        <Panel title={t("settings.role")}>
          <ul className="space-y-2">{ROLE_ORDER.map((r) => { const p = roleHolder(r); return (
            <li key={r}><button type="button" aria-pressed={r === role} onClick={() => { setRole(r); toast(t("settings.roleToast", { role: t(`role.${r}`) })); }} className={clsx("flex w-full items-center gap-3 rounded-md border px-4 py-3 text-left", r === role ? "border-teal bg-teal-soft" : "border-line hover:border-forest")}>
              <Avatar initials={p.initials} dark /><span className="flex-1"><span className="block font-medium">{lang === "ja" ? p.nameJa : p.name}, {t(`role.${r}`).toLowerCase()}</span><span className="block text-sm text-mute">{t(`role.${r}.text`)}</span></span>{r === role && <Check size={19} className="text-teal" />}
            </button></li>); })}</ul>
        </Panel>
        <div className="space-y-5">
          <Panel title={t("shell.language")}><div className="flex flex-wrap gap-2">{LANGS.map((l) => <Button key={l} variant={l === lang ? "primary" : "secondary"} lang={l} aria-pressed={l === lang} onClick={() => setLang(l)}>{LANG_NAME[l]}</Button>)}</div><p className="mt-3 text-sm text-mute">{t("settings.languageText")}</p></Panel>
          <Panel title={t("settings.demo")}>
            <Toggle label={t("settings.live")} text={t("settings.liveText")} on={live} onChange={setLive} />
            <Toggle label={t("settings.failure")} text={t("settings.failureText")} on={simulateFailure} onChange={setSimulateFailure} testId="toggle-failure" />
            <div className="border-t border-line pt-4"><p className="font-medium">{t("settings.reset")}</p><p className="mb-3 text-sm text-mute">{t("settings.resetText")}</p><Button variant="danger" icon={RotateCcw} onClick={() => setConfirm(true)} data-testid="reset">{t("settings.resetButton")}</Button></div>
          </Panel>
          <Panel title={t("settings.about")}><p>{t("settings.aboutText")}</p><Link href="/credits" className="mt-3 inline-block font-medium text-teal hover:underline">{t("settings.credits")}</Link></Panel>
        </div>
      </div>
      {confirm && <Modal title={t("settings.reset")} onClose={() => setConfirm(false)}><p>{t("settings.resetConfirm")}</p><div className="mt-5 flex flex-wrap gap-2"><Button data-testid="reset-confirm" onClick={() => { resetDemo(); setRole("manager"); setConfirm(false); toast(t("settings.resetDone")); router.push("/app"); }}>{t("settings.resetButton")}</Button><Button variant="ghost" onClick={() => setConfirm(false)}>{t("common.cancel")}</Button></div></Modal>}
    </>
  );
}
