import { createRequire } from "node:module";
import { existsSync } from "node:fs";
import chromium from "@sparticuz/chromium";
import React from "react";
import puppeteer, { type LaunchOptions } from "puppeteer-core";
import { InvoiceTemplate } from "@/lib/pdf/InvoiceTemplate";
import { OfferingTemplate } from "@/lib/pdf/OfferingTemplate";
import { PromotionalTemplate } from "@/lib/pdf/PromotionalTemplate";
import type { InvoiceData } from "@/lib/pdf/invoice";
import type { OfferingData } from "@/lib/pdf/offering";
import type { PromotionalData } from "@/lib/pdf/promotional";

const require = createRequire(import.meta.url);
const localChromeExecutables = [
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/Applications/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing",
  "/usr/bin/google-chrome-stable",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium-browser",
  "/usr/bin/chromium",
];

function isServerlessRuntime() {
  return Boolean(
    process.env.VERCEL ||
      process.env.AWS_EXECUTION_ENV ||
      process.env.AWS_LAMBDA_FUNCTION_NAME,
  );
}

function localChromeExecutablePath() {
  return localChromeExecutables.find((path) => existsSync(path));
}

async function browserLaunchOptions(): Promise<LaunchOptions> {
  const configuredExecutablePath = process.env.PUPPETEER_EXECUTABLE_PATH?.trim();

  if (configuredExecutablePath) {
    return {
      args: ["--no-sandbox", "--disable-setuid-sandbox", "--disable-dev-shm-usage"],
      executablePath: configuredExecutablePath,
      headless: true,
    };
  }

  if (isServerlessRuntime()) {
    chromium.setGraphicsMode = false;

    return {
      args: puppeteer.defaultArgs({ args: chromium.args, headless: "shell" }),
      executablePath: await chromium.executablePath(),
      headless: "shell",
    };
  }

  const executablePath = localChromeExecutablePath();

  if (!executablePath) {
    throw new Error(
      "Could not find a local Chrome executable for PDF generation. Set PUPPETEER_EXECUTABLE_PATH to a Chrome or Chromium binary.",
    );
  }

  return {
    args: ["--no-sandbox", "--disable-setuid-sandbox", "--disable-dev-shm-usage"],
    executablePath,
    headless: true,
  };
}

async function renderPdfBuffer(element: React.ReactElement): Promise<Buffer> {
  const { renderToStaticMarkup } = require("react-dom/server") as typeof import("react-dom/server");
  const html = `<!doctype html>${renderToStaticMarkup(element)}`;

  const browser = await puppeteer.launch(await browserLaunchOptions());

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

export async function generatePdfBuffer(data: OfferingData): Promise<Buffer> {
  return renderPdfBuffer(React.createElement(OfferingTemplate, { data }));
}

export async function generateInvoicePdfBuffer(data: InvoiceData): Promise<Buffer> {
  return renderPdfBuffer(React.createElement(InvoiceTemplate, { data }));
}

export async function generatePromotionalPdfBuffer(data: PromotionalData): Promise<Buffer> {
  return renderPdfBuffer(React.createElement(PromotionalTemplate, { data }));
}

export type { OfferingData };
