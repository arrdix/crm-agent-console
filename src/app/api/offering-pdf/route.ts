import { z } from "zod";
import { generatePdfBuffer } from "@/lib/pdf/pdfService";

export const runtime = "nodejs";

const offeringDataSchema = z.object({
  customer: z.object({
    name: z.string().min(1),
    company: z.string().min(1),
    email: z.string().email(),
  }),
  meta: z.object({
    offerId: z.string().min(1),
    date: z.string().min(1),
    validUntil: z.string().min(1),
  }),
  items: z.array(
    z.object({
      id: z.string().min(1),
      name: z.string().min(1),
      quantity: z.number().finite().nonnegative(),
      unitPrice: z.number().finite().nonnegative(),
      imageUrl: z.string(),
    }),
  ),
  totalAmount: z.number().finite().nonnegative(),
  notes: z.string(),
});

function safeFilename(value: string) {
  const normalized = value.trim().replace(/[^a-zA-Z0-9._-]+/g, "-");

  return normalized || "offering";
}

export async function POST(request: Request) {
  try {
    const parseResult = offeringDataSchema.safeParse(await request.json());

    if (!parseResult.success) {
      return Response.json(
        {
          ok: false,
          error: "Invalid offering payload.",
          issues: parseResult.error.flatten(),
        },
        { status: 400 },
      );
    }

    const pdfBuffer = await generatePdfBuffer(parseResult.data);
    const offerId = safeFilename(parseResult.data.meta.offerId);

    return new Response(new Uint8Array(pdfBuffer), {
      headers: {
        "Cache-Control": "no-store",
        "Content-Disposition": `inline; filename="offering-${offerId}.pdf"`,
        "Content-Length": pdfBuffer.byteLength.toString(),
        "Content-Type": "application/pdf",
      },
    });
  } catch (error) {
    console.error("Offering PDF generation failed", error);

    return Response.json(
      {
        ok: false,
        error: "Offering PDF generation failed.",
      },
      { status: 500 },
    );
  }
}
