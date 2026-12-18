import { NextRequest, NextResponse } from "next/server";
import { isAuthenticatedAdmin } from "@/lib/career/auth";
import { buildTemplateWorkbookBuffer } from "@/lib/career/offer-letter";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const isAuth = await isAuthenticatedAdmin(req);
  if (!isAuth) {
    return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  }

  try {
    const buffer = buildTemplateWorkbookBuffer();
    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": 'attachment; filename="mentneo_offer_letter_template.xlsx"',
        "Cache-Control": "no-store",
      },
    });
  } catch (err: unknown) {
    console.error("[OfferTemplate] Error:", (err as Error).message);
    return NextResponse.json(
      { success: false, error: "Failed to generate Excel template" },
      { status: 500 }
    );
  }
}
