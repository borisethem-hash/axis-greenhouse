"use client";

export function saveBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

const cell = (v: string | number) => {
  // A leading =, +, - or @ would be executed as a formula by spreadsheet software.
  const s = typeof v === "string" && /^[=+\-@\t]/.test(v) ? `'${v}` : String(v);
  return /[",;\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

export const toCsv = (header: string[], rows: (string | number)[][]) =>
  "\uFEFF" + [header, ...rows].map((r) => r.map(cell).join(",")).join("\r\n");

export function saveCsv(filename: string, header: string[], rows: (string | number)[][]) {
  saveBlob(new Blob([toCsv(header, rows)], { type: "text/csv;charset=utf-8" }), filename);
}
