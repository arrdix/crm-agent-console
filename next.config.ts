import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  outputFileTracingIncludes: {
    "/api/jobs/telegram-replies": ["./node_modules/@sparticuz/chromium/bin/**/*"],
    "/api/offering-pdf": ["./node_modules/@sparticuz/chromium/bin/**/*"],
  },
  serverExternalPackages: ["@sparticuz/chromium", "pdf-parse", "pdfjs-dist"],
};

export default nextConfig;
