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
      preferCSSPageSize: true,
      printBackground: true,
      margin: {
        top: "0",
        right: "0",
        bottom: "0",
        left: "0",
      },
    });

    return Buffer.from(pdf);
  } finally {
    await browser.close();
  }
}

export type { OfferingData };
