import { z } from "zod";

/** Every response states that the content is simulated, for any system that consumes it. */
const META = { simulated: true, source: "axis-greenhouse-demo" } as const;

export const ok = (data: unknown, init?: ResponseInit) => Response.json({ data, meta: META }, init);
export const fail = (status: number, code: string, message: string) =>
  Response.json({ error: { code, message }, meta: META }, { status });

const pause = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Shared guard: failure simulation, JSON parsing, schema validation and error shape. */
export function route<S extends z.ZodType>(schema: S, fn: (input: z.infer<S>) => Promise<Response> | Response, latencyMs = 0) {
  return async (req: Request): Promise<Response> => {
    if (req.headers.get("x-axis-simulate-failure") === "1") {
      await pause(300);
      return fail(503, "simulated_failure", "Simulated service failure (enabled in demo settings)");
    }
    let raw: unknown;
    if (req.method === "GET") raw = Object.fromEntries(new URL(req.url).searchParams);
    else {
      const text = await req.text();
      if (text.length > 1_000_000) return fail(413, "too_large", "Request body is too large");
      try {
        raw = JSON.parse(text);
      } catch {
        return fail(400, "invalid_json", "Request body is not valid JSON");
      }
    }
    const parsed = schema.safeParse(raw);
    if (!parsed.success) return fail(422, "invalid_input", z.prettifyError(parsed.error));
    try {
      if (latencyMs) await pause(latencyMs);
      return await fn(parsed.data);
    } catch (e) {
      console.error(e);
      return fail(500, "internal", "The request could not be completed");
    }
  };
}

export const langSchema = z.enum(["en", "nl", "ja"]);
export const zoneSchema = z.enum(["A1", "A2", "A3", "B1", "B2", "B3"]);
export const metricSchema = z.enum(["humidity", "temperature", "co2", "vpd", "light", "substrate"]);
