import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["@sparticuz/chromium", "pdf-parse", "pdfjs-dist"],
};

export default nextConfig;
