import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // The photos and screens are already sized and compressed. Serving them as they are keeps the first visit fast.
  images: { unoptimized: true },
  // PDFKit reads font data from disk, so it must stay outside the server bundle.
  serverExternalPackages: ["pdfkit"],
  outputFileTracingIncludes: {
    "/api/reports/pdf": ["./assets/fonts/*.ttf", "./node_modules/pdfkit/js/data/**/*"],
  },
  turbopack: {
    root: __dirname,
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
