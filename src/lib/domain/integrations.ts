import type { Localized } from "./types";

const l = (en: string, nl: string, ja: string): Localized => ({ en, nl, ja });

export interface IntegrationDef {
  id: string;
  name: Localized;
  protocol: string;
  direction: "in" | "out" | "both";
  description: Localized;
  event: string;
}

/** Demonstration connectors. None of them opens a connection to an outside system. */
export const INTEGRATIONS: IntegrationDef[] = [
  { id: "climate", name: l("Climate computer", "Klimaatcomputer", "環境制御コンピューター"), protocol: "OPC UA / MQTT", direction: "in", event: "sensor.readings.received",
    description: l("Reads sensor values and vent positions every five minutes.", "Leest elke vijf minuten sensorwaarden en raamstanden uit.", "5分ごとにセンサー値と天窓の開度を取得します。") },
  { id: "weather", name: l("Weather service", "Weerdienst", "気象サービス"), protocol: "REST", direction: "in", event: "weather.forecast.updated",
    description: l("Outdoor temperature, wind and radiation forecast for the site.", "Verwachting van buitentemperatuur, wind en straling voor de locatie.", "拠点の外気温・風・日射の予報を取得します。") },
  { id: "energy", name: l("Energy meter and tariffs", "Energiemeter en tarieven", "電力メーターと料金"), protocol: "REST", direction: "in", event: "energy.tariff.updated",
    description: l("Hourly meter readings and electricity tariffs.", "Meterstanden per uur en elektriciteitstarieven.", "1時間ごとの検針値と電力料金を取得します。") },
  { id: "supportdesk", name: l("Supplier service desk", "Servicedesk leverancier", "メーカーのサービスデスク"), protocol: "Webhook", direction: "both", event: "ticket.created",
    description: l("Exchanges translated tickets with the supplier in the Netherlands.", "Wisselt vertaalde tickets uit met de leverancier in Nederland.", "翻訳済みチケットをオランダのメーカーと連携します。") },
  { id: "erp", name: l("ERP and inventory", "ERP en voorraad", "ERP・在庫管理"), protocol: "REST", direction: "both", event: "part.reserved",
    description: l("Reserves spare parts and posts labour hours.", "Reserveert onderdelen en boekt arbeidsuren.", "交換部品を引き当て、作業時間を登録します。") },
  { id: "chat", name: l("Team messaging", "Teamberichten", "チームメッセージ"), protocol: "Webhook", direction: "out", event: "incident.created",
    description: l("Notifies the shift team when an incident is created.", "Meldt nieuwe incidenten aan het dienstteam.", "インシデント発生時に担当シフトへ通知します。") },
];
