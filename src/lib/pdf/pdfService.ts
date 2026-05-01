import { createRequire } from "node:module";
import React from "react";
import puppeteer from "puppeteer";
import { OfferingTemplate, type OfferingData } from "@/lib/pdf/OfferingTemplate";

const require = createRequire(import.meta.url);

export async function generatePdfBuffer(data: OfferingData): Promise<Buffer> {
  const { renderToStaticMarkup } = require("react-dom/server") as typeof import("react-dom/server");
  const html = `<!doctype html>${renderToStaticMarkup(
    React.createElement(OfferingTemplate, { data }),
  )}`;

  const browser = await puppeteer.launch({
    headless: true,
    args: ["--no-sandbox", "--disable-setuid-sandbox", "--disable-dev-shm-usage"],
  });

  try {
    const page = await browser.newPage();

    await page.setContent(html, {
      waitUntil: "networkidle0",
    });

    const pdf = await page.pdf({
      format: "A4",
      printBackground: true,
      margin: {
        top: "20mm",
        right: "20mm",
        bottom: "20mm",
        left: "20mm",
      },
    });

    return Buffer.from(pdf);
  } finally {
    await browser.close();
  }
}

export type { OfferingData };
