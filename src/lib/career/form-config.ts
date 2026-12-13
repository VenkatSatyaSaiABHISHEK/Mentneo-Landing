import fs from "fs";
import path from "path";
import os from "os";

export interface FormFieldConfig {
  id: string;
  label: string;
  type: "text" | "email" | "tel" | "textarea" | "select" | "number" | "url" | "file";
  placeholder?: string;
  step: number; // 1: Personal, 2: Academic, 3: Position, 4: Skills, 5: Relocation, 6: Custom, 7: Resume
  enabled: boolean;
  required: boolean; // "Importance: Cannot go to next step without filling"
  options?: string[];
  isCustom?: boolean;
  helpText?: string;
}

export interface FormBin {
  id: string;
  name: string;
  description: string;
  targetRole: string;
  connectedDepartments?: string[];
  status: "active" | "archived" | "closed";
  createdAt: string;
  applicationCount?: number;
}

export interface RoleFormSettings {
  isOpen: boolean;
  roleId: string;
  roleTitle: string;
  department?: string;
  badge?: string;
  categoryTag?: string;
  eligibleBranches?: string[];
  skills?: string[];
  requirements?: string[];
  location?: string;
  headline: string;
  description: string;
  targetBinId: string;
  closedMessage: string;
  isCustomRole?: boolean;
  fields: FormFieldConfig[];
}

export interface CareerFormSettings {
  globalOpen: boolean;
  activeBinId: string;
  bins: FormBin[];
  btech: RoleFormSettings;
  mba: RoleFormSettings;
  roles: RoleFormSettings[];
  updatedAt: string;
}

export const DEFAULT_BINS: FormBin[] = [
  {
    id: "bin-1",
    name: "KIET Group of Institutions (Nov 2026 Archive)",
    description: "Historical registry containing all 566 candidate submissions from KIET campus drive.",
    targetRole: "all",
    status: "archived",
    createdAt: "2026-11-10T00:00:00.000Z",
  },
];

export const DEFAULT_BTECH_FIELDS: FormFieldConfig[] = [
  // Step 1: Personal
  { id: "fullName", label: "Full Legal Name", type: "text", placeholder: "e.g. John Doe", step: 1, enabled: true, required: true },
  { id: "email", label: "Email Address", type: "email", placeholder: "e.g. john@university.edu", step: 1, enabled: true, required: true },
  { id: "mobile", label: "Mobile Number", type: "tel", placeholder: "e.g. +91 98765 43210", step: 1, enabled: true, required: true },
  { id: "collegeRollNumber", label: "College Roll / Registration Number", type: "text", placeholder: "e.g. 21B01A0501", step: 1, enabled: true, required: true },
  
  // Step 2: Academics
  { id: "collegeName", label: "College / University Name", type: "text", placeholder: "Enter your college name", step: 2, enabled: true, required: true },
  { id: "branch", label: "Engineering Branch / Specialization", type: "text", placeholder: "e.g. Computer Science (AI & ML)", step: 2, enabled: true, required: true },
  { id: "currentCgpa", label: "Current CGPA (or Percentage)", type: "text", placeholder: "e.g. 8.85 / 10", step: 2, enabled: true, required: true },
  { id: "graduationYear", label: "Graduation Year", type: "select", step: 2, enabled: true, required: true, options: ["2025", "2026", "2027"] },
  
  // Step 3: Position Track
  { id: "positions", label: "Target Position Track", type: "select", step: 3, enabled: true, required: true, options: ["Machine Learning Engineer"] },
  
  // Step 4: Technical Skills
  { id: "technicalSkills", label: "Core Technical Skills & Frameworks", type: "textarea", placeholder: "e.g. Python, PyTorch, Transformers, LLM Fine-Tuning, TensorRT, Vector Databases", step: 4, enabled: true, required: true },
  { id: "githubUrl", label: "GitHub Profile URL", type: "url", placeholder: "https://github.com/yourhandle", step: 4, enabled: true, required: false },
  { id: "linkedinUrl", label: "LinkedIn Profile URL", type: "url", placeholder: "https://linkedin.com/in/yourprofile", step: 4, enabled: true, required: false },
  
  // Step 5: Relocation
  { id: "relocationWillingness", label: "Are you willing to work in-person at Mentneo Labs, Hyderabad?", type: "select", step: 5, enabled: true, required: true, options: ["Yes", "No"] },
  
  // Step 7: Resume Upload
  { id: "resume", label: "Curriculum Vitae / Resume (PDF)", type: "file", helpText: "Upload PDF up to 4 MB", step: 7, enabled: true, required: true },
];

export const DEFAULT_MBA_FIELDS: FormFieldConfig[] = [
  // Step 1: Personal
  { id: "fullName", label: "Full Legal Name", type: "text", placeholder: "e.g. Jane Smith", step: 1, enabled: true, required: true },
  { id: "email", label: "Email Address", type: "email", placeholder: "e.g. jane@businessschool.edu", step: 1, enabled: true, required: true },
  { id: "mobile", label: "Mobile Number", type: "tel", placeholder: "e.g. +91 98765 43210", step: 1, enabled: true, required: true },
  { id: "collegeName", label: "Business School / University Name", type: "text", placeholder: "e.g. Indian Institute of Management", step: 1, enabled: true, required: true },
  { id: "collegeRollNumber", label: "Roll / Student Registration Number", type: "text", placeholder: "e.g. MBA-2026-042", step: 1, enabled: true, required: true },
  
  // Step 2: Academics
  { id: "mbaSpecialization", label: "MBA Specialization", type: "select", step: 2, enabled: true, required: true, options: ["Marketing", "Finance", "Human Resources (HR)", "Business Analytics", "Operations", "General Management", "Other"] },
  { id: "currentCgpa", label: "Current CGPA (or Percentage)", type: "text", placeholder: "e.g. 8.5 / 10", step: 2, enabled: true, required: true },
  { id: "graduationYear", label: "Graduation Year", type: "select", step: 2, enabled: true, required: true, options: ["2025", "2026", "2027"] },
  
  // Step 3: Position Track
  { id: "positions", label: "Target Position Track", type: "select", step: 3, enabled: true, required: true, options: ["Management & Business Operations"] },
  
  // Step 4: Skills & Experience
  { id: "skillsStrengths", label: "Key Strengths & Commercial Acumen", type: "textarea", placeholder: "e.g. Enterprise Partnerships, Growth Operations, B2B Deal Negotiations, Strategic Market Analysis", step: 4, enabled: true, required: true },
  { id: "previousExperience", label: "Prior Experience / Internship Details", type: "textarea", placeholder: "Briefly outline any past leadership, internships, or corporate engagements.", step: 4, enabled: true, required: false },
  { id: "linkedinUrl", label: "LinkedIn Profile URL", type: "url", placeholder: "https://linkedin.com/in/yourprofile", step: 4, enabled: true, required: false },
  
  // Step 5: Relocation
  { id: "relocationWillingness", label: "Are you willing to work in-person at Mentneo Labs, Hyderabad?", type: "select", step: 5, enabled: true, required: true, options: ["Yes", "No"] },
  
  // Step 7: Resume Upload
  { id: "resume", label: "Curriculum Vitae / Resume (PDF)", type: "file", helpText: "Upload PDF up to 4 MB", step: 7, enabled: true, required: true },
];

export function createDefaultFieldsForRole(
  roleTitle: string,
  eligibleBranches: string[] = ["CSE", "AI & DS", "IT", "ECE", "EEE"]
): FormFieldConfig[] {
  return [
    { id: "fullName", label: "Full Legal Name", type: "text", placeholder: "e.g. John Doe", step: 1, enabled: true, required: true },
    { id: "email", label: "Email Address", type: "email", placeholder: "e.g. john@university.edu", step: 1, enabled: true, required: true },
    { id: "mobile", label: "Mobile Number", type: "tel", placeholder: "e.g. +91 98765 43210", step: 1, enabled: true, required: true },
    { id: "collegeRollNumber", label: "College Roll / Registration Number", type: "text", placeholder: "e.g. 21B01A0501", step: 1, enabled: true, required: true },

    { id: "collegeName", label: "College / University Name", type: "text", placeholder: "Enter your college name", step: 2, enabled: true, required: true },
    {
      id: "branch",
      label: "Branch / Specialization",
      type: eligibleBranches.length > 0 ? "select" : "text",
      placeholder: "e.g. CSE",
      step: 2,
      enabled: true,
      required: true,
      options: eligibleBranches.length > 0 ? eligibleBranches : undefined,
    },
    { id: "currentCgpa", label: "Current CGPA (or Percentage)", type: "text", placeholder: "e.g. 8.50 / 10", step: 2, enabled: true, required: true },
    { id: "graduationYear", label: "Graduation Year", type: "select", step: 2, enabled: true, required: true, options: ["2025", "2026", "2027"] },

    { id: "positions", label: "Target Position Track", type: "select", step: 3, enabled: false, required: false, options: [roleTitle] },

    { id: "technicalSkills", label: "Core Skills & Domain Experience", type: "textarea", placeholder: "Describe your relevant technical or domain skills, projects, and tools.", step: 4, enabled: true, required: true },
    { id: "githubUrl", label: "GitHub / Portfolio URL", type: "url", placeholder: "https://github.com/yourhandle", step: 4, enabled: true, required: false },
    { id: "linkedinUrl", label: "LinkedIn Profile URL", type: "url", placeholder: "https://linkedin.com/in/yourprofile", step: 4, enabled: true, required: false },

    { id: "relocationWillingness", label: "Are you willing to work in-person at Mentneo Labs, Hyderabad?", type: "select", step: 5, enabled: true, required: true, options: ["Yes", "No"] },

    { id: "resume", label: "Curriculum Vitae / Resume (PDF)", type: "file", helpText: "Upload PDF up to 4 MB", step: 7, enabled: true, required: true },
  ];
}

export const DEFAULT_FOUR_CAREER_ROLES: RoleFormSettings[] = [
  {
    isOpen: true,
    roleId: "saadhyam-development",
    roleTitle: "Saadhyam Development",
    department: "Saadhyam Development",
    badge: "B.Tech",
    categoryTag: "Developer",
    eligibleBranches: ["CSE", "AI & DS", "IT"],
    skills: ["TypeScript", "Next.js", "Python", "AI Agents", "LLMs", "REST & WebSockets", "Distributed Systems"],
    requirements: [
      "B.Tech / B.E Students Only",
      "Full-time in-person role at Mentneo Labs, Hyderabad",
    ],
    location: "Hyderabad",
    headline: "Developer · Saadhyam AI Workforce Platform",
    description: "Build core platform engineering, autonomous agent workflows, and real-time voice/text systems for Saadhyam.",
    targetBinId: "",
    closedMessage: "Applications for Saadhyam Development are currently closed.",
    fields: createDefaultFieldsForRole("Saadhyam Development", ["CSE", "AI & DS", "IT"]),
  },
  {
    isOpen: true,
    roleId: "saadhyam-sales",
    roleTitle: "Saadhyam Sales",
    department: "Saadhyam Sales",
    badge: "B.Tech",
    categoryTag: "Sales",
    eligibleBranches: ["CSE", "ECE", "EEE"],
    skills: ["Enterprise Sales", "Solution Consulting", "B2B Outreach", "Client Demos", "CRM Pipeline", "GTM Strategy"],
    requirements: [
      "B.Tech / B.E Students Only",
      "Full-time in-person role at Mentneo Labs, Hyderabad",
    ],
    location: "Hyderabad",
    headline: "Sales · Enterprise AI Solutions & Partnerships",
    description: "Drive enterprise adoption, technical product demonstrations, and strategic B2B partnerships for Saadhyam AI Humans.",
    targetBinId: "",
    closedMessage: "Applications for Saadhyam Sales are currently closed.",
    fields: createDefaultFieldsForRole("Saadhyam Sales", ["CSE", "ECE", "EEE"]),
  },
  {
    isOpen: true,
    roleId: "gahana-hardware",
    roleTitle: "GAHANA Hardware",
    department: "GAHANA Hardware",
    badge: "B.Tech",
    categoryTag: "Hardware",
    eligibleBranches: ["ECE", "EEE"],
    skills: ["VLSI", "PCB Design", "FPGA / RTL", "Embedded Hardware", "Signal Integrity", "Power Electronics"],
    requirements: [
      "B.Tech / B.E Students Only",
      "Full-time in-person role at Mentneo Labs, Hyderabad",
    ],
    location: "Hyderabad",
    headline: "Hardware · GAHANA Silicon & Smart Devices",
    description: "Architect next-generation hardware boards, sensor interfaces, and edge compute modules for GAHANA hardware systems.",
    targetBinId: "",
    closedMessage: "Applications for GAHANA Hardware are currently closed.",
    fields: createDefaultFieldsForRole("GAHANA Hardware", ["ECE", "EEE"]),
  },
  {
    isOpen: true,
    roleId: "gahana-iot-software",
    roleTitle: "GAHANA IoT Software",
    department: "GAHANA IoT Software",
    badge: "B.Tech",
    categoryTag: "Software Developer",
    eligibleBranches: ["CSE", "ECE", "EEE"],
    skills: ["Embedded C/C++", "RTOS", "MQTT / BLE", "Edge Telemetry", "Linux Kernel", "Cloud IoT APIs"],
    requirements: [
      "B.Tech / B.E Students Only",
      "Full-time in-person role at Mentneo Labs, Hyderabad",
    ],
    location: "Hyderabad",
    headline: "Software Developer · GAHANA IoT & Firmware",
    description: "Develop low-latency firmware, device telemetry pipelines, and edge-to-cloud IoT software for GAHANA connected hardware.",
    targetBinId: "",
    closedMessage: "Applications for GAHANA IoT Software are currently closed.",
    fields: createDefaultFieldsForRole("GAHANA IoT Software", ["CSE", "ECE", "EEE"]),
  },
];

const DEFAULT_BTECH_ROLE: RoleFormSettings = {
  isOpen: false,
  roleId: "btech",
  roleTitle: "Machine Learning Engineer",
  department: "B.Tech ML Engineering",
  badge: "B.Tech",
  categoryTag: "Machine Learning",
  eligibleBranches: ["CSE", "AI & ML", "Data Science", "ECE"],
  skills: ["Python", "PyTorch", "Transformers", "LLM Fine-Tuning", "Vector Databases", "TensorRT", "CUDA", "Model Quantization"],
  requirements: [
    "Graduating B.Tech / B.E (CSE, AI/ML, Data Science, ECE & allied)",
    "Full-time in-person role at Mentneo Labs, Hyderabad",
  ],
  location: "Hyderabad",
  headline: "Core AI & Foundation Model Architecture",
  description: "Work on Mentneo's proprietary foundation models, neural inference pipelines, and agentic reasoning systems.",
  targetBinId: "bin-1",
  closedMessage: "Applications for the B.Tech Machine Learning cohort are currently closed.",
  fields: DEFAULT_BTECH_FIELDS,
};

const DEFAULT_MBA_ROLE: RoleFormSettings = {
  isOpen: false,
  roleId: "mba",
  roleTitle: "Management & Business Operations",
  department: "MBA Commercial",
  badge: "MBA",
  categoryTag: "Management & Growth",
  eligibleBranches: ["Marketing", "Strategy", "Operations", "General Management"],
  skills: ["Enterprise Strategy", "Corporate Partnerships", "Growth Operations", "B2B Commercials", "Market Intelligence", "Client Engagements", "Business Analytics"],
  requirements: [
    "Graduating MBA / PGDM (Marketing, Strategy, Operations, General Mgmt)",
    "Full-time in-person role at Mentneo Labs, Hyderabad",
  ],
  location: "Hyderabad",
  headline: "Enterprise Strategy & GTM Scaling",
  description: "Lead commercial expansion, enterprise partnerships, and operational scale for sovereign artificial intelligence.",
  targetBinId: "bin-1",
  closedMessage: "Applications for the MBA Commercial cohort are currently closed.",
  fields: DEFAULT_MBA_FIELDS,
};

export const DEFAULT_FORM_SETTINGS: CareerFormSettings = {
  globalOpen: true,
  activeBinId: "bin-1",
  bins: DEFAULT_BINS,
  btech: DEFAULT_BTECH_ROLE,
  mba: DEFAULT_MBA_ROLE,
  roles: [DEFAULT_BTECH_ROLE, DEFAULT_MBA_ROLE, ...DEFAULT_FOUR_CAREER_ROLES],
  updatedAt: new Date().toISOString(),
};

/**
 * Normalizes loaded settings so legacy configs (with only btech/mba) automatically
 * include the unified `roles` array and the 4 department career paths.
 */
export function normalizeCareerFormSettings(raw: Partial<CareerFormSettings> | null | undefined): CareerFormSettings {
  if (!raw) return DEFAULT_FORM_SETTINGS;

  const btech = { ...DEFAULT_BTECH_ROLE, ...(raw.btech || {}) };
  const mba = { ...DEFAULT_MBA_ROLE, ...(raw.mba || {}) };

  const roles: RoleFormSettings[] = Array.isArray(raw.roles) && raw.roles.length > 0
    ? raw.roles.map((r) => ({ ...r }))
    : [btech, mba];

  // Ensure btech & mba are synced in roles
  const hasRole = (id: string) => roles.some((r) => r.roleId === id);
  if (!hasRole("btech")) roles.unshift(btech);
  if (!hasRole("mba")) roles.splice(1, 0, mba);

  // Ensure the 4 core career paths exist if not yet present
  for (const defRole of DEFAULT_FOUR_CAREER_ROLES) {
    if (!hasRole(defRole.roleId)) {
      roles.push({ ...defRole, targetBinId: raw.activeBinId || defRole.targetBinId });
    }
  }

  // Migrate legacy KIET placeholder & 2024-2028 default graduation year options
  const cleanRoles = roles.map((r) => ({
    ...r,
    targetBinId: r.targetBinId || raw.activeBinId || DEFAULT_FORM_SETTINGS.activeBinId,
    fields: (r.fields || []).map((f) => {
      if (f.id === "collegeName" && f.placeholder === "e.g. KIET Group of Institutions") {
        return { ...f, placeholder: "Enter your college name" };
      }
      if (
        f.id === "graduationYear" &&
        Array.isArray(f.options) &&
        f.options.join(",") === "2024,2025,2026,2027,2028"
      ) {
        return { ...f, options: ["2025", "2026", "2027"] };
      }
      if (
        f.id === "positions" &&
        r.roleId !== "btech" &&
        r.roleId !== "mba" &&
        (!f.options || f.options.length <= 1)
      ) {
        return { ...f, enabled: false, required: false };
      }
      return f;
    }),
  }));

  const syncedBtech = cleanRoles.find((r) => r.roleId === "btech") || btech;
  const syncedMba = cleanRoles.find((r) => r.roleId === "mba") || mba;

  return {
    globalOpen: raw.globalOpen !== undefined ? Boolean(raw.globalOpen) : true,
    activeBinId: raw.activeBinId || DEFAULT_FORM_SETTINGS.activeBinId,
    bins: Array.isArray(raw.bins) && raw.bins.length > 0 ? raw.bins : DEFAULT_BINS,
    btech: syncedBtech,
    mba: syncedMba,
    roles: cleanRoles,
    updatedAt: raw.updatedAt || new Date().toISOString(),
  };
}

// In-memory cache disabled (TTL = 0) so page refreshes always read authoritative R2 / disk state
let cachedSettings: CareerFormSettings | null = null;
let lastCacheTime = 0;
const CACHE_TTL_MS = 0;

function getR2Config() {
  const accountId = process.env.CLOUDFLARE_ACCOUNT_ID || "ed3a5cbf8b0f0c0a98daaca79840d0f9";
  const apiToken = process.env.CLOUDFLARE_API_TOKEN;
  const bucket = process.env.CLOUDFLARE_R2_BUCKET_NAME || "smartcitylab";
  return { accountId, apiToken, bucket };
}

function getSafeSettingsPath(): string {
  const isServerless =
    process.env.VERCEL === "1" ||
    !!process.env.AWS_LAMBDA_FUNCTION_NAME ||
    process.cwd().startsWith("/var/task");

  if (isServerless) {
    const tmpDataDir = path.join(os.tmpdir() || "/tmp", "mentneo_db");
    try {
      if (!fs.existsSync(tmpDataDir)) fs.mkdirSync(tmpDataDir, { recursive: true });
      return path.join(tmpDataDir, "career_form_settings.json");
    } catch {
      return path.join(os.tmpdir() || "/tmp", "career_form_settings.json");
    }
  }

  try {
    const dataDir = path.resolve(process.cwd(), "data");
    if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });
    return path.join(dataDir, "career_form_settings.json");
  } catch {
    return path.join(os.tmpdir() || "/tmp", "career_form_settings.json");
  }
}

/**
 * Loads career form settings from Cloudflare R2, falling back to local file and defaults.
 */
export async function getCareerFormSettings(): Promise<CareerFormSettings> {
  const now = Date.now();
  if (cachedSettings && now - lastCacheTime < CACHE_TTL_MS) {
    return cachedSettings;
  }

  // 1. Try Cloudflare R2
  const { accountId, apiToken, bucket } = getR2Config();
  if (accountId && apiToken && bucket) {
    try {
      const endpoint = `https://api.cloudflare.com/client/v4/accounts/${accountId}/r2/buckets/${bucket}/objects/settings%2Fcareer_form_settings.json`;
      const res = await fetch(endpoint, {
        method: "GET",
        headers: { Authorization: `Bearer ${apiToken}` },
        cache: "no-store",
      });
      if (res.ok) {
        const raw = (await res.json()) as Partial<CareerFormSettings>;
        if (raw && raw.bins) {
          const normalized = normalizeCareerFormSettings(raw);
          cachedSettings = normalized;
          lastCacheTime = now;
          return normalized;
        }
      }
    } catch (err) {
      console.warn("[FormConfig] R2 settings fetch notice:", (err as Error).message);
    }
  }

  // 2. Try Local File
  try {
    const localPath = getSafeSettingsPath();
    if (fs.existsSync(localPath)) {
      const rawText = fs.readFileSync(localPath, "utf-8");
      const raw = JSON.parse(rawText) as Partial<CareerFormSettings>;
      if (raw && raw.bins) {
        const normalized = normalizeCareerFormSettings(raw);
        cachedSettings = normalized;
        lastCacheTime = now;
        return normalized;
      }
    }
  } catch {}

  // 3. Fallback to default
  const fallback = normalizeCareerFormSettings(DEFAULT_FORM_SETTINGS);
  cachedSettings = fallback;
  lastCacheTime = now;
  return fallback;
}

/**
 * Persists career form settings to Cloudflare R2 and local filesystem.
 */
export async function saveCareerFormSettings(settings: CareerFormSettings): Promise<boolean> {
  const normalized = normalizeCareerFormSettings(settings);
  const updatedSettings: CareerFormSettings = {
    ...normalized,
    updatedAt: new Date().toISOString(),
  };

  cachedSettings = updatedSettings;
  lastCacheTime = Date.now();

  let savedR2 = false;

  // 1. Save to Cloudflare R2
  const { accountId, apiToken, bucket } = getR2Config();
  if (accountId && apiToken && bucket) {
    try {
      const endpoint = `https://api.cloudflare.com/client/v4/accounts/${accountId}/r2/buckets/${bucket}/objects/settings%2Fcareer_form_settings.json`;
      const payload = JSON.stringify(updatedSettings, null, 2);
      const res = await fetch(endpoint, {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${apiToken}`,
          "Content-Type": "application/json",
          "Content-Length": Buffer.byteLength(payload).toString(),
        },
        body: payload,
      });
      if (res.ok) {
        savedR2 = true;
      }
    } catch (err) {
      console.warn("[FormConfig] R2 settings save error:", (err as Error).message);
    }
  }

  // 2. Save to Local file
  try {
    const localPath = getSafeSettingsPath();
    fs.writeFileSync(localPath, JSON.stringify(updatedSettings, null, 2), "utf-8");
  } catch (err) {
    console.warn("[FormConfig] Local file settings write note:", (err as Error).message);
  }

  return savedR2;
}
