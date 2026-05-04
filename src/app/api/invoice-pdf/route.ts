import { generateInvoicePdf, invoiceDataSchema } from "@/lib/pdf/invoice";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const parseResult = invoiceDataSchema.safeParse(await request.json());

    if (!parseResult.success) {
      return Response.json(
        {
          ok: false,
          error: "Payload invoice tidak valid.",
          issues: parseResult.error.flatten(),
        },
        { status: 400 },
      );
    }

    const { filename, pdfBuffer } = await generateInvoicePdf(parseResult.data);

    return new Response(new Uint8Array(pdfBuffer), {
      headers: {
        "Cache-Control": "no-store",
        "Content-Disposition": `inline; filename="${filename}"`,
        "Content-Length": pdfBuffer.byteLength.toString(),
        "Content-Type": "application/pdf",
      },
    });
  } catch (error) {
    console.error("Invoice PDF generation failed", error);

    return Response.json(
      {
        ok: false,
        error: "Pembuatan PDF invoice gagal.",
      },
      { status: 500 },
    );
  }
}
