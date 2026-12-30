import { z } from "zod";
import { langSchema, ok, route } from "@/lib/server/http";
import { translate } from "@/lib/server/translation";

const schema = z.object({ text: z.string().trim().min(1).max(4000), from: langSchema, to: langSchema });

export const POST = route(schema, ({ text, from, to }) => ok(translate(text, from, to)), 350);
