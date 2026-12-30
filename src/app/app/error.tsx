"use client";

import { RotateCcw, RotateCw } from "lucide-react";
import { useEffect } from "react";
import { Button } from "@/components/ui";
import { resetDemo } from "@/lib/store/actions";
import { useI18n } from "@/lib/store/prefs";

export default function AppError({ error, reset }: { error: Error; reset: () => void }) {
  const { t } = useI18n();
  useEffect(() => { console.error(error); }, [error]);
  return (
    <div role="alert" className="rounded-lg border border-line bg-white px-6 py-14 text-center">
      <h1 className="text-2xl font-semibold">{t("crash.title")}</h1><p className="mt-2 text-mute">{t("crash.text")}</p>
      <div className="mt-6 flex flex-wrap justify-center gap-2"><Button icon={RotateCw} onClick={reset}>{t("common.retry")}</Button><Button variant="danger" icon={RotateCcw} onClick={() => { resetDemo(); reset(); }}>{t("settings.reset")}</Button></div>
    </div>
  );
}
