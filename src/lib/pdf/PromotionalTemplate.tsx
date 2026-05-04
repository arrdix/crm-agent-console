/* eslint-disable @next/next/no-head-element, @next/next/no-img-element */

import { readFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import type { PromotionalData } from "@/lib/pdf/promotional";

interface PromotionalTemplateProps {
  data: PromotionalData;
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

function noteItems(data: PromotionalData) {
  return data.notes
    .split(/\r?\n/)
    .map((note) => note.trim())
    .filter(Boolean);
}

function itemSummary(item: PromotionalData["items"][number]) {
  const parts = [item.description.trim(), ...item.specs.map((spec) => spec.trim())].filter(Boolean);

  return parts.length > 0 ? parts.join(" | ") : "Detail promosi sesuai paket.";
}

function lineItemsTable(data: PromotionalData, className = "items-table") {
  return (
    <table className={`${className} avoid-break`}>
      <thead>
        <tr>
          <th>Paket</th>
          <th>Ringkasan</th>
          <th>Harga satuan</th>
          <th>Jml</th>
          <th>Total</th>
        </tr>
      </thead>
      <tbody>
        {data.items.map((item, index) => (
          <tr key={`${item.id}:promo:${index}`}>
            <td>
              <div className="item-name">{item.name}</div>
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
          <td colSpan={4}>Total paket promosi</td>
          <td>{formatCurrency(data.totalAmount)}</td>
        </tr>
      </tfoot>
    </table>
  );
}

const baseStyles = `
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

  @page { size: A4; margin: 0; }
  * { box-sizing: border-box; }
  html, body { margin: 0; padding: 0; }
  body {
    background: #ffffff;
    color: var(--text);
    font-family: 'InterPdf', sans-serif;
    font-size: 10.6px;
    line-height: 1.5;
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
  .avoid-break { break-inside: avoid; page-break-inside: avoid; }
  .doc-header {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    gap: 20px;
    align-items: start;
  }
  .logo-img { width: auto; height: 42px; }
  .meta-grid {
    display: grid;
    grid-template-columns: auto minmax(128px, auto);
    gap: 3px 10px;
    margin: 0;
    text-align: right;
  }
  .meta-grid dt,
  .meta-grid dd { margin: 0; }
  .meta-grid dt {
    color: var(--subtle);
    font-size: 8.6px;
    font-weight: 800;
    letter-spacing: 0.1em;
    text-transform: uppercase;
  }
  .meta-grid dd {
    color: var(--ink);
    font-weight: 750;
    overflow-wrap: anywhere;
  }
  h1 {
    margin: 0;
    color: var(--ink);
    font-family: 'PlusJakartaPdf', sans-serif;
    font-size: 31px;
    font-weight: 800;
    line-height: 1.08;
    overflow-wrap: anywhere;
  }
  .eyebrow,
  .section-title,
  .label {
    color: var(--accent);
    font-family: 'PlusJakartaPdf', sans-serif;
    font-size: 8.8px;
    font-weight: 800;
    letter-spacing: 0.12em;
    text-transform: uppercase;
  }
  .section { margin-top: 17px; }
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
  .items-table {
    width: 100%;
    table-layout: fixed;
    border: 1px solid var(--line-strong);
    border-collapse: separate;
    border-spacing: 0;
    background: #fff;
  }
  .items-table th {
    border-bottom: 1px solid var(--line-strong);
    background: var(--table-head);
    padding: 7px 8px;
    color: var(--table-head-text);
    font-family: 'PlusJakartaPdf', sans-serif;
    font-size: 8.2px;
    font-weight: 800;
    letter-spacing: 0.06em;
    line-height: 1.25;
    text-align: left;
    text-transform: uppercase;
  }
  .items-table th:nth-child(1) { width: 25%; }
  .items-table th:nth-child(2) { width: 35%; }
  .items-table th:nth-child(3) { width: 16%; }
  .items-table th:nth-child(4) { width: 8%; }
  .items-table th:nth-child(5) { width: 16%; }
  .items-table th:nth-child(n+3),
  .items-table td:nth-child(n+3) { text-align: right; }
  .items-table td {
    border-bottom: 1px solid var(--line);
    padding: 8px;
    color: var(--text);
    font-size: 9.6px;
    line-height: 1.36;
    vertical-align: top;
    overflow-wrap: anywhere;
    word-break: break-word;
  }
  .items-table tbody tr:last-child td { border-bottom: none; }
  .items-table tfoot td {
    border-top: 1px solid var(--line-strong);
    background: var(--total-bg);
    color: var(--ink);
    font-family: 'PlusJakartaPdf', sans-serif;
    font-size: 10px;
    font-weight: 800;
  }
  .item-name {
    color: var(--ink);
    font-weight: 800;
  }
  .item-id {
    margin-top: 2px;
    color: var(--subtle);
    font-size: 8.4px;
  }
  .line-total {
    color: var(--ink);
    font-weight: 800;
  }
  .notes-list {
    display: grid;
    gap: 4px;
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .notes-list li {
    position: relative;
    padding-left: 12px;
    color: var(--muted);
    font-size: 9.6px;
    line-height: 1.42;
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
  .signature-name {
    color: var(--ink);
    font-family: 'PlusJakartaPdf', sans-serif;
    font-size: 12px;
    font-weight: 800;
    overflow-wrap: anywhere;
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

const seasonalStyles = `
  ${baseStyles}
  :root {
    --ink: #1f1611;
    --text: #40352c;
    --muted: #76685c;
    --subtle: #9a8878;
    --line: #e0d2c5;
    --line-strong: #c9ad94;
    --paper: #fffaf4;
    --accent: #a94724;
    --accent-dark: #5a2615;
    --accent-soft: #f3dfcd;
    --table-head: #f0d2bd;
    --table-head-text: #5a2615;
    --total-bg: #fff2e8;
  }
  .page { padding-top: 25px; }
  .doc-header {
    border-bottom: 1px solid var(--line);
    padding-bottom: 14px;
  }
  .hero {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 185px;
    gap: 20px;
    align-items: stretch;
    margin-top: 22px;
  }
  .hero-copy {
    padding: 20px 22px;
    background: var(--accent-dark);
    color: #fff;
  }
  .hero-copy .eyebrow { color: #f7caa5; margin-bottom: 9px; }
  .hero-copy h1 { color: #fff; font-size: 33px; }
  .hero-copy p {
    margin: 13px 0 0;
    color: rgba(255,255,255,0.82);
    font-size: 11.4px;
    line-height: 1.65;
  }
  .expiry-card {
    display: grid;
    align-content: center;
    border: 1px solid var(--line-strong);
    background: var(--accent-soft);
    padding: 17px;
  }
  .expiry-date {
    margin-top: 7px;
    color: var(--ink);
    font-family: 'PlusJakartaPdf', sans-serif;
    font-size: 22px;
    font-weight: 800;
    line-height: 1.12;
  }
  .benefit-strip {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 0;
    margin-top: 16px;
    border: 1px solid var(--line-strong);
    background: #fff;
  }
  .benefit {
    min-height: 74px;
    border-right: 1px solid var(--line);
    padding: 12px;
  }
  .benefit:last-child { border-right: none; }
  .benefit-title {
    color: var(--ink);
    font-family: 'PlusJakartaPdf', sans-serif;
    font-size: 11px;
    font-weight: 800;
  }
  .benefit-copy {
    margin-top: 5px;
    color: var(--muted);
    font-size: 9.6px;
    line-height: 1.4;
  }
  .closing {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 210px;
    gap: 22px;
    align-items: end;
    margin-top: 18px;
    border-top: 1px solid var(--line);
    padding-top: 14px;
  }
  .closing p {
    margin: 0;
    color: var(--text);
    font-size: 10.5px;
    line-height: 1.58;
  }
  .signature { border-top: 1px solid var(--line-strong); padding-top: 7px; }
`;

const winbackStyles = `
  ${baseStyles}
  :root {
    --ink: #171918;
    --text: #343a37;
    --muted: #6c746f;
    --subtle: #929b96;
    --line: #d9dedb;
    --line-strong: #b9c4bf;
    --paper: #fcfdfb;
    --accent: #476454;
    --accent-dark: #26372f;
    --accent-soft: #e6ede8;
    --table-head: #e4ebe6;
    --table-head-text: #26372f;
    --total-bg: #f4f7f4;
  }
  .doc-header {
    border-bottom: 2px solid var(--ink);
    padding-bottom: 13px;
  }
  .title-block {
    max-width: 620px;
    padding: 31px 0 15px;
  }
  .title-block .eyebrow { margin-bottom: 8px; }
  .personal-note {
    max-width: 670px;
    border-left: 3px solid var(--accent);
    padding-left: 14px;
    color: var(--text);
    font-size: 12.2px;
    line-height: 1.72;
  }
  .compact-offer {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 10px;
    margin-top: 18px;
  }
  .compact-cell {
    border: 1px solid var(--line-strong);
    background: #fff;
    padding: 12px;
  }
  .compact-value {
    margin-top: 6px;
    color: var(--ink);
    font-family: 'PlusJakartaPdf', sans-serif;
    font-size: 15px;
    font-weight: 800;
    line-height: 1.2;
    overflow-wrap: anywhere;
  }
  .winback-close {
    display: grid;
    grid-template-columns: minmax(0,1fr) 210px;
    gap: 24px;
    align-items: end;
    margin-top: 19px;
  }
  .winback-close p {
    margin: 0;
    color: var(--text);
    font-size: 10.6px;
    line-height: 1.6;
  }
  .signature {
    border-top: 1px solid var(--line-strong);
    padding-top: 8px;
  }
`;

const partnerStyles = `
  ${baseStyles}
  :root {
    --ink: #121926;
    --text: #334155;
    --muted: #64748b;
    --subtle: #94a3b8;
    --line: #d7e1ea;
    --line-strong: #a9bccd;
    --paper: #fbfdff;
    --accent: #266173;
    --accent-dark: #12333e;
    --accent-soft: #e0eff3;
    --table-head: #dcecf1;
    --table-head-text: #12333e;
    --total-bg: #f1f8fa;
  }
  .doc-header {
    border-bottom: 1px solid var(--line-strong);
    padding-bottom: 14px;
  }
  .source-band {
    display: grid;
    grid-template-columns: 180px minmax(0, 1fr);
    gap: 18px;
    margin-top: 20px;
    border: 1px solid var(--line-strong);
    background: #fff;
  }
  .source-card {
    background: var(--accent-dark);
    padding: 17px;
    color: #fff;
  }
  .source-card .label { color: #9fd3dd; }
  .source-value {
    margin-top: 8px;
    font-family: 'PlusJakartaPdf', sans-serif;
    font-size: 18px;
    font-weight: 800;
    line-height: 1.2;
    overflow-wrap: anywhere;
  }
  .partner-copy {
    padding: 17px 18px 16px 0;
  }
  .partner-copy .eyebrow { margin-bottom: 8px; }
  .partner-copy h1 { font-size: 29px; }
  .partner-copy p {
    margin: 11px 0 0;
    color: var(--text);
    font-size: 11.2px;
    line-height: 1.7;
  }
  .trust-row {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 12px;
    margin-top: 15px;
  }
  .trust-card {
    border: 1px solid var(--line);
    background: var(--accent-soft);
    padding: 12px;
  }
  .trust-card p {
    margin: 5px 0 0;
    color: var(--text);
    font-size: 9.8px;
    line-height: 1.45;
  }
  .partner-signoff {
    display: grid;
    grid-template-columns: minmax(0,1fr) 210px;
    gap: 22px;
    align-items: end;
    margin-top: 18px;
    border-top: 1px solid var(--line);
    padding-top: 14px;
  }
  .partner-signoff p {
    margin: 0;
    color: var(--text);
    font-size: 10.4px;
    line-height: 1.58;
  }
  .signature {
    border-top: 1px solid var(--line-strong);
    padding-top: 8px;
  }
`;

function SeasonalPromotionalTemplate({ data }: PromotionalTemplateProps) {
  const issuedDate = formatDisplayDate(data.meta.date);
  const validUntilDate = formatDisplayDate(data.meta.validUntil);
  const companyName = data.customer.company || data.customer.name;
  const senderName = data.agentName?.trim() || "Zenith Technology";
  const firstItems = data.items.slice(0, 3);
  const notes = noteItems(data);

  return (
    <html lang="id">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>{`Promo terbatas untuk ${companyName}`}</title>
        <style>{seasonalStyles}</style>
      </head>
      <body>
        <main className="page">
          <header className="doc-header">
            <img alt="Zenith Technology" className="logo-img" src={publicAssetDataUri("pdf/zenith-logo.png", "image/png")} />
            <dl className="meta-grid">
              <dt>ID Promo</dt>
              <dd>{data.meta.offerId}</dd>
              <dt>Terbit</dt>
              <dd>{issuedDate}</dd>
              <dt>Promo sampai</dt>
              <dd>{validUntilDate}</dd>
            </dl>
          </header>

          <section className="hero">
            <div className="hero-copy">
              <div className="eyebrow">Seasonal campaign</div>
              <h1>Promo terbatas untuk {companyName}</h1>
              <p>
                Halo {data.customer.name}, kami menyiapkan paket promosi ini sebagai tindak lanjut dari minat yang sudah
                disampaikan.
              </p>
            </div>
            <aside className="expiry-card">
              <div className="label">Periode promo</div>
              <div className="expiry-date">Periode promo berlaku sampai {validUntilDate}</div>
            </aside>
          </section>

          <section className="benefit-strip avoid-break">
            {firstItems.map((item) => (
              <div className="benefit" key={`benefit:${item.id}`}>
                <div className="benefit-title">{item.name}</div>
                <div className="benefit-copy">{itemSummary(item)}</div>
              </div>
            ))}
          </section>

          <section className="section">
            <div className="section-head">
              <div className="section-title">Paket promosi</div>
            </div>
            {lineItemsTable(data)}
          </section>

          {notes.length > 0 ? (
            <section className="section avoid-break">
              <div className="section-head">
                <div className="section-title">Catatan promo</div>
              </div>
              <ul className="notes-list">
                {notes.map((note, index) => (
                  <li key={`seasonal-note:${index}`}>{note}</li>
                ))}
              </ul>
            </section>
          ) : null}

          <section className="closing avoid-break">
            <p>
              Jika paket ini sesuai, balas konfirmasi sebelum periode promo berakhir agar tim kami dapat mengamankan
              alokasi dan langkah aktivasi.
            </p>
            <div className="signature">
              <div className="signature-name">{senderName}</div>
              <div className="label">Penanggung jawab promo</div>
            </div>
          </section>

          <footer className="doc-footer">
            <div>{data.meta.offerId}</div>
            <div>Total {formatCurrency(data.totalAmount)}</div>
          </footer>
        </main>
      </body>
    </html>
  );
}

function WinbackPromotionalTemplate({ data }: PromotionalTemplateProps) {
  const issuedDate = formatDisplayDate(data.meta.date);
  const validUntilDate = formatDisplayDate(data.meta.validUntil);
  const companyName = data.customer.company || data.customer.name;
  const senderName = data.agentName?.trim() || "Zenith Technology";

  return (
    <html lang="id">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>{`${data.customer.name}, opsi yang lebih ringan`}</title>
        <style>{winbackStyles}</style>
      </head>
      <body>
        <main className="page">
          <header className="doc-header">
            <img alt="Zenith Technology" className="logo-img" src={publicAssetDataUri("pdf/zenith-logo.png", "image/png")} />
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
            <div className="eyebrow">Win-back letter</div>
            <h1>{data.customer.name}, kami siapkan opsi yang lebih ringan</h1>
          </section>

          <p className="personal-note">
            Kami memahami percakapan sebelumnya sempat berhenti. Karena itu, paket ini dibuat lebih sederhana agar lebih
            mudah ditinjau kembali oleh {companyName}, dengan fokus pada pilihan yang dapat segera dipertimbangkan.
          </p>

          <section className="compact-offer avoid-break">
            <div className="compact-cell">
              <div className="label">Penerima</div>
              <div className="compact-value">{companyName}</div>
            </div>
            <div className="compact-cell">
              <div className="label">Total paket</div>
              <div className="compact-value">{formatCurrency(data.totalAmount)}</div>
            </div>
            <div className="compact-cell">
              <div className="label">Berlaku sampai</div>
              <div className="compact-value">{validUntilDate}</div>
            </div>
          </section>

          <section className="section">
            <div className="section-head">
              <div className="section-title">Opsi reaktivasi</div>
            </div>
            {lineItemsTable(data)}
          </section>

          <section className="winback-close avoid-break">
            <p>
              Paket ini berlaku sampai {validUntilDate} dan dapat dikonfirmasi tanpa mengulang proses dari awal.
              Balas dengan paket yang ingin diprioritaskan, lalu {senderName} akan menyiapkan langkah berikutnya.
            </p>
            <div className="signature">
              <div className="signature-name">{senderName}</div>
              <div className="label">Penanggung jawab</div>
            </div>
          </section>

          <footer className="doc-footer">
            <div>{data.meta.offerId}</div>
            <div>Terbit {issuedDate}</div>
          </footer>
        </main>
      </body>
    </html>
  );
}

function PartnerPromotionalTemplate({ data }: PromotionalTemplateProps) {
  const issuedDate = formatDisplayDate(data.meta.date);
  const validUntilDate = formatDisplayDate(data.meta.validUntil);
  const companyName = data.customer.company || data.customer.name;
  const senderName = data.agentName?.trim() || "Zenith Technology";
  const leadSource = data.leadSource?.trim() || "jejaring partner kami";

  return (
    <html lang="id">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>{`Tindak lanjut referral untuk ${companyName}`}</title>
        <style>{partnerStyles}</style>
      </head>
      <body>
        <main className="page">
          <header className="doc-header">
            <img alt="Zenith Technology" className="logo-img" src={publicAssetDataUri("pdf/zenith-logo.png", "image/png")} />
            <dl className="meta-grid">
              <dt>ID Referral</dt>
              <dd>{data.meta.offerId}</dd>
              <dt>Terbit</dt>
              <dd>{issuedDate}</dd>
              <dt>Berlaku sampai</dt>
              <dd>{validUntilDate}</dd>
            </dl>
          </header>

          <section className="source-band">
            <aside className="source-card">
              <div className="label">Sumber lead</div>
              <div className="source-value">{leadSource}</div>
            </aside>
            <div className="partner-copy">
              <div className="eyebrow">Partner referral</div>
              <h1>Tindak lanjut referral untuk {companyName}</h1>
              <p>
                Terima kasih sudah terhubung melalui {leadSource}. Halo {data.customer.name}, kami menyiapkan ringkasan
                paket ini agar {companyName} dapat meninjau opsi yang relevan dengan konteks referral tersebut.
              </p>
            </div>
          </section>

          <section className="trust-row avoid-break">
            <div className="trust-card">
              <div className="label">Konteks relasi</div>
              <p>Penawaran ini disusun sebagai tindak lanjut yang rapi, kredibel, dan mudah dibagikan ke tim internal.</p>
            </div>
            <div className="trust-card">
              <div className="label">Validitas</div>
              <p>Penawaran ini berlaku sampai {validUntilDate} dengan total paket {formatCurrency(data.totalAmount)}.</p>
            </div>
          </section>

          <section className="section">
            <div className="section-head">
              <div className="section-title">Paket referral</div>
            </div>
            {lineItemsTable(data)}
          </section>

          <section className="partner-signoff avoid-break">
            <p>
              Kami siap melanjutkan dengan proses yang paling nyaman bagi tim Anda.
            </p>
            <div className="signature">
              <div className="signature-name">{senderName}</div>
              <div className="label">Tanda tangan</div>
            </div>
          </section>

          <footer className="doc-footer">
            <div>{data.meta.offerId}</div>
            <div>Referral dari {leadSource}</div>
          </footer>
        </main>
      </body>
    </html>
  );
}

export function PromotionalTemplate({ data }: PromotionalTemplateProps) {
  if (data.templateId === "starter-promo-winback") {
    return <WinbackPromotionalTemplate data={data} />;
  }

  if (data.templateId === "starter-promo-partner") {
    return <PartnerPromotionalTemplate data={data} />;
  }

  return <SeasonalPromotionalTemplate data={data} />;
}
