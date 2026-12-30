"use client";

import clsx from "clsx";
import { ArrowDownLeft, ArrowUpRight, FlaskConical, Play, Plug, Unplug } from "lucide-react";
import { useState } from "react";
import { useFormat } from "@/components/app/hooks";
import { LogoMark } from "@/components/brand/Logo";
import { Button, EmptyState, ErrorState, Field, PageHeader, Panel, Table, Tag, Td, Th, useErrorText } from "@/components/ui";
import { toast } from "@/components/ui/toast";
import { getRaw } from "@/lib/client/api";
import { INTEGRATIONS } from "@/lib/domain/integrations";
import { can } from "@/lib/domain/permissions";
import { ZONES } from "@/lib/domain/sensors";
import { testIntegration, toggleIntegration } from "@/lib/store/actions";
import { useI18n, useRole } from "@/lib/store/prefs";
import { useAppState } from "@/lib/store/store";

const ENDPOINTS = ["zones", "readings", "energy"] as const;

function Explorer() {
  const { t } = useI18n();
  const { clock } = useAppState();
  const [endpoint, setEndpoint] = useState<(typeof ENDPOINTS)[number]>("readings");
  const [zone, setZone] = useState("B3");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [result, setResult] = useState<{ status: number; ms: number; body: unknown } | null>(null);
  const path = `/api/v1/${endpoint}?${endpoint === "readings" ? `zone=${zone}&metric=humidity&hours=3&` : endpoint === "energy" ? `range=7d&zone=${zone}&` : ""}minute=${clock}`;
  const run = async () => {
    setBusy(true);
    setError(null);
    try { setResult(await getRaw(path)); } catch (e) { setError(e); setResult(null); } finally { setBusy(false); }
  };
  return (
    <Panel title={t("integration.api")}>
      <p className="mb-4 text-mute">{t("integration.apiText")}</p>
      <div className="flex flex-wrap items-end gap-3">
        <Field label={t("integration.endpoint")}>{(p) => <select {...p} className="field w-auto" value={endpoint} onChange={(e) => { setEndpoint(e.target.value as typeof endpoint); setResult(null); }}>{ENDPOINTS.map((x) => <option key={x} value={x}>GET /api/v1/{x}</option>)}</select>}</Field>
        {endpoint !== "zones" && <Field label={t("common.zone")}>{(p) => <select {...p} className="field w-auto" value={zone} onChange={(e) => { setZone(e.target.value); setResult(null); }}>{ZONES.map((z) => <option key={z}>{z}</option>)}</select>}</Field>}
        <Button icon={Play} loading={busy} onClick={run} data-testid="api-run">{t("integration.run")}</Button>
      </div>
      <p className="mt-4 rounded-md bg-mist px-3 py-2 font-mono text-sm break-all">{path}</p>
      {error !== null && <div className="mt-3"><ErrorState error={error} onRetry={run} /></div>}
      {result && <><p className="mt-3 flex items-center gap-2 text-sm"><Tag tone="ok">{result.status}</Tag>{result.ms} ms</p><pre tabIndex={0} data-testid="api-result" className="mt-2 max-h-72 overflow-auto rounded-md bg-forest-deep p-4 text-[13px] leading-relaxed text-[#d8ece6]">{JSON.stringify(result.body, null, 2)}</pre></>}
    </Panel>
  );
}

export default function IntegrationsPage() {
  const { t, pick } = useI18n();
  const role = useRole();
  const { integrations, integrationLog, tickets, incidents } = useAppState();
  const fmt = useFormat();
  const errorText = useErrorText();
  const manage = can(role, "integration.manage");
  const [busy, setBusy] = useState<string | null>(null);
  const [openLog, setOpenLog] = useState<string | null>(null);
  const test = async (id: string) => {
    setBusy(id);
    try {
      const reference = id === "supportdesk" ? tickets[0]?.id : id === "chat" ? incidents[0]?.id : null;
      await testIntegration(id, reference ?? null);
      toast(t("integration.tested"));
    } catch (e) {
      toast(errorText(e), "error");
    } finally {
      setBusy(null);
    }
  };
  const node = (id: string) => {
    const d = INTEGRATIONS.find((i) => i.id === id)!;
    const on = integrations[id]?.connected;
    return <li key={id} className={clsx("flex items-center gap-2.5 rounded-md border px-3.5 py-2.5 text-sm font-medium", on ? "border-teal bg-white" : "border-dashed border-[#b9c5bd] text-mute")}><span className={clsx("size-2.5 shrink-0 rounded-full", on ? "bg-teal" : "border border-mute")} />{pick(d.name)}</li>;
  };
  return (
    <>
      <PageHeader title={t("nav.integrations")} lead={t("integration.lead")} />
      <Panel className="mb-5 bg-mist!" title={t("integration.flow")}>
        <div className="grid items-center gap-4 md:grid-cols-[1fr_auto_1fr] md:gap-8">
          <div><p className="mb-2 flex items-center gap-1.5 text-sm text-mute"><ArrowDownLeft size={16} />{t("integration.in")}</p><ul className="space-y-2">{["climate", "weather", "energy"].map(node)}</ul></div>
          <div className="mx-auto flex flex-col items-center gap-2 rounded-lg bg-white px-8 py-6 text-center"><LogoMark size={52} /><p className="font-semibold">Axis Greenhouse</p><p className="text-sm text-mute">REST, webhooks</p></div>
          <div><p className="mb-2 flex items-center gap-1.5 text-sm text-mute"><ArrowUpRight size={16} />{t("integration.out")}</p><ul className="space-y-2">{["supportdesk", "erp", "chat"].map(node)}</ul></div>
        </div>
      </Panel>
      <div className="mb-5 grid gap-px overflow-hidden rounded-lg border border-line bg-line md:grid-cols-2 xl:grid-cols-3">
        {INTEGRATIONS.map((d) => {
          const s = integrations[d.id];
          return (
            <section key={d.id} className="flex flex-col bg-white p-5">
              <div className="flex items-start justify-between gap-3"><h2 className="font-semibold">{pick(d.name)}</h2><Tag tone={s?.connected ? "ok" : "neutral"}>{t(s?.connected ? "integration.connected" : "integration.disconnected")}</Tag></div>
              <p className="mt-1.5 flex-1">{pick(d.description)}</p>
              <p className="mt-3 text-sm text-mute">{d.protocol}{s && s.lastSync !== null && `, ${t("integration.last", { time: fmt.dateTime(s.lastSync) })}`}</p>
              {manage && <div className="mt-4 flex flex-wrap gap-2">
                <Button small variant="secondary" icon={FlaskConical} disabled={!s?.connected} loading={busy === d.id} onClick={() => test(d.id)}>{t("integration.test")}</Button>
                <Button small variant="ghost" icon={s?.connected ? Unplug : Plug} onClick={() => { toggleIntegration(d.id, !s?.connected); toast(t(s?.connected ? "integration.off" : "integration.on")); }}>{t(s?.connected ? "integration.disconnect" : "integration.connect")}</Button>
              </div>}
            </section>
          );
        })}
      </div>
      <div className="grid items-start gap-5 xl:grid-cols-2">
        <Explorer />
        <Panel flush title={t("integration.log")}>
          {integrationLog.length === 0 ? <EmptyState icon={FlaskConical} title={t("integration.logEmpty")} text={t("integration.logEmptyText")} /> : (
            <Table head={<><Th>{t("common.time")}</Th><Th>{t("integration.event")}</Th><Th>{t("common.status")}</Th><Th right>ms</Th></>}>
              {integrationLog.map((x) => (
                <tr key={x.id}><Td className="align-top whitespace-nowrap">{fmt.time(x.at)}</Td>
                  <Td><button type="button" aria-expanded={openLog === x.id} onClick={() => setOpenLog(openLog === x.id ? null : x.id)} className="inline-flex min-h-8 items-center gap-1.5 text-left font-medium hover:underline">{x.direction === "in" ? <ArrowDownLeft size={15} /> : <ArrowUpRight size={15} />}{x.event}</button>{openLog === x.id && <pre className="mt-1 rounded-md bg-mist p-3 text-[13px] whitespace-pre-wrap">{x.payload}</pre>}</Td>
                  <Td className="align-top"><Tag tone="ok">{x.status} {t("integration.simulated")}</Tag></Td><Td right className="align-top">{x.durationMs}</Td></tr>
              ))}
            </Table>
          )}
        </Panel>
      </div>
    </>
  );
}
