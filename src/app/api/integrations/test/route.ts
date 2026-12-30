import { z } from "zod";
import { INTEGRATIONS } from "@/lib/domain/integrations";
import { fail, ok, route } from "@/lib/server/http";

const schema = z.object({ id: z.string(), reference: z.string().max(40).nullable().default(null) });

const PAYLOADS: Record<string, (ref: string | null) => unknown> = {
  climate: () => ({ zone: "B3", humidity: 78.2, temperature: 18.4, ventPosition: 12 }),
  weather: () => ({ location: "Sendai", outdoorTemperature: 3.1, windSpeed: 4.2, radiation: 85 }),
  energy: () => ({ meter: "MAIN-01", tariffYenPerKwh: 27.5, validFrom: "16:00" }),
  supportdesk: (ref) => ({ ticket: ref ?? "T-2208", from: "ja", to: "nl", status: "delivered (simulated)" }),
  erp: (ref) => ({ part: "RV-240-PINION", quantity: 1, reference: ref ?? "W-306", warehouse: "SENDAI" }),
  chat: (ref) => ({ channel: "late-shift", reference: ref ?? "INC-1041", text: "Incident update" }),
};

export const POST = route(schema, ({ id, reference }) => {
  const def = INTEGRATIONS.find((i) => i.id === id);
  if (!def) return fail(404, "unknown_integration", `No integration named ${id}`);
  return ok({ event: def.event, direction: def.direction === "in" ? "in" : "out", status: 200, delivered: false, payload: PAYLOADS[id](reference) });
}, 450);
