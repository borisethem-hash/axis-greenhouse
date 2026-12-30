import { z } from "zod";
import { energyRows, peakDemand, total } from "@/lib/domain/energy";
import { ok, route, zoneSchema } from "@/lib/server/http";

const schema = z.object({
  range: z.enum(["today", "7d", "30d"]).default("7d"),
  zone: z.union([zoneSchema, z.literal("all")]).default("all"),
  minute: z.coerce.number().int().min(-50_000).max(500_000).default(0),
});

export const GET = route(schema, ({ range, zone, minute }) => {
  const rows = energyRows(range, minute, zone);
  return ok({ range, zone, totalKwh: total(rows), peakKw: peakDemand(range, minute, zone).kw, rows });
});
