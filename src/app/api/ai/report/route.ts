import { ok, route } from "@/lib/server/http";
import { composeReport, factsSchema } from "@/lib/server/report";

export const POST = route(factsSchema, (facts) => ok(composeReport(facts)), 700);
