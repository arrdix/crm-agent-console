import { generateOfferingPdf, offeringDataSchema } from "@/lib/pdf/offering";

export const runtime = "nodejs";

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

    const { filename, pdfBuffer } = await generateOfferingPdf(parseResult.data);

    return new Response(new Uint8Array(pdfBuffer), {
      headers: {
        "Cache-Control": "no-store",
        "Content-Disposition": `inline; filename="${filename}"`,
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
