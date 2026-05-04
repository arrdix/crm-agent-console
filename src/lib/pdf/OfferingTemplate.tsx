/* eslint-disable @next/next/no-head-element, @next/next/no-img-element */

import { readFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import type { OfferingData } from "@/lib/pdf/offering";

interface OfferingTemplateProps {
  data: OfferingData;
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

  return new Intl.DateTimeFormat("en-US", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

function noteItems(data: OfferingData) {
  return data.notes
    .split(/\r?\n/)
    .map((note) => note.trim())
    .filter(Boolean);
}

function itemSummary(item: OfferingData["items"][number]) {
  const parts = [item.description.trim(), ...item.specs.map((spec) => spec.trim())].filter(Boolean);

  return parts.length > 0 ? parts.join(" | ") : "Item komersial sesuai daftar.";
}

const styles = `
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
    --ink: #141414;
    --text: #343434;
    --muted: #6e6e6e;
    --subtle: #969696;
    --line: #d8d8d8;
    --line-strong: #bdbdbd;
    --paper: #fffefb;
    --band: #f3f1ec;
    --accent: #7a4d30;
    --accent-dark: #3e2a1c;
    --accent-soft: #eee4d8;
    --success-soft: #e8efe8;
    --font-head: 'PlusJakartaPdf', sans-serif;
    --font-body: 'InterPdf', sans-serif;
  }

  @page {
    size: A4;
    margin: 0;
  }

  * {
    box-sizing: border-box;
  }

  html,
  body {
    margin: 0;
    padding: 0;
  }

  body {
    background: #ffffff;
    color: var(--text);
    font-family: var(--font-body);
    font-size: 10.8px;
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
    padding: 24px 30px 22px;
  }

  .avoid-break {
    break-inside: avoid;
    page-break-inside: avoid;
  }

  .doc-header {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    gap: 24px;
    align-items: start;
    border-bottom: 1px solid var(--line);
    padding-bottom: 14px;
  }

  .logo-img {
    width: auto;
    height: 44px;
  }

  .meta-grid {
    display: grid;
    grid-template-columns: auto minmax(132px, auto);
    gap: 3px 11px;
    margin: 0;
    color: var(--muted);
    font-size: 9.6px;
    line-height: 1.36;
    text-align: right;
  }

  .meta-grid dt,
  .meta-grid dd {
    margin: 0;
  }

  .meta-grid dt {
    color: var(--subtle);
    font-weight: 800;
    letter-spacing: 0.08em;
    text-transform: uppercase;
  }

  .meta-grid dd {
    color: var(--ink);
    font-weight: 700;
    overflow-wrap: anywhere;
  }

  .title-block {
    padding: 22px 0 15px;
  }

  .eyebrow,
  .small-label,
  .section-title {
    color: var(--accent);
    font-family: var(--font-head);
    font-size: 9.2px;
    font-weight: 800;
    letter-spacing: 0.12em;
    text-transform: uppercase;
  }

  .eyebrow {
    margin-bottom: 7px;
  }

  h1 {
    margin: 0;
    color: var(--ink);
    font-family: var(--font-head);
    font-size: 28px;
    font-weight: 800;
    line-height: 1.08;
    overflow-wrap: anywhere;
  }

  .commercial-strip {
    display: grid;
    grid-template-columns: minmax(0, 1.1fr) minmax(0, 0.9fr);
    border: 1px solid var(--line-strong);
    background: #ffffff;
  }

  .investment-panel {
    padding: 15px 17px;
    background: var(--accent-dark);
    color: #ffffff;
  }

  .investment-panel .small-label {
    color: rgba(255, 255, 255, 0.68);
  }

  .total-amount {
    margin-top: 6px;
    font-family: var(--font-head);
    font-size: 26px;
    font-weight: 800;
    line-height: 1.08;
    overflow-wrap: anywhere;
  }

  .validity-panel {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 13px;
    padding: 15px 17px;
    background: var(--band);
  }

  .value-text {
    margin-top: 5px;
    color: var(--ink);
    font-family: var(--font-head);
    font-size: 13px;
    font-weight: 800;
    line-height: 1.25;
    overflow-wrap: anywhere;
  }

  .summary {
    max-width: 660px;
    margin: 13px 0 0;
    color: var(--text);
    font-size: 11.2px;
    line-height: 1.58;
  }

  .section {
    margin-top: 17px;
  }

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

  .commercials-table {
    width: 100%;
    table-layout: fixed;
    border: 1px solid var(--line-strong);
    border-collapse: separate;
    border-spacing: 0;
    background: #ffffff;
  }

  .commercials-table th {
    border-bottom: 1px solid var(--line-strong);
    background: var(--accent-soft);
    padding: 7px 8px;
    color: var(--accent-dark);
    font-family: var(--font-head);
    font-size: 8.4px;
    font-weight: 800;
    letter-spacing: 0.06em;
    line-height: 1.25;
    text-align: left;
    text-transform: uppercase;
  }

  .commercials-table th:nth-child(1) {
    width: 24%;
  }

  .commercials-table th:nth-child(2) {
    width: 34%;
  }

  .commercials-table th:nth-child(3) {
    width: 16%;
  }

  .commercials-table th:nth-child(4) {
    width: 8%;
  }

  .commercials-table th:nth-child(5) {
    width: 18%;
  }

  .commercials-table th:nth-child(n+3),
  .commercials-table td:nth-child(n+3) {
    text-align: right;
  }

  .commercials-table td {
    border-bottom: 1px solid var(--line);
    padding: 8px;
    color: var(--text);
    font-size: 9.8px;
    line-height: 1.38;
    vertical-align: top;
    overflow-wrap: anywhere;
    word-break: break-word;
  }

  .commercials-table tbody tr:last-child td {
    border-bottom: none;
  }

  .item-title {
    color: var(--ink);
    font-weight: 750;
  }

  .item-id {
    margin-top: 2px;
    color: var(--subtle);
    font-size: 8.8px;
  }

  .line-total {
    color: var(--ink);
    font-weight: 800;
  }

  .terms-box {
    border: 1px solid var(--line);
    background: rgba(255, 255, 255, 0.76);
    padding: 10px 12px;
  }

  .terms-list {
    display: flex;
    flex-direction: column;
    gap: 4px;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .terms-list li {
    position: relative;
    padding-left: 11px;
    color: var(--text);
    font-size: 10px;
    line-height: 1.44;
    overflow-wrap: anywhere;
  }

  .terms-list li::before {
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
    grid-template-columns: minmax(0, 1fr) 210px;
    gap: 22px;
    align-items: end;
    margin-top: 19px;
    border-top: 1px solid var(--line);
    padding-top: 15px;
  }

  .approval-note {
    color: var(--muted);
    font-size: 10.4px;
    line-height: 1.55;
  }

  .signature {
    text-align: left;
  }

  .signature-date {
    margin-bottom: 38px;
    color: var(--muted);
    font-size: 9.8px;
  }

  .signature-name {
    border-top: 1px solid var(--line-strong);
    padding-top: 7px;
    color: var(--ink);
    font-family: var(--font-head);
    font-size: 12.2px;
    font-weight: 800;
    overflow-wrap: anywhere;
  }

  .signature-label {
    margin-top: 3px;
    color: var(--muted);
    font-size: 9.6px;
  }

  .doc-footer {
    display: flex;
    justify-content: space-between;
    gap: 16px;
    margin-top: 17px;
    border-top: 1px solid var(--line);
    padding-top: 8px;
    color: var(--subtle);
    font-size: 8.8px;
    line-height: 1.35;
  }

  .doc-footer strong {
    color: var(--accent-dark);
  }
`;

const consultativeStyles = `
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
    --ink: #171412;
    --text: #39322d;
    --muted: #746a61;
    --subtle: #968a7e;
    --line: #ded5ca;
    --line-strong: #c9b9a9;
    --paper: #fffdf9;
    --band: #f5eee5;
    --accent: #8f5f3e;
    --accent-dark: #5f3825;
    --accent-soft: #efe0d2;
    --white: #ffffff;
    --font-head: 'PlusJakartaPdf', sans-serif;
    --font-body: 'InterPdf', sans-serif;
  }

  @page {
    size: A4;
    margin: 0;
  }

  * {
    box-sizing: border-box;
  }

  html,
  body {
    margin: 0;
    padding: 0;
  }

  body {
    background: var(--white);
    color: var(--text);
    font-family: var(--font-body);
    font-size: 13px;
    line-height: 1.65;
    -webkit-font-smoothing: antialiased;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }

  .page {
    width: 210mm;
    min-height: 297mm;
    overflow: hidden;
    background: var(--paper);
    padding: 30px 36px 34px;
  }

  .avoid-break {
    break-inside: avoid;
    page-break-inside: avoid;
  }

  .doc-header {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    gap: 24px;
    align-items: start;
    border-bottom: 1px solid var(--line);
    padding-bottom: 18px;
  }

  .logo-img {
    width: auto;
    height: 58px;
  }

  .meta-grid {
    display: grid;
    grid-template-columns: auto minmax(126px, auto);
    gap: 4px 12px;
    margin: 0;
    color: var(--muted);
    font-size: 11.5px;
    line-height: 1.45;
    text-align: right;
  }

  .meta-grid dt,
  .meta-grid dd {
    margin: 0;
  }

  .meta-grid dt {
    color: var(--subtle);
    text-transform: uppercase;
    letter-spacing: 0.08em;
  }

  .meta-grid dd {
    color: var(--ink);
    font-weight: 650;
  }

  .title-block {
    max-width: 620px;
    padding: 32px 0 20px;
  }

  .eyebrow {
    margin-bottom: 10px;
    color: var(--accent);
    font-family: var(--font-head);
    font-size: 11px;
    font-weight: 800;
    letter-spacing: 0.14em;
    text-transform: uppercase;
  }

  h1 {
    margin: 0;
    color: var(--ink);
    font-family: var(--font-head);
    font-size: 34px;
    font-weight: 800;
    line-height: 1.12;
    overflow-wrap: anywhere;
  }

  .recipient-block {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 14px;
    border-top: 1px solid var(--line);
    border-bottom: 1px solid var(--line);
    padding: 14px 0;
  }

  .small-label {
    margin-bottom: 4px;
    color: var(--subtle);
    font-size: 10px;
    font-weight: 750;
    letter-spacing: 0.12em;
    text-transform: uppercase;
  }

  .recipient-value {
    color: var(--ink);
    font-family: var(--font-head);
    font-size: 14px;
    font-weight: 750;
    line-height: 1.35;
    overflow-wrap: anywhere;
  }

  .intro {
    max-width: 650px;
    padding: 23px 0 8px;
    color: var(--text);
    font-size: 13.8px;
    line-height: 1.86;
  }

  .intro p {
    margin: 0;
  }

  .intro p + p {
    margin-top: 10px;
  }

  .section {
    margin-top: 22px;
  }

  .section-head {
    display: flex;
    align-items: center;
    gap: 10px;
    margin-bottom: 12px;
  }

  .section-head h2 {
    margin: 0;
    color: var(--accent-dark);
    font-family: var(--font-head);
    font-size: 12px;
    font-weight: 800;
    letter-spacing: 0.1em;
    text-transform: uppercase;
    white-space: nowrap;
  }

  .section-head::after {
    content: '';
    flex: 1;
    height: 1px;
    background: var(--line);
  }

  .recommendation {
    border-left: 3px solid var(--accent);
    background: var(--band);
    padding: 14px 18px;
  }

  .recommendation-title {
    margin-bottom: 5px;
    color: var(--ink);
    font-family: var(--font-head);
    font-size: 15px;
    font-weight: 800;
  }

  .recommendation p {
    margin: 0;
    color: var(--text);
    font-size: 13px;
    line-height: 1.75;
  }

  .product-list {
    display: flex;
    flex-direction: column;
    gap: 10px;
  }

  .product-card {
    border: 1px solid var(--line);
    background: rgba(255, 255, 255, 0.62);
    padding: 13px 15px;
  }

  .product-top {
    display: flex;
    justify-content: space-between;
    gap: 16px;
    align-items: flex-start;
  }

  .product-name {
    color: var(--ink);
    font-family: var(--font-head);
    font-size: 13.5px;
    font-weight: 800;
    line-height: 1.35;
    overflow-wrap: anywhere;
  }

  .product-subtitle {
    margin-top: 3px;
    color: var(--muted);
    font-size: 11.5px;
    overflow-wrap: anywhere;
  }

  .product-price {
    flex: 0 0 auto;
    color: var(--accent-dark);
    font-family: var(--font-head);
    font-size: 13.5px;
    font-weight: 800;
    text-align: right;
    white-space: nowrap;
  }

  .product-body {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    gap: 14px;
    margin-top: 11px;
    border-top: 1px solid var(--line);
    padding-top: 10px;
  }

  .product-detail:only-child {
    grid-column: 1 / -1;
  }

  .detail-label {
    margin-bottom: 4px;
    color: var(--subtle);
    font-size: 10px;
    font-weight: 750;
    letter-spacing: 0.1em;
    text-transform: uppercase;
  }

  .detail-text {
    color: var(--text);
    font-size: 12px;
    line-height: 1.65;
    overflow-wrap: anywhere;
  }

  .spec-list,
  .notes-list {
    display: flex;
    flex-direction: column;
    gap: 5px;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .spec-list li,
  .notes-list li {
    display: flex;
    gap: 7px;
    color: var(--text);
    font-size: 12px;
    line-height: 1.55;
    overflow-wrap: anywhere;
  }

  .spec-list li::before,
  .notes-list li::before {
    content: '';
    flex: 0 0 auto;
    width: 4px;
    height: 4px;
    margin-top: 7px;
    border-radius: 999px;
    background: var(--accent);
  }

  .package-table {
    width: 100%;
    table-layout: fixed;
    overflow: hidden;
    border: 1px solid var(--line-strong);
    border-collapse: separate;
    border-spacing: 0;
    background: var(--white);
  }

  .package-table th {
    border-bottom: 1px solid var(--line-strong);
    background: var(--accent-soft);
    padding: 9px 10px;
    color: var(--accent-dark);
    font-family: var(--font-head);
    font-size: 10px;
    font-weight: 800;
    letter-spacing: 0.08em;
    text-align: left;
    text-transform: uppercase;
  }

  .package-table th:nth-child(1) {
    width: 43%;
  }

  .package-table th:nth-child(2) {
    width: 22%;
  }

  .package-table th:nth-child(3) {
    width: 11%;
  }

  .package-table th:nth-child(4) {
    width: 24%;
  }

  .package-table th:not(:first-child),
  .package-table td:not(:first-child) {
    text-align: right;
  }

  .package-table td {
    border-bottom: 1px solid var(--line);
    padding: 10px;
    color: var(--text);
    font-size: 12.2px;
    line-height: 1.45;
    vertical-align: top;
    overflow-wrap: anywhere;
  }

  .package-table tbody tr:last-child td {
    border-bottom: none;
  }

  .package-table tfoot td {
    border-top: 2px solid var(--accent);
    background: #fbf5ef;
    padding: 12px 10px;
  }

  .package-table tfoot td:first-child {
    color: var(--ink);
    font-family: var(--font-head);
    font-size: 12px;
    font-weight: 850;
    letter-spacing: 0.06em;
    text-transform: uppercase;
  }

  .package-table tfoot td:last-child {
    color: var(--accent-dark);
    font-family: var(--font-head);
    font-size: 16px;
    font-weight: 850;
    white-space: nowrap;
  }

  .item-title {
    color: var(--ink);
    font-weight: 750;
    overflow-wrap: anywhere;
  }

  .item-id {
    margin-top: 2px;
    color: var(--subtle);
    font-size: 10.8px;
    overflow-wrap: anywhere;
  }

  .notes-list {
    border: 1px solid var(--line);
    background: rgba(255, 255, 255, 0.62);
    padding: 12px 14px;
  }

  .approval-box {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    gap: 22px;
    align-items: end;
    margin-top: 24px;
    border-top: 1px solid var(--line);
    padding-top: 18px;
  }

  .approval-copy {
    color: var(--text);
    font-size: 12.7px;
    line-height: 1.78;
  }

  .approval-copy p {
    margin: 0;
  }

  .approval-copy p + p {
    margin-top: 8px;
  }

  .signature {
    min-width: 190px;
    text-align: left;
  }

  .signature-date {
    margin-bottom: 42px;
    color: var(--muted);
    font-size: 11.5px;
  }

  .signature-name {
    border-top: 1px solid var(--line-strong);
    padding-top: 7px;
    color: var(--ink);
    font-family: var(--font-head);
    font-size: 13.5px;
    font-weight: 800;
  }

  .signature-label {
    margin-top: 3px;
    color: var(--muted);
    font-size: 11px;
  }

  .doc-footer {
    display: flex;
    justify-content: space-between;
    gap: 18px;
    margin-top: 26px;
    border-top: 1px solid var(--line);
    padding-top: 10px;
    color: var(--subtle);
    font-size: 10.5px;
    line-height: 1.45;
  }

  .doc-footer strong {
    color: var(--accent-dark);
  }
`;

const implementationStyles = `
  ${styles}

  .implementation-intro {
    max-width: 690px;
    margin: 0;
    color: var(--text);
    font-size: 11.6px;
    line-height: 1.62;
  }

  .delivery-list {
    display: flex;
    flex-direction: column;
    gap: 7px;
  }

  .delivery-row {
    display: grid;
    grid-template-columns: 132px minmax(0, 1fr);
    gap: 12px;
    border: 1px solid var(--line);
    background: rgba(255, 255, 255, 0.72);
    padding: 9px 11px;
    break-inside: avoid;
    page-break-inside: avoid;
  }

  .delivery-phase {
    color: var(--ink);
    font-family: var(--font-head);
    font-size: 11px;
    font-weight: 800;
    line-height: 1.35;
  }

  .delivery-detail {
    color: var(--text);
    font-size: 10.4px;
    line-height: 1.48;
    overflow-wrap: anywhere;
  }

  .delivery-source {
    margin-top: 3px;
    color: var(--muted);
    font-size: 9.4px;
    line-height: 1.42;
    overflow-wrap: anywhere;
  }

  .implementation-table tfoot td {
    border-top: 2px solid var(--accent);
    border-bottom: none;
    background: var(--band);
    padding: 10px 8px;
  }

  .implementation-table tfoot td:first-child {
    color: var(--ink);
    font-family: var(--font-head);
    font-size: 10px;
    font-weight: 850;
    letter-spacing: 0.06em;
    text-transform: uppercase;
  }

  .implementation-table tfoot td:last-child {
    color: var(--accent-dark);
    font-family: var(--font-head);
    font-size: 14px;
    font-weight: 850;
  }

  .validity-note {
    margin-bottom: 7px;
    border: 1px solid var(--line-strong);
    background: var(--success-soft);
    padding: 9px 11px;
    color: var(--ink);
    font-size: 10.6px;
    font-weight: 700;
    line-height: 1.45;
    overflow-wrap: anywhere;
  }
`;

function ExecutiveOfferingTemplate({ data }: OfferingTemplateProps) {
  const issuedDate = formatDisplayDate(data.meta.date);
  const validUntilDate = formatDisplayDate(data.meta.validUntil);
  const notes = noteItems(data);
  const companyName = data.customer.company || data.customer.name;
  const preparerName = data.agentName?.trim() || "Zenith Technology";
  const itemCount = data.items.length;
  const itemLabel = itemCount === 1 ? "item" : "item";
  const terms = [
    `Penawaran ini berlaku sampai ${validUntilDate}.`,
    ...notes,
  ];

  return (
    <html lang="id">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>{`Penawaran komersial ${companyName}`}</title>
        <style>{styles}</style>
      </head>
      <body>
        <main className="page">
          <header className="doc-header">
            <img
              alt="Zenith Technology"
              className="logo-img"
              src={publicAssetDataUri("pdf/zenith-logo.png", "image/png")}
            />
            <dl className="meta-grid">
              <dt>ID Penawaran</dt>
              <dd>{data.meta.offerId}</dd>
              <dt>Terbit</dt>
              <dd>{issuedDate}</dd>
              <dt>Berlaku sampai</dt>
              <dd>{validUntilDate}</dd>
            </dl>
          </header>

          <section className="title-block">
            <div className="eyebrow">Penawaran komersial eksekutif</div>
            <h1>Penawaran komersial {companyName}</h1>
          </section>

          <section className="commercial-strip avoid-break" aria-label="Ringkasan komersial">
            <div className="investment-panel">
              <div className="small-label">Total investasi</div>
              <div className="total-amount">{formatCurrency(data.totalAmount)}</div>
            </div>
            <div className="validity-panel">
              <div>
                <div className="small-label">Disiapkan untuk</div>
                <div className="value-text">{data.customer.name}</div>
              </div>
              <div>
                <div className="small-label">Masa berlaku</div>
                <div className="value-text">{validUntilDate}</div>
              </div>
            </div>
          </section>

          <p className="summary">
            Penawaran komersial ini disiapkan untuk {data.customer.name} di {companyName}. Dokumen ini mencakup{" "}
            {itemCount} {itemLabel} dengan total investasi {formatCurrency(data.totalAmount)} dan tetap berlaku sampai{" "}
            {validUntilDate}.
          </p>

          <section className="section">
            <div className="section-head">
              <div className="section-title">Komersial</div>
            </div>
            <table className="commercials-table avoid-break">
              <thead>
                <tr>
                  <th>Item</th>
                  <th>Ringkasan deskripsi / spesifikasi</th>
                  <th>Harga satuan</th>
                  <th>Jml</th>
                  <th>Total baris</th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((item, index) => (
                  <tr key={`${item.id}:row:${index}`}>
                    <td>
                      <div className="item-title">{item.name}</div>
                      <div className="item-id">{item.id}</div>
                    </td>
                    <td>{itemSummary(item)}</td>
                    <td>{formatCurrency(item.unitPrice)}</td>
                    <td>{item.quantity}</td>
                    <td className="line-total">{formatCurrency(item.quantity * item.unitPrice)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          <section className="section avoid-break">
            <div className="section-head">
              <div className="section-title">Syarat utama</div>
            </div>
            <div className="terms-box">
              <ul className="terms-list">
                {terms.map((term, index) => (
                  <li key={`term:${index}`}>{term}</li>
                ))}
              </ul>
            </div>
          </section>

          <section className="approval-box avoid-break">
            <div className="approval-note">
              Persetujuan dapat dikonfirmasi dengan merujuk ke ID penawaran {data.meta.offerId}. Penerimaan komersial
              mengikuti tanggal berlaku dan syarat utama di atas.
            </div>
            <div className="signature">
              <div className="signature-date">Terbit {issuedDate}</div>
              <div className="signature-name">{preparerName}</div>
              <div className="signature-label">Disiapkan untuk persetujuan</div>
            </div>
          </section>

          <footer className="doc-footer">
            <div>
              <strong>{preparerName}</strong> | Penawaran {data.meta.offerId}
            </div>
            <div>Berlaku sampai {validUntilDate}</div>
          </footer>
        </main>
      </body>
    </html>
  );
}

function ConsultativeOfferingTemplate({ data }: OfferingTemplateProps) {
  const issuedDate = formatDisplayDate(data.meta.date);
  const validUntilDate = formatDisplayDate(data.meta.validUntil);
  const notes = noteItems(data);
  const itemsWithDetails = data.items.filter((item) => item.description || item.specs.length > 0);
  const companyName = data.customer.company || data.customer.name;
  const preparerName = data.agentName?.trim() || "Zenith Technology";

  return (
    <html lang="id">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>{`Proposal untuk ${companyName}`}</title>
        <style>{consultativeStyles}</style>
      </head>
      <body>
        <main className="page">
          <header className="doc-header">
            <img
              alt="Zenith Technology"
              className="logo-img"
              src={publicAssetDataUri("pdf/zenith-logo.png", "image/png")}
            />
            <dl className="meta-grid">
              <dt>ID Penawaran</dt>
              <dd>{data.meta.offerId}</dd>
              <dt>Terbit</dt>
              <dd>{issuedDate}</dd>
              <dt>Berlaku sampai</dt>
              <dd>{validUntilDate}</dd>
            </dl>
          </header>

          <section className="title-block">
            <div className="eyebrow">Proposal konsultatif</div>
            <h1>Proposal untuk {companyName}</h1>
          </section>

          <section className="recipient-block avoid-break" aria-label="Penerima">
            <div>
              <div className="small-label">Disiapkan untuk</div>
              <div className="recipient-value">{data.customer.name}</div>
            </div>
            <div>
              <div className="small-label">Perusahaan</div>
              <div className="recipient-value">{companyName}</div>
            </div>
          </section>

          <section className="intro">
            <p>
              Halo {data.customer.name}, terima kasih atas kesempatan untuk menyiapkan rekomendasi ini untuk
              {companyName}. Berdasarkan percakapan saat ini, prioritasnya adalah memilih paket yang jelas dan dapat
              disetujui tanpa menambah kerumitan yang tidak perlu.
            </p>
            <p>
              Proposal di bawah ini disusun dengan fokus pada kecocokan terlebih dahulu, lalu cakupan dan investasi,
              sehingga tim Anda dapat meninjau rekomendasi ini dan melanjutkan dengan percaya diri.
            </p>
          </section>

          <section className="section avoid-break">
            <div className="section-head">
              <h2>Rekomendasi</h2>
            </div>
            <div className="recommendation">
              <div className="recommendation-title">Paket yang direkomendasikan untuk {companyName}</div>
              <p>
                Kami merekomendasikan untuk memulai dengan paket di bawah ini karena membuat cakupan komersial tetap
                spesifik, memudahkan item yang termasuk untuk disetujui, dan masih memberi ruang untuk berkembang
                setelah fase pertama berjalan baik.
              </p>
            </div>
          </section>

          {itemsWithDetails.length > 0 ? (
            <section className="section">
              <div className="section-head">
                <h2>Kecocokan paket</h2>
              </div>
              <div className="product-list">
                {itemsWithDetails.map((item, index) => (
                  <article className="product-card avoid-break" key={`${item.id}:${index}`}>
                    <div className="product-top">
                      <div>
                        <div className="product-name">{item.name}</div>
                        <div className="product-subtitle">
                          {item.quantity} x {item.id}
                        </div>
                      </div>
                      <div className="product-price">{formatCurrency(item.quantity * item.unitPrice)}</div>
                    </div>
                    <div className="product-body">
                      {item.description ? (
                        <div className="product-detail">
                          <div className="detail-label">Mengapa cocok</div>
                          <div className="detail-text">{item.description}</div>
                        </div>
                      ) : null}
                      {item.specs.length > 0 ? (
                        <div className="product-detail">
                          <div className="detail-label">Detail yang termasuk</div>
                          <ul className="spec-list">
                            {item.specs.map((spec, specIndex) => (
                              <li key={`${item.id}:spec:${specIndex}`}>{spec}</li>
                            ))}
                          </ul>
                        </div>
                      ) : null}
                    </div>
                  </article>
                ))}
              </div>
            </section>
          ) : null}

          <section className="section">
            <div className="section-head">
              <h2>Paket yang direkomendasikan</h2>
            </div>
            <table className="package-table avoid-break">
              <thead>
                <tr>
                  <th>Item</th>
                  <th>Harga satuan</th>
                  <th>Jml</th>
                  <th>Total baris</th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((item, index) => (
                  <tr key={`${item.id}:row:${index}`}>
                    <td>
                      <div className="item-title">{item.name}</div>
                      <div className="item-id">{item.id}</div>
                    </td>
                    <td>{formatCurrency(item.unitPrice)}</td>
                    <td>{item.quantity}</td>
                    <td>
                      <strong>{formatCurrency(item.quantity * item.unitPrice)}</strong>
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <td colSpan={3}>Total investasi</td>
                  <td>{formatCurrency(data.totalAmount)}</td>
                </tr>
              </tfoot>
            </table>
          </section>

          {notes.length > 0 ? (
            <section className="section avoid-break">
              <div className="section-head">
                <h2>Catatan</h2>
              </div>
              <ul className="notes-list">
                {notes.map((note, index) => (
                  <li key={`note:${index}`}>{note}</li>
                ))}
              </ul>
            </section>
          ) : null}

          <section className="approval-box avoid-break">
            <div className="approval-copy">
              <p>
                Proposal ini berlaku sampai <strong>{validUntilDate}</strong>. Jika paket ini sudah sesuai,
                persetujuan dapat dikonfirmasi melalui balasan dan kami akan menyiapkan langkah berikutnya.
              </p>
              <p>
                Terima kasih telah mempertimbangkan rekomendasi ini. Kami siap membantu {companyName} melangkah maju
                dengan cakupan yang fokus dan praktis.
              </p>
            </div>
            <div className="signature">
              <div className="signature-date">Terbit {issuedDate}</div>
              <div className="signature-name">{preparerName}</div>
              <div className="signature-label">Disiapkan untuk persetujuan</div>
            </div>
          </section>

          <footer className="doc-footer">
            <div>
              <strong>{preparerName}</strong> | Proposal {data.meta.offerId}
            </div>
            <div>Berlaku sampai {validUntilDate}</div>
          </footer>
        </main>
      </body>
    </html>
  );
}

function ImplementationOfferingTemplate({ data }: OfferingTemplateProps) {
  const issuedDate = formatDisplayDate(data.meta.date);
  const validUntilDate = formatDisplayDate(data.meta.validUntil);
  const notes = noteItems(data);
  const companyName = data.customer.company || data.customer.name;
  const preparerName = data.agentName?.trim() || "Zenith Technology";
  const itemCount = data.items.length;
  const itemLabel = itemCount === 1 ? "hasil kerja" : "hasil kerja";
  const itemNames = data.items.map((item) => item.name).join(", ");
  const sourceSummary = data.items.map((item) => `${item.name}: ${itemSummary(item)}`).join(" | ");
  const deliveryRows = [
    {
      phase: "Rapat awal",
      detail: `Konfirmasi cakupan implementasi untuk ${companyName} dan samakan urutan pelaksanaan berdasarkan ${itemNames}.`,
      source: data.items.map((item) => item.name).join(" | "),
    },
    {
      phase: "Konfigurasi",
      detail: `Konfigurasikan ${itemLabel} yang dipilih dan siapkan alur kerja yang terdokumentasi untuk penggunaan operasional.`,
      source: sourceSummary,
    },
    {
      phase: "Persiapan mulai operasional",
      detail: `Validasi hasil kerja, catatan serah terima, dan titik penerimaan untuk ${companyName}.`,
      source: data.items.map((item) => `${item.quantity} x ${item.name}`).join(" | "),
    },
  ];

  return (
    <html lang="id">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>{`Penawaran implementasi untuk ${data.customer.name}`}</title>
        <style>{implementationStyles}</style>
      </head>
      <body>
        <main className="page">
          <header className="doc-header">
            <img
              alt="Zenith Technology"
              className="logo-img"
              src={publicAssetDataUri("pdf/zenith-logo.png", "image/png")}
            />
            <dl className="meta-grid">
              <dt>ID Penawaran</dt>
              <dd>{data.meta.offerId}</dd>
              <dt>Terbit</dt>
              <dd>{issuedDate}</dd>
              <dt>Berlaku sampai</dt>
              <dd>{validUntilDate}</dd>
            </dl>
          </header>

          <section className="title-block">
            <div className="eyebrow">Paket implementasi</div>
            <h1>Penawaran implementasi untuk {data.customer.name}</h1>
          </section>

          <p className="implementation-intro">
            Penawaran implementasi ini disiapkan untuk {companyName}. Dokumen ini menyusun {itemCount} {itemLabel} yang
            tercakup ke dalam rencana pelaksanaan dengan total investasi {formatCurrency(data.totalAmount)}, sehingga
            cakupan komersial dan ekspektasi serah terima dapat ditinjau bersama.
          </p>

          <section className="section">
            <div className="section-head">
              <div className="section-title">Ringkasan pelaksanaan</div>
            </div>
            <div className="delivery-list">
              {deliveryRows.map((row) => (
                <article className="delivery-row" key={row.phase}>
                  <div className="delivery-phase">{row.phase}</div>
                  <div>
                    <div className="delivery-detail">{row.detail}</div>
                    <div className="delivery-source">{row.source}</div>
                  </div>
                </article>
              ))}
            </div>
          </section>

          <section className="section">
            <div className="section-head">
              <div className="section-title">Hasil kerja</div>
            </div>
            <table className="commercials-table implementation-table avoid-break">
              <thead>
                <tr>
                  <th>Item</th>
                  <th>Ringkasan deskripsi / spesifikasi</th>
                  <th>Harga satuan</th>
                  <th>Jml</th>
                  <th>Total baris</th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((item, index) => (
                  <tr key={`${item.id}:implementation:${index}`}>
                    <td>
                      <div className="item-title">{item.name}</div>
                      <div className="item-id">{item.id}</div>
                    </td>
                    <td>{itemSummary(item)}</td>
                    <td>{formatCurrency(item.unitPrice)}</td>
                    <td>{item.quantity}</td>
                    <td className="line-total">{formatCurrency(item.quantity * item.unitPrice)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <td colSpan={4}>Total investasi</td>
                  <td>{formatCurrency(data.totalAmount)}</td>
                </tr>
              </tfoot>
            </table>
          </section>

          <section className="section avoid-break">
            <div className="section-head">
              <div className="section-title">Catatan dan masa berlaku</div>
            </div>
            <div className="validity-note">Penawaran implementasi ini berlaku sampai {validUntilDate}.</div>
            {notes.length > 0 ? (
              <div className="terms-box">
                <ul className="terms-list">
                  {notes.map((note, index) => (
                    <li key={`implementation-note:${index}`}>{note}</li>
                  ))}
                </ul>
              </div>
            ) : null}
          </section>

          <section className="approval-box avoid-break">
            <div className="approval-note">
              Persetujuan dapat dikonfirmasi dengan merujuk ke ID penawaran {data.meta.offerId}. Rencana pelaksanaan di
              atas menggunakan hasil kerja yang tercantum sebagai sumber cakupan implementasi.
            </div>
            <div className="signature">
              <div className="signature-date">Terbit {issuedDate}</div>
              <div className="signature-name">{preparerName}</div>
              <div className="signature-label">Penanggung jawab implementasi</div>
            </div>
          </section>

          <footer className="doc-footer">
            <div>
              <strong>{preparerName}</strong> | Penawaran implementasi {data.meta.offerId}
            </div>
            <div>Berlaku sampai {validUntilDate}</div>
          </footer>
        </main>
      </body>
    </html>
  );
}

export function OfferingTemplate({ data }: OfferingTemplateProps) {
  if (data.templateId === "starter-offer-consultative") {
    return <ConsultativeOfferingTemplate data={data} />;
  }

  if (data.templateId === "starter-offer-implementation") {
    return <ImplementationOfferingTemplate data={data} />;
  }

  return <ExecutiveOfferingTemplate data={data} />;
}
