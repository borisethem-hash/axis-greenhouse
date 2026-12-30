import { z } from "zod";
import { METRIC_SPEC, series } from "@/lib/domain/sensors";
import { metricSchema, ok, route, zoneSchema } from "@/lib/server/http";

const schema = z.object({
  zone: zoneSchema,
  metric: metricSchema,
  hours: z.coerce.number().min(1).max(48).default(3),
  minute: z.coerce.number().int().min(-50_000).max(500_000).default(0),
});

export const GET = route(schema, ({ zone, metric, hours, minute }) => ok({
  zone, metric, unit: METRIC_SPEC[metric].unit, limits: { min: METRIC_SPEC[metric].min, max: METRIC_SPEC[metric].max },
  points: series(zone, metric, minute - hours * 60, minute, { startedAt: null, fixedAt: null }, 15),
}));
