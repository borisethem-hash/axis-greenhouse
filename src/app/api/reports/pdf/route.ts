import { pdfSchema, renderPdf } from "@/lib/server/pdf";
import { route } from "@/lib/server/http";

export const runtime = "nodejs";

export const POST = route(pdfSchema, async (input) => {
  const pdf = await renderPdf(input);
  return new Response(new Uint8Array(pdf), {
    headers: { "content-type": "application/pdf", "content-disposition": `attachment; filename="${input.fileName}.pdf"` },
  });
});
