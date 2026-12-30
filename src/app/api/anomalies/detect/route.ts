import { z } from "zod";
import { detect } from "@/lib/domain/detection";
import { metricSchema, ok, route, zoneSchema } from "@/lib/server/http";

const schema = z.object({
  series: z.array(z.object({
    zone: zoneSchema,
    metric: metricSchema,
    points: z.array(z.object({ t: z.number(), v: z.number() })).max(600),
  })).max(60),
});

export const POST = route(schema, ({ series }) => ok({ detections: detect(series) }));
