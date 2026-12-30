import { ok } from "@/lib/server/http";

export const dynamic = "force-dynamic";

export const GET = () => ok({ status: "ok", time: new Date().toISOString() });
