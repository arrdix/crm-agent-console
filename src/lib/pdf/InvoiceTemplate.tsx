/* eslint-disable @next/next/no-head-element, @next/next/no-img-element */

import { readFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import type { InvoiceData } from "@/lib/pdf/invoice";

interface InvoiceTemplateProps {
  data: InvoiceData;
}

function publicAssetUrl(assetPath: string) {
  return pathToFileURL(path.join(process.cwd(), "public", assetPath)).href;
}

function publicAssetDataUri(assetPath: string, mimeType: string) {
  const file = readFileSync(path.join(process.cwd(), "public", assetPath));

  return `data:${mimeType};base64,${file.toString("base64")}`;
}

function formatCurrency(value: number) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value);
}

function formatDisplayDate(value: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

function splitNotes(value: string) {
  return value
    .split(/\r?\n/)
    .map((note) => note.trim())
    .filter(Boolean);
}

function itemSummary(item: InvoiceData["items"][number]) {
  return item.description.trim() || "Rincian tagihan sesuai item.";
}

const ledgerStyles = `
  @font-face {
    font-family: 'InterPdf';
    font-style: normal;
    font-weight: 300 800;
    font-display: swap;
    src: url("${publicAssetUrl("fonts/inter-latin.woff2")}") format("woff2");
  }

  @font-face {
    font-family: 'PlusJakartaPdf';
    font-style: normal;
    font-weight: 400 800;
    font-display: swap;
    src: url("${publicAssetUrl("fonts/plus-jakarta-sans-latin.woff2")}") format("woff2");
  }

  :root {
    --ink: #171717;
    --text: #333333;
    --muted: #6f6f6f;
    --subtle: #9a9a9a;
    --line: #d7d7d7;
    --line-strong: #bdbdbd;
    --paper: #fffefb;
    --panel: #f7f5f1;
    --accent: #505050;
    --accent-soft: #eceaea;
    --success: #2f5f46;
    --font-head: 'PlusJakartaPdf', sans-serif;
    --font-body: 'InterPdf', sans-serif;
  }

  @page {
    size: A4;
    margin: 0;
  }

  * { box-sizing: border-box; }
  html, body { margin: 0; padding: 0; }
  body {
    background: #fff;
    color: var(--text);
    font-family: var(--font-body);
    font-size: 10.5px;
    line-height: 1.45;
    -webkit-font-smoothing: antialiased;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }
  .page {
    width: 210mm;
    min-height: 297mm;
    overflow: hidden;
    background: var(--paper);
    padding: 24px 28px 22px;
  }
  .avoid-break { break-inside: avoid; page-break-inside: avoid; }
  .doc-header {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    gap: 18px;
    align-items: start;
    border-bottom: 1px solid var(--line-strong);
    padding-bottom: 14px;
  }
  .logo-img { height: 42px; width: auto; }
  .header-copy { display: grid; gap: 6px; }
  .eyebrow {
    color: var(--accent);
    font-family: var(--font-head);
    font-size: 9px;
    font-weight: 800;
    letter-spacing: 0.14em;
    text-transform: uppercase;
  }
  h1 {
    margin: 0;
    color: var(--ink);
    font-family: var(--font-head);
    font-size: 30px;
    line-height: 1.08;
    overflow-wrap: anywhere;
  }
  .header-note {
    max-width: 500px;
    color: var(--muted);
    font-size: 10.6px;
    line-height: 1.55;
  }
  .meta-grid {
    display: grid;
    grid-template-columns: auto minmax(132px, auto);
    gap: 3px 10px;
    margin: 0;
    text-align: right;
  }
  .meta-grid dt, .meta-grid dd { margin: 0; }
  .meta-grid dt {
    color: var(--subtle);
    font-size: 8.5px;
    font-weight: 800;
    letter-spacing: 0.08em;
    text-transform: uppercase;
  }
  .meta-grid dd {
    color: var(--ink);
    font-weight: 700;
    overflow-wrap: anywhere;
  }
  .summary-strip {
    display: grid;
    grid-template-columns: minmax(0, 1.2fr) minmax(220px, 0.8fr);
    gap: 0;
    margin-top: 16px;
    border: 1px solid var(--line-strong);
    background: #fff;
  }
  .recipient-panel {
    padding: 15px 16px;
    border-right: 1px solid var(--line);
  }
  .panel-label {
    margin-bottom: 4px;
    color: var(--subtle);
    font-size: 8.8px;
    font-weight: 800;
    letter-spacing: 0.1em;
    text-transform: uppercase;
  }
  .recipient-name {
    color: var(--ink);
    font-family: var(--font-head);
    font-size: 14px;
    font-weight: 800;
    line-height: 1.3;
  }
  .recipient-subcopy {
    margin-top: 3px;
    color: var(--muted);
    font-size: 10.2px;
    line-height: 1.45;
  }
  .total-panel {
    padding: 15px 16px;
    background: var(--panel);
  }
  .total-label {
    color: var(--subtle);
    font-size: 8.8px;
    font-weight: 800;
    letter-spacing: 0.1em;
    text-transform: uppercase;
  }
  .total-value {
    margin-top: 6px;
    color: var(--ink);
    font-family: var(--font-head);
    font-size: 24px;
    font-weight: 800;
    line-height: 1.1;
    overflow-wrap: anywhere;
  }
  .section { margin-top: 18px; }
  .section-head {
    display: flex;
    align-items: center;
    gap: 10px;
    margin-bottom: 8px;
  }
  .section-head::after {
    content: '';
    flex: 1;
    height: 1px;
    background: var(--line);
  }
  .section-title {
    color: var(--accent);
    font-family: var(--font-head);
    font-size: 9px;
    font-weight: 800;
    letter-spacing: 0.12em;
    text-transform: uppercase;
  }
  .summary-copy {
    margin: 12px 0 0;
    color: var(--text);
    font-size: 10.5px;
    line-height: 1.58;
  }
  .invoice-table {
    width: 100%;
    table-layout: fixed;
    border: 1px solid var(--line-strong);
    border-collapse: separate;
    border-spacing: 0;
    background: #fff;
  }
  .invoice-table th {
    border-bottom: 1px solid var(--line-strong);
    background: var(--accent-soft);
    padding: 7px 8px;
    color: var(--ink);
    font-family: var(--font-head);
    font-size: 8.3px;
    font-weight: 800;
    letter-spacing: 0.08em;
    text-align: left;
    text-transform: uppercase;
  }
  .invoice-table td {
    border-bottom: 1px solid var(--line);
    padding: 8px;
    color: var(--text);
    font-size: 9.5px;
    line-height: 1.45;
    vertical-align: top;
    overflow-wrap: anywhere;
    word-break: break-word;
  }
  .invoice-table tbody tr:last-child td { border-bottom: none; }
  .invoice-table th:nth-child(3),
  .invoice-table th:nth-child(4),
  .invoice-table th:nth-child(5),
  .invoice-table td:nth-child(3),
  .invoice-table td:nth-child(4),
  .invoice-table td:nth-child(5) {
    text-align: right;
  }
  .invoice-table th:nth-child(1) { width: 23%; }
  .invoice-table th:nth-child(2) { width: 36%; }
  .invoice-table th:nth-child(3) { width: 12%; }
  .invoice-table th:nth-child(4) { width: 12%; }
  .invoice-table th:nth-child(5) { width: 17%; }
  .item-title {
    color: var(--ink);
    font-weight: 800;
  }
  .item-id {
    margin-top: 2px;
    color: var(--subtle);
    font-size: 8.5px;
  }
  .line-total {
    color: var(--ink);
    font-weight: 800;
  }
  .totals-grid {
    display: grid;
    justify-content: end;
    margin-top: 10px;
  }
  .totals-box {
    min-width: 258px;
    border: 1px solid var(--line-strong);
    background: #fff;
  }
  .totals-row {
    display: flex;
    justify-content: space-between;
    gap: 14px;
    padding: 7px 12px;
    border-bottom: 1px solid var(--line);
    color: var(--text);
    font-size: 10px;
  }
  .totals-row:last-child { border-bottom: none; }
  .totals-row strong {
    color: var(--ink);
    font-weight: 800;
  }
  .totals-final {
    background: var(--panel);
    color: var(--ink);
    font-family: var(--font-head);
    font-size: 13px;
    font-weight: 800;
  }
  .notes-box {
    border: 1px solid var(--line);
    background: rgba(255, 255, 255, 0.74);
    padding: 10px 12px;
  }
  .notes-list {
    display: flex;
    flex-direction: column;
    gap: 4px;
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .notes-list li {
    position: relative;
    padding-left: 11px;
    color: var(--text);
    font-size: 9.5px;
    line-height: 1.48;
    overflow-wrap: anywhere;
  }
  .notes-list li::before {
    content: '';
    position: absolute;
    left: 0;
    top: 6px;
    width: 4px;
    height: 4px;
    background: var(--accent);
  }
  .approval-box {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 192px;
    gap: 18px;
    align-items: end;
    margin-top: 18px;
    border-top: 1px solid var(--line);
    padding-top: 14px;
  }
  .approval-copy {
    color: var(--muted);
    font-size: 9.8px;
    line-height: 1.56;
  }
  .signature-name {
    border-top: 1px solid var(--line-strong);
    margin-top: 34px;
    padding-top: 7px;
    color: var(--ink);
    font-family: var(--font-head);
    font-size: 12px;
    font-weight: 800;
  }
  .signature-label {
    margin-top: 3px;
    color: var(--muted);
    font-size: 9px;
  }
  .doc-footer {
    display: flex;
    justify-content: space-between;
    gap: 16px;
    margin-top: 16px;
    border-top: 1px solid var(--line);
    padding-top: 8px;
    color: var(--subtle);
    font-size: 8.6px;
  }
`;

const studioStyles = `
  @font-face {
    font-family: 'PlusJakartaPdf';
    font-style: normal;
    font-weight: 400 800;
    font-display: swap;
    src: url("${publicAssetUrl("fonts/plus-jakarta-sans-latin.woff2")}") format("woff2");
  }

  @font-face {
    font-family: 'InterPdf';
    font-style: normal;
    font-weight: 300 800;
    font-display: swap;
    src: url("${publicAssetUrl("fonts/inter-latin.woff2")}") format("woff2");
  }

  :root {
    --ink: #191715;
    --text: #403a35;
    --muted: #756b63;
    --subtle: #9a9087;
    --line: #e4d8ce;
    --line-strong: #c7b6a7;
    --paper: #fffaf3;
    --wash: #f4ece3;
    --accent: #8a5738;
    --accent-dark: #4e3325;
    --font-head: 'PlusJakartaPdf', sans-serif;
    --font-body: 'InterPdf', sans-serif;
  }

  @page { size: A4; margin: 0; }
  * { box-sizing: border-box; }
  html, body { margin: 0; padding: 0; }
  body {
    background: #fff;
    color: var(--text);
    font-family: var(--font-body);
    font-size: 11.5px;
    line-height: 1.62;
    -webkit-font-smoothing: antialiased;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }
  .studio-page {
    width: 210mm;
    min-height: 297mm;
    overflow: hidden;
    background: var(--paper);
    padding: 30px 36px 32px;
  }
  .avoid-break { break-inside: avoid; page-break-inside: avoid; }
  .studio-top {
    display: flex;
    justify-content: space-between;
    gap: 24px;
    align-items: flex-start;
  }
  .studio-logo { width: auto; height: 54px; }
  .studio-doc-code {
    color: var(--muted);
    font-family: var(--font-head);
    font-size: 10px;
    font-weight: 800;
    letter-spacing: 0.16em;
    text-align: right;
    text-transform: uppercase;
  }
  .studio-hero {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 218px;
    gap: 30px;
    align-items: end;
    margin-top: 34px;
    border-bottom: 1px solid var(--line-strong);
    padding-bottom: 24px;
  }
  .studio-kicker {
    color: var(--accent);
    font-family: var(--font-head);
    font-size: 9.5px;
    font-weight: 800;
    letter-spacing: 0.18em;
    text-transform: uppercase;
  }
  .studio-title {
    margin: 10px 0 0;
    color: var(--ink);
    font-family: var(--font-head);
    font-size: 39px;
    font-weight: 800;
    letter-spacing: 0;
    line-height: 1.02;
    overflow-wrap: anywhere;
  }
  .studio-intro {
    max-width: 510px;
    margin-top: 14px;
    color: var(--muted);
    font-size: 12px;
    line-height: 1.76;
  }
  .studio-amount-card {
    border-left: 4px solid var(--accent);
    background: #fff;
    padding: 18px 0 18px 20px;
  }
  .studio-amount-label {
    color: var(--subtle);
    font-size: 9px;
    font-weight: 800;
    letter-spacing: 0.12em;
    text-transform: uppercase;
  }
  .studio-amount {
    margin-top: 7px;
    color: var(--accent-dark);
    font-family: var(--font-head);
    font-size: 30px;
    font-weight: 800;
    line-height: 1.05;
    overflow-wrap: anywhere;
  }
  .studio-due {
    margin-top: 8px;
    color: var(--muted);
    font-size: 10.5px;
    line-height: 1.45;
  }
  .studio-parties {
    display: grid;
    grid-template-columns: minmax(0, 1.2fr) minmax(0, 0.8fr);
    gap: 28px;
    margin-top: 22px;
  }
  .studio-party,
  .studio-meta-strip {
    border-top: 1px solid var(--line);
    padding-top: 12px;
  }
  .studio-label {
    color: var(--subtle);
    font-size: 9px;
    font-weight: 800;
    letter-spacing: 0.12em;
    text-transform: uppercase;
  }
  .studio-party-name {
    margin-top: 6px;
    color: var(--ink);
    font-family: var(--font-head);
    font-size: 16px;
    font-weight: 800;
    line-height: 1.25;
  }
  .studio-party-detail {
    margin-top: 4px;
    color: var(--muted);
    font-size: 11px;
    line-height: 1.56;
    overflow-wrap: anywhere;
  }
  .studio-meta-strip {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 14px;
  }
  .studio-meta-value {
    margin-top: 5px;
    color: var(--ink);
    font-family: var(--font-head);
    font-size: 12.5px;
    font-weight: 800;
    line-height: 1.35;
  }
  .studio-section {
    margin-top: 25px;
  }
  .studio-section-title {
    margin-bottom: 12px;
    color: var(--accent-dark);
    font-family: var(--font-head);
    font-size: 10px;
    font-weight: 800;
    letter-spacing: 0.16em;
    text-transform: uppercase;
  }
  .studio-items {
    display: flex;
    flex-direction: column;
    gap: 9px;
  }
  .studio-item {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 46px 88px 96px;
    gap: 14px;
    align-items: start;
    border-top: 1px solid var(--line);
    padding: 12px 0;
  }
  .studio-item:first-child {
    border-top-color: var(--line-strong);
  }
  .studio-item-name {
    color: var(--ink);
    font-family: var(--font-head);
    font-size: 13px;
    font-weight: 800;
    line-height: 1.32;
    overflow-wrap: anywhere;
  }
  .studio-item-description {
    margin-top: 4px;
    color: var(--muted);
    font-size: 10.7px;
    line-height: 1.58;
    overflow-wrap: anywhere;
  }
  .studio-column-label {
    color: var(--subtle);
    font-size: 8px;
    font-weight: 800;
    letter-spacing: 0.1em;
    text-transform: uppercase;
  }
  .studio-column-value {
    margin-top: 4px;
    color: var(--ink);
    font-family: var(--font-head);
    font-size: 11.5px;
    font-weight: 800;
    line-height: 1.35;
    text-align: right;
    overflow-wrap: anywhere;
  }
  .studio-item .studio-column-label,
  .studio-item .studio-column-value {
    text-align: right;
  }
  .studio-bottom {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 270px;
    gap: 28px;
    align-items: start;
    margin-top: 23px;
  }
  .studio-notes {
    border-top: 1px solid var(--line);
    padding-top: 12px;
  }
  .studio-notes ul {
    display: flex;
    flex-direction: column;
    gap: 5px;
    margin: 8px 0 0;
    padding: 0;
    list-style: none;
  }
  .studio-notes li {
    color: var(--text);
    font-size: 10.8px;
    line-height: 1.55;
    overflow-wrap: anywhere;
  }
  .studio-total-stack {
    background: var(--wash);
    padding: 16px 18px;
  }
  .studio-total-row {
    display: flex;
    justify-content: space-between;
    gap: 14px;
    border-bottom: 1px solid rgba(78, 51, 37, 0.14);
    padding: 6px 0;
    color: var(--text);
    font-size: 10.5px;
  }
  .studio-total-row strong {
    color: var(--ink);
    font-weight: 800;
  }
  .studio-total-final {
    border-bottom: none;
    padding-top: 10px;
    color: var(--accent-dark);
    font-family: var(--font-head);
    font-size: 14px;
    font-weight: 800;
  }
  .studio-signoff {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 210px;
    gap: 28px;
    align-items: end;
    margin-top: 24px;
    border-top: 1px solid var(--line-strong);
    padding-top: 17px;
  }
  .studio-signoff-copy {
    color: var(--muted);
    font-size: 10.8px;
    line-height: 1.65;
  }
  .studio-signature-name {
    border-top: 1px solid var(--line-strong);
    padding-top: 8px;
    color: var(--ink);
    font-family: var(--font-head);
    font-size: 13px;
    font-weight: 800;
  }
  .studio-signature-label {
    margin-top: 3px;
    color: var(--muted);
    font-size: 10px;
  }
  .studio-footer {
    display: flex;
    justify-content: space-between;
    gap: 18px;
    margin-top: 22px;
    color: var(--subtle);
    font-size: 9.5px;
  }
`;

const bureauStyles = `
  @font-face {
    font-family: 'PlusJakartaPdf';
    font-style: normal;
    font-weight: 400 800;
    font-display: swap;
    src: url("${publicAssetUrl("fonts/plus-jakarta-sans-latin.woff2")}") format("woff2");
  }

  @font-face {
    font-family: 'InterPdf';
    font-style: normal;
    font-weight: 300 800;
    font-display: swap;
    src: url("${publicAssetUrl("fonts/inter-latin.woff2")}") format("woff2");
  }

  :root {
    --ink: #151819;
    --text: #303637;
    --muted: #667073;
    --subtle: #8b9699;
    --line: #d8dee0;
    --line-strong: #aab5b8;
    --paper: #fbfcfb;
    --sidebar: #243238;
    --sidebar-soft: #314247;
    --panel: #eef3f4;
    --font-head: 'PlusJakartaPdf', sans-serif;
    --font-body: 'InterPdf', sans-serif;
  }

  @page { size: A4; margin: 0; }
  * { box-sizing: border-box; }
  html, body { margin: 0; padding: 0; }
  body {
    background: #fff;
    color: var(--text);
    font-family: var(--font-body);
    font-size: 9.7px;
    line-height: 1.42;
    -webkit-font-smoothing: antialiased;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }
  .bureau-page {
    width: 210mm;
    min-height: 297mm;
    overflow: hidden;
    background: var(--paper);
  }
  .avoid-break { break-inside: avoid; page-break-inside: avoid; }
  .bureau-shell {
    display: grid;
    grid-template-columns: 49mm minmax(0, 1fr);
    min-height: 297mm;
  }
  .bureau-sidebar {
    background: var(--sidebar);
    color: #f5f7f6;
    padding: 22px 18px;
  }
  .bureau-logo {
    width: 112px;
    height: auto;
    filter: brightness(0) invert(1);
  }
  .bureau-side-title {
    margin-top: 30px;
    color: #fff;
    font-family: var(--font-head);
    font-size: 25px;
    font-weight: 800;
    letter-spacing: 0;
    line-height: 1;
    text-transform: uppercase;
    overflow-wrap: anywhere;
  }
  .bureau-side-number {
    margin-top: 8px;
    color: rgba(255, 255, 255, 0.72);
    font-size: 9px;
    font-weight: 800;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    overflow-wrap: anywhere;
  }
  .bureau-side-block {
    margin-top: 20px;
    border-top: 1px solid rgba(255, 255, 255, 0.22);
    padding-top: 12px;
  }
  .bureau-side-label {
    color: rgba(255, 255, 255, 0.58);
    font-size: 8px;
    font-weight: 800;
    letter-spacing: 0.14em;
    text-transform: uppercase;
  }
  .bureau-side-value {
    margin-top: 5px;
    color: #fff;
    font-family: var(--font-head);
    font-size: 12px;
    font-weight: 800;
    line-height: 1.34;
    overflow-wrap: anywhere;
  }
  .bureau-side-amount {
    margin-top: 7px;
    color: #fff;
    font-family: var(--font-head);
    font-size: 21px;
    font-weight: 800;
    line-height: 1.08;
    overflow-wrap: anywhere;
  }
  .bureau-side-note {
    margin-top: 7px;
    color: rgba(255, 255, 255, 0.68);
    font-size: 8.8px;
    line-height: 1.45;
  }
  .bureau-stamp {
    margin-top: 30px;
    border: 1px solid rgba(255, 255, 255, 0.38);
    padding: 10px 9px;
    color: rgba(255, 255, 255, 0.76);
    font-size: 8.4px;
    font-weight: 800;
    letter-spacing: 0.14em;
    line-height: 1.55;
    text-transform: uppercase;
  }
  .bureau-content {
    padding: 23px 25px 22px;
  }
  .bureau-control {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) minmax(0, 1fr);
    border: 1px solid var(--line-strong);
    background: #fff;
  }
  .bureau-control-cell {
    min-height: 54px;
    border-right: 1px solid var(--line);
    padding: 9px 10px;
  }
  .bureau-control-cell:last-child { border-right: none; }
  .bureau-label {
    color: var(--subtle);
    font-size: 7.8px;
    font-weight: 800;
    letter-spacing: 0.12em;
    text-transform: uppercase;
  }
  .bureau-value {
    margin-top: 4px;
    color: var(--ink);
    font-family: var(--font-head);
    font-size: 11px;
    font-weight: 800;
    line-height: 1.35;
    overflow-wrap: anywhere;
  }
  .bureau-title-row {
    display: flex;
    justify-content: space-between;
    gap: 18px;
    align-items: end;
    margin-top: 18px;
    border-bottom: 3px solid var(--ink);
    padding-bottom: 10px;
  }
  .bureau-title {
    margin: 0;
    color: var(--ink);
    font-family: var(--font-head);
    font-size: 24px;
    font-weight: 800;
    line-height: 1.08;
    overflow-wrap: anywhere;
  }
  .bureau-status {
    background: var(--panel);
    padding: 7px 9px;
    color: var(--ink);
    font-size: 8.5px;
    font-weight: 800;
    letter-spacing: 0.1em;
    text-transform: uppercase;
    white-space: nowrap;
  }
  .bureau-bill-box {
    display: grid;
    grid-template-columns: 116px minmax(0, 1fr);
    margin-top: 15px;
    border: 1px solid var(--line-strong);
    background: #fff;
  }
  .bureau-bill-tag {
    background: var(--panel);
    border-right: 1px solid var(--line);
    padding: 11px 10px;
    color: var(--ink);
    font-size: 8px;
    font-weight: 800;
    letter-spacing: 0.13em;
    text-transform: uppercase;
  }
  .bureau-bill-detail {
    padding: 11px 12px;
  }
  .bureau-company {
    color: var(--ink);
    font-family: var(--font-head);
    font-size: 13px;
    font-weight: 800;
    line-height: 1.25;
  }
  .bureau-detail {
    margin-top: 3px;
    color: var(--muted);
    font-size: 9.4px;
    line-height: 1.43;
    overflow-wrap: anywhere;
  }
  .bureau-copy {
    margin: 12px 0 0;
    color: var(--muted);
    font-size: 9.5px;
    line-height: 1.56;
  }
  .bureau-section {
    margin-top: 14px;
  }
  .bureau-section-title {
    margin-bottom: 7px;
    color: var(--ink);
    font-family: var(--font-head);
    font-size: 8.5px;
    font-weight: 800;
    letter-spacing: 0.16em;
    text-transform: uppercase;
  }
  .bureau-table {
    width: 100%;
    table-layout: fixed;
    border: 1px solid var(--line-strong);
    border-collapse: collapse;
    background: #fff;
  }
  .bureau-table th {
    background: var(--sidebar);
    border-right: 1px solid rgba(255, 255, 255, 0.16);
    padding: 7px 7px;
    color: #fff;
    font-family: var(--font-head);
    font-size: 7.5px;
    font-weight: 800;
    letter-spacing: 0.1em;
    text-align: left;
    text-transform: uppercase;
  }
  .bureau-table td {
    border-top: 1px solid var(--line);
    border-right: 1px solid var(--line);
    padding: 7px;
    color: var(--text);
    font-size: 8.8px;
    line-height: 1.38;
    vertical-align: top;
    overflow-wrap: anywhere;
    word-break: break-word;
  }
  .bureau-table th:last-child,
  .bureau-table td:last-child { border-right: none; }
  .bureau-table th:nth-child(3),
  .bureau-table th:nth-child(4),
  .bureau-table th:nth-child(5),
  .bureau-table td:nth-child(3),
  .bureau-table td:nth-child(4),
  .bureau-table td:nth-child(5) { text-align: right; }
  .bureau-table th:nth-child(1) { width: 22%; }
  .bureau-table th:nth-child(2) { width: 38%; }
  .bureau-table th:nth-child(3) { width: 12%; }
  .bureau-table th:nth-child(4) { width: 10%; }
  .bureau-table th:nth-child(5) { width: 18%; }
  .bureau-item-name {
    color: var(--ink);
    font-weight: 800;
  }
  .bureau-item-id {
    margin-top: 2px;
    color: var(--subtle);
    font-size: 7.8px;
  }
  .bureau-line-total {
    color: var(--ink);
    font-weight: 800;
  }
  .bureau-grid-bottom {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 230px;
    gap: 14px;
    align-items: start;
    margin-top: 12px;
  }
  .bureau-note-box {
    border: 1px solid var(--line-strong);
    background: #fff;
    padding: 9px 10px;
  }
  .bureau-note-box ul {
    display: flex;
    flex-direction: column;
    gap: 4px;
    margin: 7px 0 0;
    padding: 0;
    list-style: none;
  }
  .bureau-note-box li {
    color: var(--text);
    font-size: 8.7px;
    line-height: 1.38;
    overflow-wrap: anywhere;
  }
  .bureau-total-box {
    border: 1px solid var(--line-strong);
    background: #fff;
  }
  .bureau-total-row {
    display: flex;
    justify-content: space-between;
    gap: 10px;
    border-bottom: 1px solid var(--line);
    padding: 7px 9px;
    color: var(--text);
    font-size: 9px;
  }
  .bureau-total-row strong {
    color: var(--ink);
    font-weight: 800;
  }
  .bureau-total-final {
    border-bottom: none;
    background: var(--sidebar);
    color: #fff;
    font-family: var(--font-head);
    font-size: 11px;
    font-weight: 800;
  }
  .bureau-approval {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 178px;
    gap: 18px;
    align-items: end;
    margin-top: 15px;
    border-top: 1px solid var(--line-strong);
    padding-top: 12px;
  }
  .bureau-approval-copy {
    color: var(--muted);
    font-size: 8.8px;
    line-height: 1.48;
  }
  .bureau-signature {
    border-top: 1px solid var(--line-strong);
    padding-top: 7px;
  }
  .bureau-signature-name {
    color: var(--ink);
    font-family: var(--font-head);
    font-size: 11px;
    font-weight: 800;
    overflow-wrap: anywhere;
  }
  .bureau-signature-label {
    margin-top: 3px;
    color: var(--muted);
    font-size: 8.4px;
  }
  .bureau-footer {
    display: flex;
    justify-content: space-between;
    gap: 16px;
    margin-top: 13px;
    color: var(--subtle);
    font-size: 7.8px;
  }
`;

function renderLineItems(data: InvoiceData) {
  return data.items.map((item, index) => (
    <tr key={`${item.id}:${index}`}>
      <td>
        <div className="item-title">{item.name}</div>
        <div className="item-id">{item.id}</div>
      </td>
      <td>{itemSummary(item)}</td>
      <td>{formatCurrency(item.unitPrice)}</td>
      <td>{item.quantity}</td>
      <td className="line-total">{formatCurrency(item.quantity * item.unitPrice)}</td>
    </tr>
  ));
}

function LedgerInvoiceTemplate({ data }: InvoiceTemplateProps) {
  const issuedDate = formatDisplayDate(data.meta.date);
  const dueDate = formatDisplayDate(data.meta.dueDate);
  const notes = splitNotes(data.paymentNotes);
  const sellerName = data.seller?.name?.trim() || "Zenith Technology";

  return (
    <html lang="id">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>{`Invoice ${data.meta.invoiceNumber}`}</title>
        <style>{ledgerStyles}</style>
      </head>
      <body>
        <main className="page">
          <header className="doc-header">
            <div className="header-copy">
              <img alt={sellerName} className="logo-img" src={publicAssetDataUri("pdf/zenith-logo.png", "image/png")} />
              <div className="eyebrow">Invoice ledger</div>
              <h1>Invoice {data.meta.invoiceNumber}</h1>
              <div className="header-note">
                Dokumen tagihan untuk {data.billTo.company} disusun dalam format ledger yang rapi agar mudah dipindai
                oleh tim keuangan dan operasional.
              </div>
            </div>
            <dl className="meta-grid">
              <dt>Invoice</dt>
              <dd>{data.meta.invoiceNumber}</dd>
              <dt>Terbit</dt>
              <dd>{issuedDate}</dd>
              <dt>Jatuh tempo</dt>
              <dd>{dueDate}</dd>
            </dl>
          </header>

          <section className="summary-strip avoid-break" aria-label="Ringkasan invoice">
            <div className="recipient-panel">
              <div className="panel-label">Ditagihkan kepada</div>
              <div className="recipient-name">{data.billTo.company}</div>
              <div className="recipient-subcopy">
                {data.billTo.name}
                {data.billTo.address ? ` · ${data.billTo.address}` : ""}
              </div>
              {data.billTo.taxId ? <div className="recipient-subcopy">NPWP / ID Pajak: {data.billTo.taxId}</div> : null}
            </div>
            <div className="total-panel">
              <div className="total-label">Total tagihan</div>
              <div className="total-value">{formatCurrency(data.totalAmount)}</div>
              <div className="recipient-subcopy">Jatuh tempo {dueDate}</div>
            </div>
          </section>

          <p className="summary-copy">
            Invoice ini diterbitkan pada {issuedDate} untuk {data.billTo.name} di {data.billTo.company}. Rincian
            tagihan dan total akhir tercantum di bawah untuk proses verifikasi dan pembayaran.
          </p>

          <section className="section">
            <div className="section-head">
              <div className="section-title">Rincian tagihan</div>
            </div>
            <table className="invoice-table avoid-break">
              <thead>
                <tr>
                  <th>Item</th>
                  <th>Deskripsi</th>
                  <th>Harga satuan</th>
                  <th>Qty</th>
                  <th>Total baris</th>
                </tr>
              </thead>
              <tbody>{renderLineItems(data)}</tbody>
            </table>
            <div className="totals-grid">
              <div className="totals-box">
                <div className="totals-row">
                  <span>Subtotal</span>
                  <strong>{formatCurrency(data.subtotalAmount)}</strong>
                </div>
                {data.taxAmount > 0 ? (
                  <div className="totals-row">
                    <span>{data.taxLabel}</span>
                    <strong>{formatCurrency(data.taxAmount)}</strong>
                  </div>
                ) : null}
                {data.feeAmount > 0 ? (
                  <div className="totals-row">
                    <span>{data.feeLabel}</span>
                    <strong>{formatCurrency(data.feeAmount)}</strong>
                  </div>
                ) : null}
                <div className="totals-row totals-final">
                  <span>Total tagihan</span>
                  <span>{formatCurrency(data.totalAmount)}</span>
                </div>
              </div>
            </div>
          </section>

          <section className="section avoid-break">
            <div className="section-head">
              <div className="section-title">Catatan pembayaran</div>
            </div>
            <div className="notes-box">
              <ul className="notes-list">
                {notes.map((note, index) => (
                  <li key={`${note}:${index}`}>{note}</li>
                ))}
              </ul>
            </div>
          </section>

          <section className="approval-box avoid-break">
            <div className="approval-copy">
              Mohon selesaikan pembayaran sebelum <strong>{dueDate}</strong> agar status invoice tetap sesuai jadwal.
              Bila diperlukan konfirmasi tambahan, silakan merujuk ke nomor invoice di bagian atas dokumen.
            </div>
            <div>
              <div className="signature-name">{data.agentName?.trim() || sellerName}</div>
              <div className="signature-label">Penanggung jawab</div>
            </div>
          </section>

          <footer className="doc-footer">
            <div>
              <strong>{sellerName}</strong> | Invoice {data.meta.invoiceNumber}
            </div>
            <div>Jatuh tempo {dueDate}</div>
          </footer>
        </main>
      </body>
    </html>
  );
}

function StudioInvoiceTemplate({ data }: InvoiceTemplateProps) {
  const issuedDate = formatDisplayDate(data.meta.date);
  const dueDate = formatDisplayDate(data.meta.dueDate);
  const notes = splitNotes(data.paymentNotes);
  const sellerName = data.seller?.name?.trim() || "Zenith Technology";

  return (
    <html lang="id">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>{`Invoice ${data.meta.invoiceNumber}`}</title>
        <style>{studioStyles}</style>
      </head>
      <body>
        <main className="studio-page">
          <header className="studio-top">
            <img alt={sellerName} className="studio-logo" src={publicAssetDataUri("pdf/zenith-logo.png", "image/png")} />
            <div className="studio-doc-code">Invoice / {data.meta.invoiceNumber}</div>
          </header>

          <section className="studio-hero avoid-break" aria-label="Ringkasan invoice">
            <div>
              <div className="studio-kicker">Invoice studio</div>
              <h1 className="studio-title">Invoice untuk {data.billTo.company}</h1>
              <div className="studio-intro">
                Tagihan ini merangkum pekerjaan, biaya, dan jadwal pembayaran dalam format editorial yang tetap mudah
                diverifikasi oleh tim keuangan.
              </div>
            </div>
            <div className="studio-amount-card">
              <div className="studio-amount-label">Total tagihan</div>
              <div className="studio-amount">{formatCurrency(data.totalAmount)}</div>
              <div className="studio-due">Bayar sebelum {dueDate}</div>
            </div>
          </section>

          <section className="studio-parties avoid-break" aria-label="Penerima dan tanggal invoice">
            <div className="studio-party">
              <div className="studio-label">Ditagihkan kepada</div>
              <div className="studio-party-name">{data.billTo.company}</div>
              <div className="studio-party-detail">
                {data.billTo.name}
                {data.billTo.address ? ` · ${data.billTo.address}` : ""}
              </div>
              {data.billTo.email ? <div className="studio-party-detail">{data.billTo.email}</div> : null}
            </div>
            <div className="studio-meta-strip">
              <div>
                <div className="studio-label">Terbit</div>
                <div className="studio-meta-value">{issuedDate}</div>
              </div>
              <div>
                <div className="studio-label">Jatuh tempo</div>
                <div className="studio-meta-value">{dueDate}</div>
              </div>
            </div>
          </section>

          <section className="studio-section">
            <div className="studio-section-title">Item tagihan</div>
            <div className="studio-items">
              {data.items.map((item, index) => (
                <article className="studio-item avoid-break" key={`${item.id}:studio:${index}`}>
                  <div>
                    <div className="studio-item-name">{item.name}</div>
                    <div className="studio-item-description">
                      {itemSummary(item)}
                    </div>
                  </div>
                  <div>
                    <div className="studio-column-label">Qty</div>
                    <div className="studio-column-value">{item.quantity}</div>
                  </div>
                  <div>
                    <div className="studio-column-label">Harga satuan</div>
                    <div className="studio-column-value">{formatCurrency(item.unitPrice)}</div>
                  </div>
                  <div>
                    <div className="studio-column-label">Total baris</div>
                    <div className="studio-column-value">{formatCurrency(item.quantity * item.unitPrice)}</div>
                  </div>
                </article>
              ))}
            </div>
          </section>

          <section className="studio-bottom avoid-break">
            <div className="studio-notes">
              <div className="studio-label">Catatan pembayaran</div>
              <ul>
                {notes.map((note, index) => (
                  <li key={`${note}:studio:${index}`}>{note}</li>
                ))}
              </ul>
            </div>
            <div className="studio-total-stack">
                <div className="studio-total-row">
                  <span>Subtotal</span>
                  <strong>{formatCurrency(data.subtotalAmount)}</strong>
                </div>
                {data.taxAmount > 0 ? (
                  <div className="studio-total-row">
                    <span>{data.taxLabel}</span>
                    <strong>{formatCurrency(data.taxAmount)}</strong>
                  </div>
                ) : null}
                {data.feeAmount > 0 ? (
                  <div className="studio-total-row">
                    <span>{data.feeLabel}</span>
                    <strong>{formatCurrency(data.feeAmount)}</strong>
                  </div>
                ) : null}
                <div className="studio-total-row studio-total-final">
                  <span>Total tagihan</span>
                  <span>{formatCurrency(data.totalAmount)}</span>
                </div>
            </div>
          </section>

          <section className="studio-signoff avoid-break">
            <div className="studio-signoff-copy">
              Silakan lakukan pembayaran sebelum <strong>{dueDate}</strong>. Setelah pembayaran dikonfirmasi, status
              invoice dapat ditutup dan arsip penagihan dapat diperbarui.
            </div>
            <div>
              <div className="studio-signature-name">{data.agentName?.trim() || sellerName}</div>
              <div className="studio-signature-label">Penanggung jawab</div>
            </div>
          </section>

          <footer className="studio-footer">
            <div>
              <strong>{sellerName}</strong> | Invoice {data.meta.invoiceNumber}
            </div>
            <div>Jatuh tempo {dueDate}</div>
          </footer>
        </main>
      </body>
    </html>
  );
}

function BureauInvoiceTemplate({ data }: InvoiceTemplateProps) {
  const issuedDate = formatDisplayDate(data.meta.date);
  const dueDate = formatDisplayDate(data.meta.dueDate);
  const notes = splitNotes(data.paymentNotes);
  const sellerName = data.seller?.name?.trim() || "Zenith Technology";

  return (
    <html lang="id">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>{`Invoice ${data.meta.invoiceNumber}`}</title>
        <style>{bureauStyles}</style>
      </head>
      <body>
        <main className="bureau-page">
          <div className="bureau-shell">
            <aside className="bureau-sidebar">
              <img alt={sellerName} className="bureau-logo" src={publicAssetDataUri("pdf/zenith-logo.png", "image/png")} />
              <div className="bureau-side-title">Invoice</div>
              <div className="bureau-side-number">{data.meta.invoiceNumber}</div>

              <div className="bureau-side-block">
                <div className="bureau-side-label">Total tagihan</div>
                <div className="bureau-side-amount">{formatCurrency(data.totalAmount)}</div>
                <div className="bureau-side-note">Referensi pembayaran menggunakan nomor invoice.</div>
              </div>

              <div className="bureau-side-block">
                <div className="bureau-side-label">Terbit</div>
                <div className="bureau-side-value">{issuedDate}</div>
              </div>

              <div className="bureau-side-block">
                <div className="bureau-side-label">Jatuh tempo</div>
                <div className="bureau-side-value">{dueDate}</div>
              </div>

              <div className="bureau-stamp">Dokumen penagihan resmi</div>
            </aside>

            <div className="bureau-content">
              <section className="bureau-control avoid-break" aria-label="Kontrol invoice">
                <div className="bureau-control-cell">
                  <div className="bureau-label">Nomor invoice</div>
                  <div className="bureau-value">{data.meta.invoiceNumber}</div>
                </div>
                <div className="bureau-control-cell">
                  <div className="bureau-label">Tanggal terbit</div>
                  <div className="bureau-value">{issuedDate}</div>
                </div>
                <div className="bureau-control-cell">
                  <div className="bureau-label">Tanggal jatuh tempo</div>
                  <div className="bureau-value">{dueDate}</div>
                </div>
              </section>

              <header className="bureau-title-row">
                <h1 className="bureau-title">Invoice {data.meta.invoiceNumber}</h1>
                <div className="bureau-status">Menunggu pembayaran</div>
              </header>

              <section className="bureau-bill-box avoid-break" aria-label="Ditagihkan kepada">
                <div className="bureau-bill-tag">Ditagihkan kepada</div>
                <div className="bureau-bill-detail">
                  <div className="bureau-company">{data.billTo.company}</div>
                  <div className="bureau-detail">
                    {data.billTo.name}
                    {data.billTo.address ? ` · ${data.billTo.address}` : ""}
                  </div>
                  {data.billTo.email ? <div className="bureau-detail">{data.billTo.email}</div> : null}
                  {data.billTo.taxId ? <div className="bureau-detail">NPWP / ID Pajak: {data.billTo.taxId}</div> : null}
                </div>
              </section>

              <p className="bureau-copy">
                Invoice ini memuat {data.items.length} item penagihan untuk {data.billTo.company}. Format ini disusun
                agar tim procurement, operasional, dan keuangan dapat melakukan validasi secara cepat.
              </p>

              <section className="bureau-section">
                <div className="bureau-section-title">Rincian tagihan</div>
                <table className="bureau-table avoid-break">
                  <thead>
                    <tr>
                      <th>Item</th>
                      <th>Deskripsi</th>
                      <th>Harga satuan</th>
                      <th>Qty</th>
                      <th>Total baris</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.items.map((item, index) => (
                      <tr key={`${item.id}:bureau:${index}`}>
                        <td>
                          <div className="bureau-item-name">{item.name}</div>
                          <div className="bureau-item-id">{item.id}</div>
                        </td>
                        <td>{itemSummary(item)}</td>
                        <td>{formatCurrency(item.unitPrice)}</td>
                        <td>{item.quantity}</td>
                        <td className="bureau-line-total">{formatCurrency(item.quantity * item.unitPrice)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </section>

              <section className="bureau-grid-bottom avoid-break">
                <div className="bureau-note-box">
                  <div className="bureau-label">Catatan pembayaran</div>
                  <ul>
                    {notes.map((note, index) => (
                      <li key={`${note}:bureau:${index}`}>{note}</li>
                    ))}
                  </ul>
                </div>

                <div className="bureau-total-box">
                  <div className="bureau-total-row">
                    <span>Subtotal</span>
                    <strong>{formatCurrency(data.subtotalAmount)}</strong>
                  </div>
                  {data.taxAmount > 0 ? (
                    <div className="bureau-total-row">
                      <span>{data.taxLabel}</span>
                      <strong>{formatCurrency(data.taxAmount)}</strong>
                    </div>
                  ) : null}
                  {data.feeAmount > 0 ? (
                    <div className="bureau-total-row">
                      <span>{data.feeLabel}</span>
                      <strong>{formatCurrency(data.feeAmount)}</strong>
                    </div>
                  ) : null}
                  <div className="bureau-total-row bureau-total-final">
                    <span>Total tagihan</span>
                    <span>{formatCurrency(data.totalAmount)}</span>
                  </div>
                </div>
              </section>

              <section className="bureau-approval avoid-break">
                <div className="bureau-approval-copy">
                  Mohon selesaikan pembayaran paling lambat <strong>{dueDate}</strong>. Nomor invoice ini dapat
                  digunakan sebagai referensi utama untuk validasi pembayaran.
                </div>
                <div className="bureau-signature">
                  <div className="bureau-signature-name">{data.agentName?.trim() || sellerName}</div>
                  <div className="bureau-signature-label">Penanggung jawab</div>
                </div>
              </section>

              <footer className="bureau-footer">
                <div>
                  <strong>{sellerName}</strong> | Invoice {data.meta.invoiceNumber}
                </div>
                <div>Jatuh tempo {dueDate}</div>
              </footer>
            </div>
          </div>
        </main>
      </body>
    </html>
  );
}

export function InvoiceTemplate({ data }: InvoiceTemplateProps) {
  if (data.templateId === "starter-invoice-studio") {
    return <StudioInvoiceTemplate data={data} />;
  }

  if (data.templateId === "starter-invoice-bureau") {
    return <BureauInvoiceTemplate data={data} />;
  }

  return <LedgerInvoiceTemplate data={data} />;
}
