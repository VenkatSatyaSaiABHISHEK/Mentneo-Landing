import fs from "fs";
import path from "path";
import { PDFDocument, StandardFonts, rgb, PDFPage, PDFFont, PDFImage } from "pdf-lib";
import * as XLSX from "xlsx";

export const OFFER_COMPANY = {
  name: "MENTNEO",
  email: "hr@mentneo.com",
  website: "www.mentneo.com",
  phone: "+91 6281363741",
  signatoryName: "Abhiram Yeduru",
  signatoryTitle: "Founder, MENTNEO",
};

export const OFFER_DEFAULTS = {
  position: "Intern",
  location: "Uppal, Hyderabad",
  reportingTo: "Manager",
  internshipType: "Unpaid Internship",
  department: "AI Developer Engineer",
};

export const OFFER_DEPARTMENTS = [
  "AI Developer Engineer",
  "Web Development",
  "Embedded Hardware",
  "IoT",
  "Digital Marketing",
  "Sales",
  "Saadhyam Development",
  "Saadhyam Sales",
  "GAHANA Hardware",
  "GAHANA IoT Software",
];

const WORDS: Record<number, string> = {
  1: "one",
  2: "two",
  3: "three",
  4: "four",
  5: "five",
  6: "six",
  7: "seven",
  8: "eight",
  9: "nine",
  12: "twelve",
};

export type OfferSupportType = "accommodation" | "stipend" | "none";

export interface OfferCandidateInput {
  name: string;
  branch?: string;
  email?: string;
  phone?: string;
  department?: string;
  position?: string;
  location?: string;
  reportingTo?: string;
  internshipType?: string;
  supportType?: OfferSupportType;
  stipendAmount?: string;
  months?: number;
  startDate?: string;
  endDate?: string;
  letterDate?: string;
}

export interface OfferCommonInput {
  department: string;
  position: string;
  location: string;
  reportingTo: string;
  internshipType: string;
  supportType?: OfferSupportType;
  stipendAmount?: string;
  months: number;
  startDate: string;
  endDate?: string;
  letterDate?: string;
}

function parseDateValue(v: unknown): Date | null {
  if (v === null || v === undefined || v === "") return null;
  if (v instanceof Date && !isNaN(v.getTime())) return v;
  if (typeof v === "number") {
    // Excel serial date
    const utcDays = Math.floor(v - 25569);
    return new Date(utcDays * 86400 * 1000);
  }
  const s = String(v).trim();
  if (!s) return null;

  // Try YYYY-MM-DD
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) {
    const d = new Date(`${s}T00:00:00`);
    if (!isNaN(d.getTime())) return d;
  }
  // Try DD-MM-YYYY or DD/MM/YYYY or DD.MM.YYYY
  const dmy = s.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/);
  if (dmy) {
    const d = new Date(Number(dmy[3]), Number(dmy[2]) - 1, Number(dmy[1]));
    if (!isNaN(d.getTime())) return d;
  }
  const parsed = new Date(s);
  if (!isNaN(parsed.getTime())) return parsed;
  throw new Error(`Cannot read date: "${s}"`);
}

function addMonths(d: Date, n: number): Date {
  const year = d.getFullYear();
  const month = d.getMonth();
  const targetMonth = month + n;
  const res = new Date(year, targetMonth, 1);
  const lastDay = new Date(res.getFullYear(), res.getMonth() + 1, 0).getDate();
  res.setDate(Math.min(d.getDate(), lastDay));
  return res;
}

function formatDateLong(d: Date): string {
  const months = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December",
  ];
  return `${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`;
}

export function safeFileName(name: string): string {
  return name
    .replace(/[^A-Za-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "") || "Candidate";
}

const ALIASES: Record<string, string[]> = {
  name: ["name", "full name", "candidate name", "intern name"],
  branch: ["branch", "department/branch", "stream"],
  email: ["email", "email id", "mail", "gmail", "email address"],
  phone: ["phone", "phone no", "ph.no", "mobile", "phone number", "contact"],
  department: ["department", "dept"],
  months: ["duration", "duration (months)", "months"],
  startDate: ["start date", "starting date", "start"],
  endDate: ["end date", "ending date", "end"],
  location: ["location", "work location"],
  reportingTo: ["reporting to", "reporting"],
  position: ["position", "role"],
  support: ["support", "benefit", "stipend or accommodation", "stipend/accommodation", "accommodation/stipend"],
  stipend: ["stipend", "stipend amount"],
};

export function parseCandidatesFromExcel(buffer: Buffer): OfferCandidateInput[] {
  const wb = XLSX.read(buffer, { type: "buffer", cellDates: true });
  const sheetName = wb.SheetNames[0];
  if (!sheetName) throw new Error("Excel workbook is empty.");
  const ws = wb.Sheets[sheetName];
  const rows = XLSX.utils.sheet_to_json<unknown[]>(ws, { header: 1, defval: "" });
  if (!rows || rows.length < 2) {
    throw new Error("Excel file has no candidate rows.");
  }

  const head = (rows[0] || []).map((h) => String(h || "").trim().toLowerCase());
  const colIndex: Record<string, number> = {};

  for (const [key, aliasList] of Object.entries(ALIASES)) {
    const idx = head.findIndex((h) => aliasList.includes(h));
    if (idx !== -1) colIndex[key] = idx;
  }

  if (colIndex.name === undefined) {
    throw new Error("Excel needs a 'Name' column in the first row.");
  }

  const people: OfferCandidateInput[] = [];
  for (let rIdx = 1; rIdx < rows.length; rIdx++) {
    const row = rows[rIdx] || [];
    const rawName = String(row[colIndex.name] ?? "").trim();
    if (!rawName) continue;

    const pick = (k: string): string =>
      colIndex[k] !== undefined ? String(row[colIndex[k]] ?? "").trim() : "";

    const rawMonths = colIndex.months !== undefined ? Number(row[colIndex.months]) : NaN;
    const startParsed = colIndex.startDate !== undefined ? parseDateValue(row[colIndex.startDate]) : null;
    const endParsed = colIndex.endDate !== undefined ? parseDateValue(row[colIndex.endDate]) : null;

    const rawSupport = pick("support").toLowerCase();
    const rawStipend = pick("stipend");
    let supportType: OfferSupportType | undefined;
    if (rawSupport.includes("accom")) {
      supportType = "accommodation";
    } else if (rawSupport.includes("stipend") || rawStipend) {
      supportType = "stipend";
    } else if (rawSupport.includes("none") || rawSupport.includes("unpaid")) {
      supportType = "none";
    }

    people.push({
      name: rawName,
      branch: pick("branch"),
      email: pick("email"),
      phone: pick("phone"),
      department: pick("department"),
      position: pick("position"),
      location: pick("location"),
      reportingTo: pick("reportingTo"),
      supportType,
      stipendAmount: rawStipend || undefined,
      months: !isNaN(rawMonths) && rawMonths > 0 ? Math.round(rawMonths) : undefined,
      startDate: startParsed ? startParsed.toISOString().slice(0, 10) : undefined,
      endDate: endParsed ? endParsed.toISOString().slice(0, 10) : undefined,
    });
  }

  return people;
}

export function buildTemplateWorkbookBuffer(): Buffer {
  const rows = [
    ["Name", "Branch", "Email", "Phone", "Department", "Duration", "Start Date", "Support", "Stipend"],
    ["Aarav Sharma", "CSE", "aarav.sharma@example.com", "+91 9876543210", "AI Developer Engineer", 3, "2026-12-23", "Accommodation", ""],
    ["Priya Reddy", "ECE", "priya.reddy@example.com", "+91 9123456789", "Embedded Hardware", 3, "2026-12-23", "Stipend", "Rs. 10,000 / month"],
  ];
  const ws = XLSX.utils.aoa_to_sheet(rows);
  ws["!cols"] = [
    { wch: 22 },
    { wch: 12 },
    { wch: 28 },
    { wch: 16 },
    { wch: 24 },
    { wch: 10 },
    { wch: 14 },
    { wch: 16 },
    { wch: 20 },
  ];
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Employees");
  return XLSX.write(wb, { type: "buffer", bookType: "xlsx" }) as Buffer;
}

function wrapText(text: string, font: PDFFont, size: number, maxWidth: number): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = "";
  for (const w of words) {
    const candidate = current ? `${current} ${w}` : w;
    if (font.widthOfTextAtSize(candidate, size) <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = w;
    }
  }
  if (current) lines.push(current);
  return lines;
}

export async function generateOfferLetterPdf(
  person: OfferCandidateInput,
  common: OfferCommonInput
): Promise<Uint8Array> {
  const W = 595.276;
  const H = 841.89;
  const DARK = rgb(0.1255, 0.1451, 0.2118);
  const PURPLE = rgb(0.3961, 0.1882, 0.8314);
  const GREY = rgb(0.3843, 0.4078, 0.4745);
  const LINE = rgb(0.8667, 0.8510, 0.9098);
  const TINT = rgb(0.9608, 0.9451, 1);

  const name = person.name.trim().replace(/\s+/g, " ").toUpperCase();
  const nameParts = name.split(" ");
  const firstNameRaw = nameParts.length > 1 ? nameParts.slice(1).join(" ") : nameParts[0];
  const firstName = firstNameRaw
    .toLowerCase()
    .replace(/\b\w/g, (c) => c.toUpperCase());

  const months = Number(person.months || common.months || 3);
  const durWord = WORDS[months] || String(months);
  const durText = `${months} Month${months !== 1 ? "s" : ""}`;

  const start = parseDateValue(person.startDate || common.startDate);
  if (!start) {
    throw new Error(`Start date is missing for ${name}`);
  }
  const end = parseDateValue(person.endDate || common.endDate) || addMonths(start, months);
  const letterDate = parseDateValue(person.letterDate || common.letterDate) || new Date();

  const department = (person.department || common.department || OFFER_DEFAULTS.department).trim();
  const position = (person.position || common.position || OFFER_DEFAULTS.position).trim();
  const location = (person.location || common.location || OFFER_DEFAULTS.location).trim();
  const reportingTo = (person.reportingTo || common.reportingTo || OFFER_DEFAULTS.reportingTo).trim();
  const internshipType = (common.internshipType || OFFER_DEFAULTS.internshipType).trim();
  const supportType: OfferSupportType = person.supportType || common.supportType || "none";
  const stipendAmount = (person.stipendAmount || common.stipendAmount || "").trim();

  const supportDetailText =
    supportType === "accommodation"
      ? "Accommodation Provided (No Stipend)"
      : supportType === "stipend"
      ? stipendAmount
        ? `Stipend: ${stipendAmount} (No Accommodation)`
        : "Stipend Provided (No Accommodation)"
      : "Unpaid / No Accommodation or Stipend";

  const supportNoteLine =
    supportType === "accommodation"
      ? "Accommodation will be provided by the company during this internship; no monthly stipend is applicable."
      : supportType === "stipend"
      ? stipendAmount
        ? `A stipend of ${stipendAmount} will be provided during this internship; company accommodation is not provided.`
        : "A stipend will be provided during this internship; company accommodation is not provided."
      : "Practical training and work guidance will be provided during the internship.";

  const doc = await PDFDocument.create();
  doc.setTitle(`Internship Offer Letter - ${name}`);

  const fontReg = await doc.embedFont(StandardFonts.Helvetica);
  const fontBold = await doc.embedFont(StandardFonts.HelveticaBold);

  let logoImg: PDFImage | null = null;
  try {
    const logoPath = path.resolve(process.cwd(), "public", "offer-letter-logo.png");
    if (fs.existsSync(logoPath)) {
      const logoBytes = fs.readFileSync(logoPath);
      logoImg = await doc.embedPng(logoBytes);
    }
  } catch {}

  const pages: PDFPage[] = [];
  let page!: PDFPage;
  let yTop = 0; // distance from top edge

  const drawText = (
    x: number,
    top: number,
    str: string,
    size = 9,
    bold = false,
    color = DARK,
    right = false
  ) => {
    const f = bold ? fontBold : fontReg;
    const drawX = right ? x - f.widthOfTextAtSize(str, size) : x;
    page.drawText(str, {
      x: drawX,
      y: H - top - size * 0.85,
      size,
      font: f,
      color,
    });
  };

  const drawLine = (x0: number, top: number, x1: number, color = LINE, thickness = 0.6) => {
    page.drawLine({
      start: { x: x0, y: H - top },
      end: { x: x1, y: H - top },
      thickness,
      color,
    });
  };

  const measurePara = (str: string, maxW = 494, size = 8.6, lead = 11.8): number => {
    const lines = wrapText(str, fontReg, size, maxW);
    return Math.max(1, lines.length) * lead;
  };

  const drawPara = (
    top: number,
    str: string,
    x = 51.4,
    maxW = 494,
    size = 8.6,
    lead = 11.8
  ): number => {
    const lines = wrapText(str, fontReg, size, maxW);
    lines.forEach((ln, idx) => {
      drawText(x, top + idx * lead, ln, size, false, DARK);
    });
    return Math.max(1, lines.length) * lead;
  };

  const newPage = () => {
    page = doc.addPage([W, H]);
    pages.push(page);
    if (logoImg) {
      page.drawImage(logoImg, {
        x: 45.354,
        y: H - 31.18 - 42.52,
        width: 136.063,
        height: 42.52,
      });
    } else {
      drawText(45.4, 42, OFFER_COMPANY.name, 16, true, PURPLE);
    }

    if (pages.length === 1) {
      drawText(549.9, 50.3, `Date: ${formatDateLong(letterDate)}`, 8, false, GREY, true);
    } else {
      drawText(549.9, 50.3, `Internship Offer Letter  |  Page ${pages.length}`, 8, false, GREY, true);
    }

    drawLine(45.4, 82.2, 549.9, PURPLE, 1.4);
    drawLine(45.4, 796.5, 549.9, LINE, 0.6);
    drawText(
      45.4,
      805.2,
      `${OFFER_COMPANY.name}  |  ${OFFER_COMPANY.email}  |  ${OFFER_COMPANY.website}  |  ${OFFER_COMPANY.phone}`,
      7,
      false,
      GREY
    );
    yTop = 104.2;
  };

  const need = (h: number) => {
    if (yTop + h > 775) {
      newPage();
    }
  };

  const heading = (s: string, firstAfter = 0) => {
    need(40);
    yTop += firstAfter;
    drawText(51.4, yTop, s, 10, true, PURPLE);
    yTop += 16;
  };

  const clause = (title: string, body: string) => {
    const h = measurePara(body, 494, 8.6, 11.8);
    need(12 + h + 6);
    drawText(51.4, yTop, title, 9, true, DARK);
    drawPara(yTop + 12, body, 51.4, 494, 8.6, 11.8);
    yTop += 12 + h + 5;
  };

  const notice = (label: string, bodyLines: string[]) => {
    const bodyText = bodyLines.join(" ");
    const wrapped = wrapText(bodyText, fontReg, 8.5, 436);
    const h = 18 + (label ? 14 : 0) + wrapped.length * 12;
    need(h);
    page.drawRectangle({
      x: 69.4,
      y: H - yTop - h,
      width: 456.4,
      height: h,
      color: TINT,
    });
    let innerY = yTop + 9;
    if (label) {
      drawText(79.4, innerY, label, 8.5, true, DARK);
      innerY += 14;
    }
    wrapped.forEach((ln) => {
      drawText(79.4, innerY, ln, 8.5, false, DARK);
      innerY += 12;
    });
    yTop += h + 6;
  };

  // Build document
  newPage();
  yTop = 104;
  drawText(51.4, yTop, "INTERNSHIP OFFER LETTER", 17, true, DARK);
  yTop = 134;
  drawText(51.4, yTop, "To,", 9, false, DARK);
  yTop += 13;
  drawText(51.4, yTop, name, 9, true, DARK);
  if (person.branch) {
    yTop += 13;
    drawText(51.4, yTop, `Branch: ${person.branch}`, 9, false, DARK);
  }
  if (person.email) {
    yTop += 13;
    drawText(51.4, yTop, `Email: ${person.email}`, 9, false, DARK);
  }
  if (person.phone) {
    yTop += 13;
    drawText(51.4, yTop, `Phone: ${person.phone}`, 9, false, DARK);
  }

  yTop += 20;
  drawText(51.4, yTop, `Dear ${firstName},`, 9, true, DARK);
  yTop += 18;
  yTop +=
    drawPara(
      yTop,
      `We are pleased to offer you an internship opportunity at ${OFFER_COMPANY.name} for the position of ${position} in the ${department} department. This letter confirms your selection and outlines the key details and conditions of your ${durWord}-month internship with us.`
    ) + 6;

  heading("1. INTERNSHIP DETAILS", 6);
  yTop += 2;
  const details: [string, string][] = [
    ["Position", position],
    ["Department", department],
    ["Internship Type", internshipType],
    ["Stipend / Accomm.", supportDetailText],
    ["Duration", durText],
    ["Work Location", location],
    ["Reporting To", reportingTo],
    ["Start Date", formatDateLong(start)],
    ["End Date", formatDateLong(end)],
  ];
  for (const [k, v] of details) {
    drawText(75.4, yTop, k, 9, true, DARK);
    drawText(232, yTop, ":", 9, false, DARK);
    drawText(250, yTop, v, 9.5, false, DARK);
    drawLine(69.4, yTop + 12.4, 525.9, LINE, 0.6);
    yTop += 17.5;
  }

  heading("2. TERMS AND CONDITIONS", 4);
  const terms: [string, string][] = [
    [
      "2.1 Training and Onboarding",
      `You will receive an initial orientation and practical training relevant to your assigned role. Training, task allocation and guidance will take place during the ${durWord}-month internship.`,
    ],
    [
      "2.2 Attendance and Work Responsibilities",
      "You are expected to attend regularly, complete assigned tasks responsibly and follow the schedule and instructions communicated by your reporting supervisor.",
    ],
    [
      "2.3 Performance and Feedback",
      "Your progress may be reviewed periodically. Feedback will be provided to support your learning, skill development and completion of assigned work.",
    ],
    [
      "2.4 Code of Conduct",
      `You must maintain professionalism, integrity and respectful conduct, and comply with ${OFFER_COMPANY.name}'s workplace policies and procedures.`,
    ],
    [
      "2.5 Confidentiality",
      "You must keep confidential all non-public company, client, project, business and technical information accessed during the internship. This responsibility continues after the internship ends.",
    ],
    [
      "2.6 Intellectual Property",
      "Work products and materials created as part of assigned internship tasks will be handled in accordance with the company's applicable policies and written agreements.",
    ],
    [
      "2.7 Leave and Absence",
      "Any planned leave or absence must be communicated to and approved by your reporting supervisor in advance, except in emergencies.",
    ],
    [
      "2.8 Early Termination",
      `Either you or ${OFFER_COMPANY.name} may end the internship by providing written notice. ${OFFER_COMPANY.name} may end the internship earlier in case of serious misconduct, breach of confidentiality or policy, or repeated failure to meet reasonable internship responsibilities.`,
    ],
    [
      "2.9 Company Property",
      "Any company property, access credentials, documents or equipment provided to you must be used responsibly and returned when requested or when the internship ends.",
    ],
  ];
  for (const [t, b] of terms) {
    clause(t, b);
  }

  heading("3. GENERAL", 5);
  need(60);
  yTop +=
    drawPara(
      yTop,
      "This offer is subject to verification of the information and documents you provide, where applicable. Any material misrepresentation or failure to comply with the terms stated in this letter may result in withdrawal of the offer or termination of the internship."
    ) + 6;

  heading("4. SALES TARGET AND LOCKED AMOUNT", 5);
  need(60);
  yTop +=
    drawPara(
      yTop,
      "Employees must achieve their assigned sales targets to qualify for the release of the locked amount. If the assigned sales target is not achieved, the locked amount will remain on hold and will not be credited until the required target is fulfilled, subject to applicable laws and the agreed compensation terms."
    ) + 8;

  notice("IMPORTANT", [
    `Please read this letter and its terms carefully. Sign the acceptance section and return a copy to the HR team to confirm your acceptance. HR Contact: ${OFFER_COMPANY.email} | Website: ${OFFER_COMPANY.website} | Phone: ${OFFER_COMPANY.phone}`,
  ]);

  need(330);
  yTop += 10;
  heading("5. ACKNOWLEDGEMENT & ACCEPTANCE");
  yTop +=
    drawPara(
      yTop,
      "Please read this internship offer letter carefully along with all the terms and conditions stated herein. If you accept this offer and agree to follow the internship conditions, please sign and return a copy of this letter to indicate your acceptance."
    ) + 8;

  notice("PLEASE NOTE", [
    `This is a ${durWord}-month internship. ${supportNoteLine}`,
  ]);

  yTop += 10;
  drawText(
    51.4,
    yTop,
    `We look forward to welcoming you to ${OFFER_COMPANY.name} and wish you a productive and valuable learning experience.`,
    9,
    false,
    DARK
  );
  yTop += 16;
  drawText(51.4, yTop, "Warm regards,", 9, false, DARK);
  yTop += 12;
  drawText(51.4, yTop, `For ${OFFER_COMPANY.name}`, 9, true, PURPLE);
  yTop += 40;
  drawText(51.4, yTop, "_".repeat(31), 9, false, DARK);
  yTop += 12;
  drawText(51.4, yTop, OFFER_COMPANY.signatoryName, 9, true, DARK);
  yTop += 12;
  drawText(51.4, yTop, OFFER_COMPANY.signatoryTitle, 9, false, DARK);

  yTop += 26;
  const titleStr = "ACCEPTANCE DECLARATION";
  const titleW = fontBold.widthOfTextAtSize(titleStr, 10);
  drawText((W - titleW) / 2, yTop, titleStr, 10, true, PURPLE);
  yTop += 20;

  yTop +=
    drawPara(
      yTop,
      `I have read and understood the terms and conditions of this internship offer letter. I accept the internship position and agree to abide by the policies and procedures of ${OFFER_COMPANY.name}.`
    ) + 12;

  for (const [k, v] of [
    ["Name", name],
    ["Signature", "_".repeat(40)],
    ["Date", "_".repeat(40)],
    ["Place", "_".repeat(40)],
  ] as [string, string][]) {
    drawText(73.4, yTop, k, 9, false, DARK);
    drawText(155, yTop, ":", 9, false, DARK);
    drawText(166, yTop, v, 9, false, DARK);
    drawLine(166, yTop + 17, 525.9, LINE, 0.6);
    yTop += 26;
  }

  return doc.save();
}
