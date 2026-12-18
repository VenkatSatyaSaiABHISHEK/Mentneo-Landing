import { NextRequest, NextResponse } from "next/server";
import { isAuthenticatedAdmin } from "@/lib/career/auth";
import { getAllOfferConfirmations } from "@/lib/career/confirmations";

export const dynamic = "force-dynamic";
export const maxDuration = 30;

export async function GET(req: NextRequest) {
  const isAuth = await isAuthenticatedAdmin(req);
  if (!isAuth) {
    return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  }

  try {
    const confirmations = await getAllOfferConfirmations();
    return NextResponse.json(
      {
        success: true,
        data: {
          confirmations,
          total: confirmations.length,
        },
      },
      {
        headers: {
          "Cache-Control": "no-store, no-cache, must-revalidate",
        },
      }
    );
  } catch (err: unknown) {
    console.error("[Admin Confirmations] Error:", (err as Error).message);
    return NextResponse.json(
      { success: false, error: "Failed to load offer confirmations" },
      { status: 500 }
    );
  }
}
