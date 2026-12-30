import path from "node:path";
import PDFDocument from "pdfkit";
import { z } from "zod";
import { ticks } from "@/lib/domain/ticks";

const text = z.string().max(6000);

export const pdfSchema = z.object({
  fileName: z.string().regex(/^[A-Za-z0-9._-]{1,80}$/),
  title: text, subtitle: text,
  meta: z.array(z.tuple([text, text])).max(8),
  notice: text,
  pageLabel: z.string().max(40),
  sections: z.array(z.object({
    heading: text,
    paragraphs: z.array(text).max(30),
    bullets: z.array(text).max(30).optional(),
    table: z.object({ columns: z.array(text).min(1).max(8), rows: z.array(z.array(text).max(8)).max(80) }).optional(),
  })).max(20),
  chart: z.object({
    title: text, unit: z.string().max(20), limit: z.number().nullable(), limitLabel: text.nullable(),
    points: z.array(z.tuple([z.string().max(20), z.number()])).max(400),
  }).nullable(),
});
export type PdfInput = z.infer<typeof pdfSchema>;

const INK = "#192C29", MUTED = "#5A6B66", GREEN = "#123E35", TEAL = "#087B71", LINE = "#D9E0DA";
const FONT = path.join(process.cwd(), "assets", "fonts", "IBMPlexSansJP-Regular.ttf");
const BOLD = path.join(process.cwd(), "assets", "fonts", "IBMPlexSansJP-SemiBold.ttf");
const M = 52;

/** The Japanese font draws a full-width degree sign, which splits "°C". The single glyph stays together. */
const joinUnits = <T,>(v: T): T => JSON.parse(JSON.stringify(v).replaceAll("°C", "℃"));

export function renderPdf(raw: PdfInput): Promise<Buffer> {
  const input = joinUnits(raw);
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: "A4", margins: { top: M, left: M, right: M, bottom: 64 }, bufferPages: true, font: FONT, info: { Title: input.title, Author: "Axis Greenhouse (demonstration)" } });
    const chunks: Buffer[] = [];
    doc.on("data", (c: Buffer) => chunks.push(c));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);
    doc.registerFont("body", FONT);
    doc.registerFont("bold", BOLD);

    const width = doc.page.width - M * 2;
    const bottom = () => doc.page.height - 64;
    const need = (h: number) => { if (doc.y + h > bottom()) doc.addPage(); };

    // Letterhead
    const g = 11;
    doc.save().translate(M, M - 6).lineWidth(2).strokeColor(GREEN).lineJoin("miter")
      .moveTo(0, g * 2).lineTo(0, g).lineTo(g, 2).lineTo(g * 2, g).lineTo(g * 2, g * 2).stroke()
      .moveTo(g, 2).lineTo(g, g * 2).stroke().restore();
    doc.font("bold").fontSize(12).fillColor(GREEN).text("Axis Greenhouse", M + 32, M - 2, { lineBreak: false });
    doc.moveTo(M, M + 26).lineTo(M + width, M + 26).lineWidth(0.7).strokeColor(LINE).stroke();

    doc.font("bold").fontSize(22).fillColor(INK).text(input.title, M, M + 44, { width });
    doc.font("body").fontSize(12).fillColor(MUTED).text(input.subtitle, { width });
    doc.moveDown(0.8);
    for (const [k, v] of input.meta) {
      const y = doc.y;
      doc.font("body").fontSize(9).fillColor(MUTED).text(k, M, y, { width: 120 });
      doc.fillColor(INK).text(v, M + 124, y, { width: width - 124 });
    }
    doc.moveDown(0.6);
    const ny = doc.y;
    doc.font("body").fontSize(8.5);
    const nh = doc.heightOfString(input.notice, { width: width - 20 }) + 12;
    doc.rect(M, ny, width, nh).fill("#EEF4F0");
    doc.fillColor(GREEN).text(input.notice, M + 10, ny + 5, { width: width - 20 });
    doc.y = ny + nh + 14;
    doc.x = M;

    if (input.chart && input.chart.points.length > 1) drawChart(doc, input.chart, width);

    for (const s of input.sections) {
      need(60);
      doc.font("bold").fontSize(13).fillColor(GREEN).text(s.heading, M, doc.y, { width });
      doc.moveDown(0.35);
      for (const p of s.paragraphs) {
        doc.font("body").fontSize(10).fillColor(INK).text(p, M, doc.y, { width, lineGap: 3 });
        doc.moveDown(0.4);
      }
      for (const b of s.bullets ?? []) {
        need(20);
        const y = doc.y;
        doc.rect(M + 2, y + 6, 4, 4).fill(TEAL);
        doc.font("body").fontSize(10).fillColor(INK).text(b, M + 16, y, { width: width - 16, lineGap: 3 });
        doc.moveDown(0.25);
      }
      if (s.table) drawTable(doc, s.table, width, need);
      doc.x = M;
      doc.moveDown(0.9);
    }

    const pages = doc.bufferedPageRange();
    for (let i = 0; i < pages.count; i++) {
      doc.switchToPage(i);
      doc.page.margins.bottom = 0;
      doc.font("body").fontSize(8).fillColor(MUTED)
        .text(`${input.pageLabel} ${i + 1} / ${pages.count}`, M, doc.page.height - 40, { width, align: "right", lineBreak: false });
    }
    doc.end();
  });
}

function drawTable(doc: PDFKit.PDFDocument, table: { columns: string[]; rows: string[][] }, width: number, need: (h: number) => void) {
  const n = table.columns.length;
  // Column widths follow the longest content, with a floor so short columns stay readable.
  const size = (s: string) => doc.widthOfString(s);
  doc.font("body").fontSize(9);
  const natural = table.columns.map((c, i) => Math.min(260, Math.max(size(c), ...table.rows.map((r) => size(r[i] ?? ""))) + 14));
  const sum = natural.reduce((a, b) => a + b, 0);
  const cols = natural.map((w) => (w / sum) * width);
  const draw = (cells: string[], bold: boolean) => {
    doc.font(bold ? "bold" : "body").fontSize(9);
    const h = Math.max(...cells.map((c, i) => doc.heightOfString(c || " ", { width: cols[i] - 10 }))) + 8;
    need(h);
    const y = doc.y;
    let x = M;
    for (let i = 0; i < n; i++) {
      doc.fillColor(bold ? MUTED : INK).text(cells[i] ?? "", x, y + 4, { width: cols[i] - 10 });
      x += cols[i];
    }
    doc.moveTo(M, y + h).lineTo(M + width, y + h).lineWidth(0.5).strokeColor(LINE).stroke();
    doc.y = y + h;
  };
  draw(table.columns, true);
  for (const r of table.rows) draw(r, false);
}

function drawChart(doc: PDFKit.PDFDocument, chart: NonNullable<PdfInput["chart"]>, width: number) {
  const h = 130;
  doc.font("bold").fontSize(10).fillColor(INK).text(`${chart.title} (${chart.unit})`, M, doc.y, { width });
  const top = doc.y + 8;
  const values = chart.points.map((p) => p[1]);
  const lo = Math.min(...values, chart.limit ?? Infinity);
  const hi = Math.max(...values, chart.limit ?? -Infinity);
  const pad = (hi - lo || 1) * 0.12;
  const scale = ticks(lo - pad, hi + pad);
  const min = Math.min(lo - pad, scale[0]), max = Math.max(hi + pad, scale[scale.length - 1]);
  const left = M + 34, w = width - 34;
  const X = (i: number) => left + (i / (chart.points.length - 1)) * w;
  const Y = (v: number) => top + h - ((v - min) / (max - min)) * h;
  doc.font("body").fontSize(7.5);
  for (const v of scale) {
    doc.moveTo(left, Y(v)).lineTo(left + w, Y(v)).lineWidth(0.4).strokeColor(LINE).stroke();
    doc.fillColor(MUTED).text(String(v), M, Y(v) - 5, { width: 28, align: "right", lineBreak: false });
  }
  if (chart.limit !== null) {
    doc.moveTo(left, Y(chart.limit)).lineTo(left + w, Y(chart.limit)).lineWidth(1).dash(5, { space: 3 }).strokeColor(MUTED).stroke().undash();
    if (chart.limitLabel) doc.fillColor(MUTED).text(chart.limitLabel, left + 4, Y(chart.limit) - 12, { lineBreak: false });
  }
  chart.points.forEach(([, v], i) => (i ? doc.lineTo(X(i), Y(v)) : doc.moveTo(X(i), Y(v))));
  doc.lineWidth(1.6).strokeColor(TEAL).lineJoin("round").stroke();
  const marks = [0, Math.floor((chart.points.length - 1) / 2), chart.points.length - 1];
  marks.forEach((i, k) => doc.fillColor(MUTED).text(chart.points[i][0], X(i) - (k === 0 ? 0 : k === 1 ? 30 : 60), top + h + 5, { width: 60, align: (["left", "center", "right"] as const)[k], lineBreak: false }));
  doc.y = top + h + 28;
  doc.x = M;
}
