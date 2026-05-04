import { generatePromotionalPdf, promotionalDataSchema } from "@/lib/pdf/promotional";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const parseResult = promotionalDataSchema.safeParse(await request.json());

    if (!parseResult.success) {
      return Response.json(
        {
          ok: false,
          error: "Invalid promotional payload.",
          issues: parseResult.error.flatten(),
        },
        { status: 400 },
      );
    }

    const { filename, pdfBuffer } = await generatePromotionalPdf(parseResult.data);

    return new Response(new Uint8Array(pdfBuffer), {
      headers: {
        "Cache-Control": "no-store",
        "Content-Disposition": `inline; filename="${filename}"`,
        "Content-Length": pdfBuffer.byteLength.toString(),
        "Content-Type": "application/pdf",
      },
    });
  } catch (error) {
    console.error("Promotional PDF generation failed", error);

    return Response.json(
      {
        ok: false,
        error: "Promotional PDF generation failed.",
      },
      { status: 500 },
    );
  }
}
