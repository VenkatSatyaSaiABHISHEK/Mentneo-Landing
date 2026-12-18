import { NextRequest, NextResponse } from "next/server";
import JSZip from "jszip";
import { isAuthenticatedAdmin } from "@/lib/career/auth";
import {
  generateOfferLetterPdf,
  OFFER_DEFAULTS,
  OfferCandidateInput,
  OfferCommonInput,
  parseCandidatesFromExcel,
  safeFileName,
} from "@/lib/career/offer-letter";

export const dynamic = "force-dynamic";
export const maxDuration = 30;

export async function POST(req: NextRequest) {
  const isAuth = await isAuthenticatedAdmin(req);
  if (!isAuth) {
    return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  }

  try {
    const formData = await req.formData();

    const common: OfferCommonInput = {
      department: (formData.get("department") as string)?.trim() || OFFER_DEFAULTS.department,
      position: (formData.get("position") as string)?.trim() || OFFER_DEFAULTS.position,
      location: (formData.get("location") as string)?.trim() || OFFER_DEFAULTS.location,
      reportingTo: (formData.get("reportingTo") as string)?.trim() || OFFER_DEFAULTS.reportingTo,
      internshipType:
        (formData.get("internshipType") as string)?.trim() || OFFER_DEFAULTS.internshipType,
      supportType:
        ((formData.get("supportType") as string)?.trim() as "accommodation" | "stipend" | "none") ||
        "none",
      stipendAmount: (formData.get("stipendAmount") as string)?.trim() || undefined,
      months: Number(formData.get("months") || 3),
      startDate: (formData.get("startDate") as string)?.trim() || "",
      endDate: (formData.get("endDate") as string)?.trim() || undefined,
      letterDate: (formData.get("letterDate") as string)?.trim() || undefined,
    };

    const excelFile = formData.get("excel") as File | null;
    let candidates: OfferCandidateInput[] = [];

    if (excelFile && excelFile.size > 0) {
      const arrayBuf = await excelFile.arrayBuffer();
      candidates = parseCandidatesFromExcel(Buffer.from(arrayBuf));
    } else {
      const manualName = (formData.get("name") as string)?.trim();
      if (!manualName) {
        return NextResponse.json(
          { success: false, error: "Upload an Excel (.xlsx) file or enter a candidate name." },
          { status: 400 }
        );
      }
      candidates = [
        {
          name: manualName,
          branch: (formData.get("branch") as string)?.trim() || "",
          email: (formData.get("email") as string)?.trim() || "",
          phone: (formData.get("phone") as string)?.trim() || "",
        },
      ];
    }

    if (candidates.length === 0) {
      return NextResponse.json(
        { success: false, error: "No candidate names found in the uploaded Excel file." },
        { status: 400 }
      );
    }

    const usedNames: Record<string, number> = {};
    const generated: Array<{ filename: string; bytes: Uint8Array }> = [];

    for (const person of candidates) {
      const base = `Offer_Letter_${safeFileName(person.name)}`;
      usedNames[base] = (usedNames[base] || 0) + 1;
      const filename =
        usedNames[base] > 1 ? `${base}_${usedNames[base]}.pdf` : `${base}.pdf`;
      const pdfBytes = await generateOfferLetterPdf(person, common);
      generated.push({ filename, bytes: pdfBytes });
    }

    if (generated.length === 1) {
      const single = generated[0];
      return new NextResponse(new Uint8Array(single.bytes), {
        status: 200,
        headers: {
          "Content-Type": "application/pdf",
          "Content-Disposition": `attachment; filename="${single.filename}"`,
          "Cache-Control": "no-store",
        },
      });
    }

    const zip = new JSZip();
    for (const file of generated) {
      zip.file(file.filename, file.bytes);
    }
    const zipBytes = await zip.generateAsync({ type: "uint8array" });

    return new NextResponse(new Uint8Array(zipBytes), {
      status: 200,
      headers: {
        "Content-Type": "application/zip",
        "Content-Disposition": 'attachment; filename="mentneo_offer_letters.zip"',
        "Cache-Control": "no-store",
      },
    });
  } catch (err: unknown) {
    console.error("[OfferGenerate] Error:", (err as Error).message);
    return NextResponse.json(
      { success: false, error: (err as Error).message || "Failed to generate offer letters" },
      { status: 400 }
    );
  }
}
