/* eslint-disable @next/next/no-head-element, @next/next/no-img-element */

import { readFileSync } from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'

export interface OfferingData {
    customer: {
        name: string
        company: string
    }
    meta: {
        offerId: string
        date: string
        validUntil: string
    }
    items: Array<{
        id: string
        name: string
        quantity: number
        unitPrice: number
        imageUrl: string
    }>
    totalAmount: number
    notes: string
}

interface OfferingTemplateProps {
    data: OfferingData
}

function publicAssetUrl(assetPath: string) {
    return pathToFileURL(path.join(process.cwd(), 'public', assetPath)).href
}

function publicAssetDataUri(assetPath: string, mimeType: string) {
    const file = readFileSync(path.join(process.cwd(), 'public', assetPath))

    return `data:${mimeType};base64,${file.toString('base64')}`
}

function formatCurrency(value: number) {
    return new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        maximumFractionDigits: 0,
    }).format(value)
}

function formatIndonesianDate(value: string) {
    const date = new Date(value)

    if (Number.isNaN(date.getTime())) {
        return value
    }

    return new Intl.DateTimeFormat('id-ID', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
    }).format(date)
}

function firstItemSummary(data: OfferingData) {
    const firstItem = data.items[0]

    if (!firstItem) {
        return {
            name: 'Paket Akses Pintu Solution MG300',
            subtitle: '2 Unit Sensor MG300 · Standalone, Tidak Memerlukan Komputer',
            price: data.totalAmount,
        }
    }

    return {
        name: firstItem.name,
        subtitle: `${firstItem.quantity} Unit · ${firstItem.id}`,
        price: firstItem.quantity * firstItem.unitPrice,
    }
}

function noteItems(data: OfferingData) {
    const parsedNotes = data.notes
        .split(/\r?\n/)
        .map((note) => note.trim())
        .filter(Boolean)

    if (parsedNotes.length > 0) {
        return parsedNotes
    }

    return [
        `Penawaran berlaku sampai ${formatIndonesianDate(data.meta.validUntil)}`,
        'Tidak termasuk pekerjaan sipil',
        'Tidak termasuk penyediaan & pemasangan kabel LAN, kabel power, dan kabel protektor',
        'Garansi 1 Tahun (tidak termasuk kaca sensor fingerprint & casing)',
        'Harga belum termasuk PPN · Kami belum menerbitkan faktur PPN',
    ]
}

const styles = `
  @font-face {
    font-family: 'InterPdf';
    font-style: normal;
    font-weight: 300 800;
    font-display: swap;
    src: url("${publicAssetUrl('fonts/inter-latin.woff2')}") format("woff2");
  }

  @font-face {
    font-family: 'PlusJakartaPdf';
    font-style: normal;
    font-weight: 400 800;
    font-display: swap;
    src: url("${publicAssetUrl('fonts/plus-jakarta-sans-latin.woff2')}") format("woff2");
  }

  :root {
    --accent: #1a1a1a;
    --accent-lt: #f0f0f0;
    --black: #111111;
    --dark: #333333;
    --mid: #555555;
    --muted: #888888;
    --border: #d8d8d8;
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
    background: #ffffff;
    color: var(--dark);
    font-family: var(--font-body);
    font-size: 14px;
    line-height: 1.65;
    -webkit-font-smoothing: antialiased;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }

  .page {
    width: 210mm;
    min-height: 297mm;
    background: var(--white);
    overflow: hidden;
    padding-bottom: 40px;
  }

  .avoid-break {
    break-inside: avoid;
    page-break-inside: avoid;
  }

  .doc-header {
    padding: 28px 36px 0;
    border-bottom: 2px solid var(--accent);
  }

  .header-top {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 20px;
    padding-bottom: 20px;
  }

  .logo-img {
    height: 64px;
    width: auto;
  }

  .doc-meta {
    color: var(--muted);
    font-size: 12px;
    line-height: 1.8;
    text-align: right;
  }

  .doc-meta strong {
    color: var(--dark);
    font-weight: 600;
  }

  .hero-strip {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    background: var(--accent);
    padding: 14px 36px;
  }

  .hero-strip h1 {
    margin: 0;
    color: #ffffff;
    font-family: var(--font-head);
    font-size: 17px;
    font-weight: 700;
    letter-spacing: 0.01em;
  }

  .perihal-label {
    margin-bottom: 3px;
    color: rgba(255, 255, 255, 0.7);
    font-size: 11px;
    letter-spacing: 0.12em;
    text-transform: uppercase;
  }

  .doc-no-badge {
    flex-shrink: 0;
    border-radius: 5px;
    background: rgba(255, 255, 255, 0.18);
    padding: 6px 14px;
    text-align: center;
    white-space: nowrap;
  }

  .doc-no-badge .label {
    color: rgba(255, 255, 255, 0.65);
    font-size: 10px;
    letter-spacing: 0.1em;
    text-transform: uppercase;
  }

  .doc-no-badge .val {
    color: #ffffff;
    font-family: var(--font-head);
    font-size: 12px;
    font-weight: 600;
  }

  .doc-body {
    padding: 28px 36px 0;
  }

  .sec-label {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-bottom: 12px;
    margin-top: 28px;
  }

  .sec-label h2 {
    margin: 0;
    color: var(--accent);
    font-family: var(--font-head);
    font-size: 13px;
    font-weight: 700;
    letter-spacing: 0.1em;
    text-transform: uppercase;
  }

  .sec-line {
    flex: 1;
    height: 1px;
    background: var(--border);
  }

  .to-block {
    margin-bottom: 14px;
  }

  .to-block table {
    border-collapse: collapse;
  }

  .to-block td {
    padding: 1px 0;
    color: var(--dark);
    font-size: 13.5px;
    vertical-align: top;
  }

  .to-block td:first-child {
    width: 80px;
    color: var(--muted);
    font-size: 12.5px;
  }

  .to-name-val {
    color: var(--black);
    font-family: var(--font-head);
    font-size: 14px;
    font-weight: 600;
  }

  .greeting-text {
    margin-top: 10px;
    color: var(--dark);
    font-size: 13.5px;
    line-height: 1.85;
    text-wrap: pretty;
  }

  .greeting-text p {
    margin: 0;
  }

  .greeting-text p + p {
    margin-top: 10px;
  }

  .product-card {
    overflow: hidden;
    margin-bottom: 14px;
    border: 1px solid var(--border);
    border-radius: 8px;
  }

  .product-card-header {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 12px;
    border-bottom: 1px solid #cccccc;
    background: var(--accent-lt);
    padding: 12px 18px;
  }

  .pname {
    color: var(--black);
    font-family: var(--font-head);
    font-size: 14px;
    font-weight: 700;
  }

  .psub {
    margin-top: 2px;
    color: var(--accent);
    font-size: 12px;
  }

  .pprice,
  .iprice {
    flex-shrink: 0;
    text-align: right;
  }

  .pl {
    color: var(--muted);
    font-size: 10px;
    letter-spacing: 0.08em;
    text-transform: uppercase;
  }

  .pv {
    color: var(--accent);
    font-family: var(--font-head);
    font-size: 17px;
    font-weight: 700;
  }

  .product-card-body {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 16px 24px;
    padding: 16px 18px;
  }

  .sub-title {
    margin-bottom: 8px;
    color: var(--muted);
    font-family: var(--font-head);
    font-size: 10.5px;
    font-weight: 600;
    letter-spacing: 0.1em;
    text-transform: uppercase;
  }

  .dot-list,
  .pay-terms ul {
    display: flex;
    flex-direction: column;
    gap: 6px;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .dot-list li {
    display: flex;
    align-items: flex-start;
    gap: 8px;
    color: var(--dark);
    font-size: 13px;
  }

  .dot-list li::before {
    content: '';
    flex-shrink: 0;
    width: 5px;
    height: 5px;
    margin-top: 6px;
    border-radius: 50%;
    background: var(--accent);
  }

  .spec-tbl-wrap {
    grid-column: 1 / -1;
    margin-top: 4px;
    border-top: 1px solid var(--border);
    padding-top: 12px;
  }

  .spec-tbl {
    width: 100%;
    border-collapse: collapse;
  }

  .spec-tbl td {
    border-bottom: 1px solid #e8e8e8;
    padding: 5px 0;
    font-size: 12.5px;
    vertical-align: top;
  }

  .spec-tbl td:first-child {
    width: 42%;
    padding-right: 12px;
    color: var(--muted);
  }

  .install-row {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 16px;
    margin-bottom: 14px;
    border: 1px solid var(--border);
    border-radius: 8px;
    padding: 14px 18px;
  }

  .iname {
    margin-bottom: 6px;
    color: var(--black);
    font-family: var(--font-head);
    font-size: 13.5px;
    font-weight: 600;
  }

  .iprice .pv {
    font-size: 16px;
  }

  .total-tbl {
    width: 100%;
    overflow: hidden;
    margin-bottom: 14px;
    border: 1px solid var(--border);
    border-collapse: separate;
    border-spacing: 0;
    border-radius: 8px;
  }

  .total-tbl th {
    border-bottom: 1px solid var(--border);
    background: #f2f2f2;
    padding: 9px 16px;
    color: var(--muted);
    font-family: var(--font-head);
    font-size: 11px;
    font-weight: 600;
    letter-spacing: 0.08em;
    text-align: left;
    text-transform: uppercase;
  }

  .total-tbl th:not(:first-child),
  .total-tbl td:not(:first-child) {
    text-align: right;
  }

  .total-tbl tbody td {
    border-bottom: 1px solid #e8e8e8;
    padding: 11px 16px;
    color: var(--dark);
    font-size: 13px;
  }

  .total-tbl tbody tr:last-child td {
    border-bottom: none;
  }

  .total-tbl tfoot td {
    border-top: 2px solid var(--accent);
    background: var(--accent-lt);
    padding: 12px 16px;
  }

  .total-tbl tfoot td:first-child {
    color: var(--black);
    font-family: var(--font-head);
    font-size: 13px;
    font-weight: 700;
    letter-spacing: 0.05em;
    text-transform: uppercase;
  }

  .total-tbl tfoot td:last-child {
    color: var(--accent);
    font-family: var(--font-head);
    font-size: 18px;
    font-weight: 700;
    text-align: right;
  }

  .row-title {
    color: #111111;
    font-weight: 600;
  }

  .row-subtitle {
    margin-top: 2px;
    color: #999999;
    font-size: 11.5px;
  }

  .notes-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 8px;
    margin-bottom: 14px;
  }

  .note-item {
    display: flex;
    align-items: flex-start;
    gap: 8px;
    border: 1px solid var(--border);
    border-radius: 6px;
    background: #f5f5f5;
    padding: 10px 12px;
    color: var(--dark);
    font-size: 12.5px;
  }

  .note-item::before {
    content: '-';
    flex-shrink: 0;
    color: var(--accent);
    font-weight: 700;
  }

  .payment-box {
    display: flex;
    align-items: flex-start;
    gap: 28px;
    margin-bottom: 14px;
    border: 1.5px solid var(--accent);
    border-radius: 8px;
    background: var(--accent-lt);
    padding: 18px 22px;
  }

  .bank-label,
  .pt-title {
    margin-bottom: 2px;
    color: var(--muted);
    font-size: 10px;
    letter-spacing: 0.1em;
    text-transform: uppercase;
  }

  .bank-name {
    color: var(--black);
    font-family: var(--font-head);
    font-size: 15px;
    font-weight: 700;
  }

  .acc-num {
    margin: 2px 0;
    color: var(--accent);
    font-family: var(--font-head);
    font-size: 22px;
    font-weight: 700;
    letter-spacing: 0.04em;
  }

  .acc-name {
    color: var(--muted);
    font-size: 12.5px;
  }

  .pay-sep {
    align-self: stretch;
    width: 1px;
    background: #cccccc;
  }

  .pay-terms {
    flex: 1;
  }

  .pt-title {
    margin-bottom: 8px;
    font-family: var(--font-head);
    font-size: 10.5px;
    font-weight: 600;
  }

  .pay-terms li {
    display: flex;
    gap: 8px;
    color: var(--dark);
    font-size: 12.5px;
  }

  .pay-terms li::before {
    content: '->';
    flex-shrink: 0;
    color: var(--accent);
    font-size: 12px;
  }

  .closing-block {
    display: flex;
    align-items: flex-end;
    justify-content: space-between;
    gap: 24px;
    margin-top: 20px;
    border-top: 1px solid var(--border);
    padding-top: 20px;
  }

  .closing-text {
    max-width: 380px;
    color: var(--dark);
    font-size: 13px;
    line-height: 1.85;
    text-wrap: pretty;
  }

  .closing-text p {
    margin: 0;
  }

  .closing-text p + p {
    margin-top: 8px;
  }

  .contact-mini {
    display: flex;
    flex-direction: column;
    gap: 4px;
    margin-top: 12px;
  }

  .contact-mini a {
    display: flex;
    align-items: center;
    gap: 6px;
    color: var(--dark);
    font-size: 12.5px;
    text-decoration: none;
  }

  .signer {
    flex-shrink: 0;
    text-align: center;
  }

  .city-date {
    margin-bottom: 4px;
    color: var(--muted);
    font-size: 12.5px;
  }

  .role-title {
    margin-bottom: 52px;
    color: var(--muted);
    font-size: 12px;
  }

  .sig-name {
    border-top: 1px solid var(--border);
    padding-top: 6px;
    color: var(--black);
    font-family: var(--font-head);
    font-size: 14px;
    font-weight: 700;
  }

  .sig-title {
    margin-top: 2px;
    color: var(--mid);
    font-size: 11.5px;
  }

  .doc-footer {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin: 28px 36px 0;
    border-top: 1px solid var(--border);
    padding-top: 12px;
    color: #aaaaaa;
    font-size: 11px;
  }

  .doc-footer span {
    color: var(--black);
    font-weight: 600;
  }
`

export function OfferingTemplate({ data }: OfferingTemplateProps) {
    const productSummary = firstItemSummary(data)
    const issuedDate = formatIndonesianDate(data.meta.date)
    const validUntilDate = formatIndonesianDate(data.meta.validUntil)
    const notes = noteItems(data)

    return (
        <html lang="id">
            <head>
                <meta charSet="utf-8" />
                <meta name="viewport" content="width=device-width, initial-scale=1" />
                <title>Surat Penawaran | Zenith Technology</title>
                <style>{styles}</style>
            </head>
            <body>
                <div className="page">
                    <div className="doc-header">
                        <div className="header-top">
                            <img
                                alt="Zenith Technology"
                                className="logo-img"
                                src={publicAssetDataUri('pdf/zenith-logo.png', 'image/png')}
                            />
                            <div className="doc-meta">
                                <strong>No. Surat :</strong> {data.meta.offerId}
                                <br />
                                <strong>Perihal &nbsp;&nbsp;:</strong> Penawaran Produk
                                <br />
                                <strong>Tanggal &nbsp;:</strong> {issuedDate}
                                <br />
                                <strong>Berlaku s.d. :</strong> {validUntilDate}
                            </div>
                        </div>
                    </div>

                    <div className="hero-strip">
                        <div>
                            <div className="perihal-label">Surat Penawaran</div>
                            <h1>{productSummary.name}</h1>
                        </div>
                        <div className="doc-no-badge">
                            <div className="label">No. Surat</div>
                            <div className="val">{data.meta.offerId}</div>
                        </div>
                    </div>

                    <div className="doc-body">
                        <div className="sec-label" style={{ marginTop: '22px' }}>
                            <h2>Kepada Yth.</h2>
                            <div className="sec-line" />
                        </div>
                        <div className="to-block">
                            <table>
                                <tbody>
                                    <tr>
                                        <td>Kepada</td>
                                        <td className="to-name-val">{data.customer.name}</td>
                                    </tr>
                                    <tr>
                                        <td>Perusahaan</td>
                                        <td>{data.customer.company || '-'}</td>
                                    </tr>
                                    <tr>
                                        <td>Telepon</td>
                                        <td>-</td>
                                    </tr>
                                </tbody>
                            </table>
                        </div>
                        <div className="greeting-text">
                            <p>Dengan hormat,</p>
                            <p>
                                Pada kesempatan yang baik ini, kami dari{' '}
                                <strong>Zenith Technology</strong> ingin menyampaikan penawaran
                                solusi akses kontrol pintu yang kami rasa sesuai dengan kebutuhan
                                Bapak/Ibu. Kami telah memilihkan produk terbaik berdasarkan
                                rekomendasi tim teknis kami, mempertimbangkan kemudahan penggunaan,
                                keandalan, serta nilai investasi yang tepat.
                            </p>
                            <p>
                                Berikut kami sampaikan detail produk dan layanan yang kami tawarkan:
                            </p>
                        </div>

                        {/* <div className="sec-label">
                            <h2>1. Paket Produk</h2>
                            <div className="sec-line" />
                        </div>
                        <div className="product-card avoid-break">
                            <div className="product-card-header">
                                <div>
                                    <div className="pname">{productSummary.name}</div>
                                    <div className="psub">{productSummary.subtitle}</div>
                                </div>
                                <div className="pprice">
                                    <div className="pl">Harga</div>
                                    <div className="pv">{formatCurrency(productSummary.price)}</div>
                                </div>
                            </div>
                            <div className="product-card-body">
                                <div>
                                    <div className="sub-title">Yang Didapat</div>
                                    <ul className="dot-list">
                                        {data.items.map((item) => (
                                            <li key={item.id}>
                                                {item.name} - {item.quantity} Unit
                                            </li>
                                        ))}
                                        <li>Kabel UTP 10 Meter (sudah termasuk)</li>
                                        <li>Magnetic Lock / Electric Bolt - 1 Unit</li>
                                        <li>Bracket ZL-180 / ST-700 - 1 Unit</li>
                                        <li>Power Supply - 1 Unit</li>
                                        <li>Exit Button (plastik) - 1 Unit</li>
                                    </ul>
                                </div>
                                <div>
                                    <div className="sub-title">Metode Akses</div>
                                    <ul className="dot-list">
                                        <li>Kartu saja</li>
                                        <li>PIN saja</li>
                                        <li>Kombinasi Kartu + PIN</li>
                                    </ul>
                                    <div style={{ marginTop: '14px' }}>
                                        <div className="sub-title">Kompatibilitas</div>
                                        <ul className="dot-list">
                                            <li>EM Card atau kartu kompatibel EM</li>
                                        </ul>
                                    </div>
                                </div>
                                <div className="spec-tbl-wrap">
                                    <div className="sub-title" style={{ marginBottom: '8px' }}>
                                        Spesifikasi Teknis
                                    </div>
                                    <table className="spec-tbl">
                                        <tbody>
                                            <tr>
                                                <td>Tipe Sistem</td>
                                                <td>Standalone (tanpa komputer)</td>
                                            </tr>
                                            <tr>
                                                <td>Relay Output</td>
                                                <td>1 Relay, 12V</td>
                                            </tr>
                                            <tr>
                                                <td>Frekuensi Reader</td>
                                                <td>125 KHz (Proximity)</td>
                                            </tr>
                                            <tr>
                                                <td>Kapasitas Pengguna</td>
                                                <td>1.000 Kartu</td>
                                            </tr>
                                            <tr>
                                                <td>Waktu Respons</td>
                                                <td>&lt;= 1 detik</td>
                                            </tr>
                                            <tr>
                                                <td>Jarak Baca Kartu</td>
                                                <td>5 - 15 cm</td>
                                            </tr>
                                            <tr>
                                                <td>Dimensi Unit</td>
                                                <td>120 x 78 x 22 mm</td>
                                            </tr>
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        </div> */}

                        {/* <div className="sec-label">
                            <h2>2. Jasa Instalasi &amp; Pelatihan</h2>
                            <div className="sec-line" />
                        </div>
                        <div className="install-row avoid-break">
                            <div>
                                <div className="iname">
                                    Instalasi Akses Pintu + Pelatihan Penggunaan
                                </div>
                                <ul className="dot-list">
                                    <li>
                                        Jasa instalasi akses pintu drop-bolt / magnet untuk 1 daun
                                        pintu
                                    </li>
                                    <li>Biaya sudah termasuk transport dan akomodasi</li>
                                    <li>Pelatihan penggunaan sistem untuk pengguna</li>
                                </ul>
                            </div>
                            <div className="iprice">
                                <div className="pl">Biaya Jasa</div>
                                <div className="pv">Rp 675.000</div>
                            </div>
                        </div> */}

                        <div className="sec-label">
                            <h2>Ringkasan Harga</h2>
                            <div className="sec-line" />
                        </div>
                        <table className="total-tbl avoid-break">
                            <thead>
                                <tr>
                                    <th>Deskripsi</th>
                                    <th>Harga Satuan</th>
                                    <th>Qty</th>
                                    <th>Total</th>
                                </tr>
                            </thead>
                            <tbody>
                                {data.items.map((item) => (
                                    <tr key={item.id}>
                                        <td>
                                            <div className="row-title">{item.name}</div>
                                            <div className="row-subtitle">{item.id}</div>
                                        </td>
                                        <td>{formatCurrency(item.unitPrice)}</td>
                                        <td>{item.quantity}</td>
                                        <td className="row-title">
                                            {formatCurrency(item.quantity * item.unitPrice)}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                            <tfoot>
                                <tr>
                                    <td colSpan={3}>Total</td>
                                    <td>{formatCurrency(data.totalAmount)}</td>
                                </tr>
                            </tfoot>
                        </table>

                        <div className="sec-label">
                            <h2>Catatan &amp; Ketentuan</h2>
                            <div className="sec-line" />
                        </div>
                        <div className="notes-grid avoid-break">
                            {notes.map((note) => (
                                <div className="note-item" key={note}>
                                    {note}
                                </div>
                            ))}
                        </div>

                        <div className="sec-label">
                            <h2>Informasi Pembayaran</h2>
                            <div className="sec-line" />
                        </div>
                        <div className="payment-box avoid-break">
                            <div className="payment-bank">
                                <div className="bank-label">Rekening Tujuan</div>
                                <div className="bank-name">Bank BCA</div>
                                <div className="acc-num">8681410864</div>
                                <div className="acc-name">a.n. Nadia Shintia Dunggio</div>
                            </div>
                            <div className="pay-sep" />
                            <div className="pay-terms">
                                <div className="pt-title">Ketentuan Pembayaran</div>
                                <ul>
                                    <li>
                                        <strong>100% di muka</strong> untuk produk & biaya jasa
                                        instalasi
                                    </li>
                                    <li>Pelunasan barang sebelum atau saat pengiriman</li>
                                </ul>
                            </div>
                        </div>

                        <div className="closing-block avoid-break">
                            <div className="closing-text">
                                <p>
                                    Demikianlah penawaran ini kami sampaikan. Apabila Bapak/Ibu
                                    memiliki pertanyaan atau membutuhkan informasi lebih lanjut,
                                    kami dengan senang hati siap membantu.
                                </p>
                                <p>Terima kasih atas kepercayaan Bapak/Ibu kepada kami.</p>
                                <div className="contact-mini">
                                    <a href="mailto:zenithtech013@gmail.com">
                                        zenithtech013@gmail.com
                                    </a>
                                    <a href="https://wa.me/6281284606920">
                                        +62 812-8460-6920 (WhatsApp)
                                    </a>
                                </div>
                            </div>
                            <div className="signer">
                                <div className="city-date">Jakarta, {issuedDate}</div>
                                <div className="role-title">Hormat Saya,</div>
                                <div className="sig-name">Asyrofi</div>
                                <div className="sig-title">Sales &amp; Marketing Officer</div>
                            </div>
                        </div>
                    </div>

                    <div className="doc-footer">
                        <div>
                            <span>Zenith Technology</span> · Solusi Teknologi Keamanan Terpercaya
                        </div>
                        <div>zenithtech013@gmail.com · +62 812-8460-6920</div>
                    </div>
                </div>
            </body>
        </html>
    )
}
