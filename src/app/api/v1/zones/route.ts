import { z } from "zod";
import { METRICS, METRIC_SPEC, reading, ZONES } from "@/lib/domain/sensors";
import { ZONE_INFO } from "@/lib/domain/seed";
import { ok, route } from "@/lib/server/http";

const schema = z.object({ minute: z.coerce.number().int().min(-50_000).max(500_000).default(0) });

export const GET = route(schema, ({ minute }) => ok(ZONES.map((zone) => ({
  zone, crop: ZONE_INFO[zone].crop.en, areaM2: ZONE_INFO[zone].area,
  readings: Object.fromEntries(METRICS.map((m) => [m, { value: reading(zone, m, minute, { startedAt: null, fixedAt: null }), unit: METRIC_SPEC[m].unit }])),
}))));
