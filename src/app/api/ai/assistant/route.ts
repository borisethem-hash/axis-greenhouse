import { z } from "zod";
import { answer } from "@/lib/server/assistant";
import { langSchema, ok, route } from "@/lib/server/http";

const schema = z.object({ question: z.string().trim().min(3).max(500), lang: langSchema });

export const POST = route(schema, ({ question, lang }) => ok(answer(question, lang)), 600);
