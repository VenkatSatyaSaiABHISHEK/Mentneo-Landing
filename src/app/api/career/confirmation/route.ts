import { NextRequest, NextResponse } from "next/server";
import {
  generateConfirmationReference,
  getAllOfferConfirmations,
  saveOfferConfirmation,
} from "@/lib/career/confirmations";

export const dynamic = "force-dynamic";
export const maxDuration = 30;

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const fullName = (body.fullName as string)?.trim() || "";
    const email = (body.email as string)?.trim().toLowerCase() || "";
    const phone = (body.phone as string)?.trim() || "";
    const applicationReference = (body.applicationReference as string)?.trim() || null;
    const roleTitle = (body.roleTitle as string)?.trim() || null;
    const accommodationRequired: "Yes" | "No" =
      body.accommodationRequired === "Yes" ? "Yes" : "No";
    const accepted = Boolean(body.accepted);

    if (!fullName || !email || !phone) {
      return NextResponse.json(
        { success: false, error: "Full name, email address, and phone number are required." },
        { status: 400 }
      );
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return NextResponse.json(
        { success: false, error: "Please enter a valid email address." },
        { status: 400 }
      );
    }

    const cleanPhone = phone.replace(/\D/g, "");
    if (cleanPhone.length < 10) {
      return NextResponse.json(
        { success: false, error: "Please enter a valid 10-digit phone number." },
        { status: 400 }
      );
    }

    if (!accepted) {
      return NextResponse.json(
        { success: false, error: "Please accept and confirm your joining to submit." },
        { status: 400 }
      );
    }

    // Check for existing confirmation by email
    const existingList = await getAllOfferConfirmations();
    const existing = existingList.find(
      (c) => c.email.toLowerCase().trim() === email
    );

    if (existing) {
      return NextResponse.json({
        success: true,
        alreadyConfirmed: true,
        message: "Your joining confirmation is already recorded.",
        data: existing,
      });
    }

    const confirmationReference = generateConfirmationReference();
    const now = new Date().toISOString();

    const record = {
      id: Date.now(),
      confirmation_reference: confirmationReference,
      application_reference: applicationReference,
      full_name: fullName,
      email,
      phone,
      role_title: roleTitle,
      accommodation_required: accommodationRequired,
      accepted: true,
      confirmed_at: now,
    };

    await saveOfferConfirmation(record);

    return NextResponse.json({
      success: true,
      message: "Offer and joining confirmation recorded successfully.",
      data: record,
    });
  } catch (err: unknown) {
    console.error("[Confirmation API] Error:", (err as Error).message);
    return NextResponse.json(
      { success: false, error: "Failed to record confirmation. Please try again." },
      { status: 500 }
    );
  }
}
