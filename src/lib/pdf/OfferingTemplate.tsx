/* eslint-disable @next/next/no-head-element, @next/next/no-img-element, @next/next/no-sync-scripts */

export interface OfferingData {
  customer: {
    name: string;
    company: string;
    email: string;
  };
  meta: {
    offerId: string;
    date: string;
    validUntil: string;
  };
  items: Array<{
    id: string;
    name: string;
    quantity: number;
    unitPrice: number;
    imageUrl: string;
  }>;
  totalAmount: number;
  notes: string;
}

interface OfferingTemplateProps {
  data: OfferingData;
}

function formatCurrency(value: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 2,
  }).format(value);
}

function formatDate(value: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return new Intl.DateTimeFormat("en-US", {
    year: "numeric",
    month: "short",
    day: "2-digit",
  }).format(date);
}

export function OfferingTemplate({ data }: OfferingTemplateProps) {
  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>Product Offering {data.meta.offerId}</title>
        <script src="https://cdn.tailwindcss.com" />
        <style>
          {`
            @page {
              size: A4;
              margin: 20mm;
            }

            * {
              box-sizing: border-box;
            }

            body {
              -webkit-print-color-adjust: exact;
              print-color-adjust: exact;
            }

            .avoid-break {
              break-inside: avoid;
              page-break-inside: avoid;
            }
          `}
        </style>
      </head>
      <body className="bg-white font-sans text-neutral-950 antialiased">
        <main className="mx-auto max-w-[760px]">
          <header className="border-b border-neutral-950 pb-8">
            <div className="flex items-start justify-between gap-8">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.24em] text-neutral-500">Product Offering</p>
                <h1 className="mt-3 text-4xl font-semibold tracking-normal text-neutral-950">Commercial Letter</h1>
              </div>
              <div className="grid min-w-[220px] grid-cols-2 gap-x-6 gap-y-2 text-sm">
                <span className="font-medium uppercase text-neutral-500">Offer ID</span>
                <span className="text-right font-semibold text-neutral-950">{data.meta.offerId}</span>
                <span className="font-medium uppercase text-neutral-500">Date</span>
                <span className="text-right text-neutral-950">{formatDate(data.meta.date)}</span>
                <span className="font-medium uppercase text-neutral-500">Valid Until</span>
                <span className="text-right text-neutral-950">{formatDate(data.meta.validUntil)}</span>
              </div>
            </div>
          </header>

          <section className="grid grid-cols-2 gap-12 border-b border-neutral-200 py-8">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-neutral-500">Prepared For</p>
              <div className="mt-4 space-y-1">
                <p className="text-xl font-semibold text-neutral-950">{data.customer.name}</p>
                <p className="text-sm text-neutral-700">{data.customer.company}</p>
                <p className="text-sm text-neutral-700">{data.customer.email}</p>
              </div>
            </div>
            <div className="text-sm leading-6 text-neutral-700">
              <p>
                Thank you for the opportunity to submit this product offering. The following selection has been prepared
                for review and approval according to the listed commercial terms.
              </p>
            </div>
          </section>

          <section className="py-8">
            <div className="grid grid-cols-[96px_1fr_90px_100px_110px] border-y border-neutral-950 py-3 text-xs font-semibold uppercase tracking-[0.16em] text-neutral-500">
              <span>Image</span>
              <span>Product</span>
              <span>SKU</span>
              <span className="text-right">Qty</span>
              <span className="text-right">Subtotal</span>
            </div>

            <div>
              {data.items.map((item) => {
                const subtotal = item.quantity * item.unitPrice;

                return (
                  <div
                    className="avoid-break grid grid-cols-[96px_1fr_90px_100px_110px] items-center border-b border-neutral-200 py-5"
                    key={item.id}
                  >
                    <div className="flex h-20 w-20 items-center justify-center overflow-hidden border border-neutral-300 bg-neutral-100">
                      {item.imageUrl ? (
                        <img
                          alt=""
                          className="h-20 w-20 object-cover"
                          height="80"
                          referrerPolicy="no-referrer"
                          src={item.imageUrl}
                          width="80"
                        />
                      ) : (
                        <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-neutral-400">
                          Image
                        </span>
                      )}
                    </div>
                    <div className="pr-6">
                      <p className="text-base font-semibold text-neutral-950">{item.name}</p>
                      <p className="mt-1 text-sm text-neutral-500">{formatCurrency(item.unitPrice)} per unit</p>
                    </div>
                    <p className="text-sm font-medium text-neutral-700">{item.id}</p>
                    <p className="text-right text-sm text-neutral-700">{item.quantity}</p>
                    <p className="text-right text-sm font-semibold text-neutral-950">{formatCurrency(subtotal)}</p>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="avoid-break ml-auto w-[320px] border-t border-neutral-950 pt-5">
            <div className="flex items-center justify-between text-sm text-neutral-600">
              <span>Items</span>
              <span>{data.items.length}</span>
            </div>
            <div className="mt-4 flex items-end justify-between border-t border-neutral-200 pt-4">
              <span className="text-sm font-semibold uppercase tracking-[0.18em] text-neutral-500">Total</span>
              <span className="text-3xl font-semibold text-neutral-950">{formatCurrency(data.totalAmount)}</span>
            </div>
          </section>

          {data.notes ? (
            <section className="avoid-break mt-10 border-t border-neutral-200 pt-6">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-neutral-500">Notes</p>
              <p className="mt-3 whitespace-pre-line text-sm leading-6 text-neutral-700">{data.notes}</p>
            </section>
          ) : null}

          <footer className="avoid-break mt-16 grid grid-cols-2 gap-16 border-t border-neutral-950 pt-10">
            <div>
              <div className="h-12 border-b border-neutral-950" />
              <p className="mt-3 text-xs font-semibold uppercase tracking-[0.18em] text-neutral-500">
                Authorized Signature
              </p>
            </div>
            <div className="text-right text-xs leading-5 text-neutral-500">
              <p className="font-semibold uppercase tracking-[0.18em] text-neutral-700">CRM Agent Console</p>
              <p>This offer is valid until {formatDate(data.meta.validUntil)}.</p>
            </div>
          </footer>
        </main>
      </body>
    </html>
  );
}
