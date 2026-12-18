"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import Link from "next/link";
import Logo from "@/components/ui/Logo";
import {
  ShieldCheck,
  Search,
  Download,
  FileSpreadsheet,
  FileText,
  AlertCircle,
  Eye,
  LogOut,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  ExternalLink,
  MessageSquare,
  History,
  X,
  ArrowRight,
  Plus,
  Trash2,
  FolderArchive,
  Sliders,
  Check,
  Lock,
  Unlock,
  CheckCircle2,
} from "lucide-react";
import type { CareerFormSettings, FormBin, FormFieldConfig, RoleFormSettings } from "@/lib/career/form-config";

interface OverviewMetrics {
  total: number;
  btech: number;
  mba: number;
  internship: number;
  submitted: number;
  underReview: number;
  shortlisted: number;
  interview: number;
  selected: number;
  rejected: number;
}

interface ApplicationSummary {
  id: number;
  application_reference: string;
  applicant_type: string;
  full_name: string;
  email: string;
  mobile: string;
  college_name: string | null;
  college_roll_number: string;
  branch: string | null;
  mba_specialization: string | null;
  current_cgpa: string | null;
  current_percentage: string | null;
  graduation_year: string;
  relocation_willingness: "Yes" | "No";
  technical_skills: string | null;
  skills_strengths: string | null;
  github_url: string | null;
  linkedin_url: string | null;
  previous_experience: string | null;
  resume_object_key: string | null;
  application_status: "Submitted" | "Under Review" | "Shortlisted" | "Interview" | "Selected" | "Rejected";
  submitted_at: string;
  positions: string[];
}

interface ApplicationDetailData {
  application: ApplicationSummary;
  positions: string[];
  events: { id: number; event_type: string; event_description: string; created_at: string }[];
  notes: { id: number; admin_id: string; note: string; created_at: string }[];
}

export default function AdminPage() {
  // Authentication states
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null);
  const [pinDigits, setPinDigits] = useState<string[]>(Array(8).fill(""));
  const [loginLoading, setLoginLoading] = useState(false);
  const [loginError, setLoginError] = useState("");

  // Dashboard states
  const [activeTab, setActiveTab] = useState<"overview" | "applicants" | "analytics" | "export" | "form_studio" | "confirmations" | "offer_letters">("overview");

  // Offer Confirmations states
  const [confirmations, setConfirmations] = useState<
    Array<{
      id: number;
      confirmation_reference: string;
      application_reference: string | null;
      full_name: string;
      email: string;
      phone: string;
      role_title: string | null;
      accommodation_required?: "Yes" | "No";
      accepted: boolean;
      confirmed_at: string;
    }>
  >([]);
  const [confirmationsLoading, setConfirmationsLoading] = useState(false);
  const [copiedConfirmLink, setCopiedConfirmLink] = useState(false);

  // Offer Letter Generator states
  const [olExcelFile, setOlExcelFile] = useState<File | null>(null);
  const [olName, setOlName] = useState("");
  const [olBranch, setOlBranch] = useState("");
  const [olEmail, setOlEmail] = useState("");
  const [olPhone, setOlPhone] = useState("");
  const [olDepartment, setOlDepartment] = useState("AI Developer Engineer");
  const [olPosition, setOlPosition] = useState("Intern");
  const [olLocation, setOlLocation] = useState("Uppal, Hyderabad");
  const [olReportingTo, setOlReportingTo] = useState("Manager");
  const [olInternshipType, setOlInternshipType] = useState("Unpaid Internship");
  const [olSupportType, setOlSupportType] = useState<"accommodation" | "stipend" | "none">("accommodation");
  const [olStipendAmount, setOlStipendAmount] = useState("");
  const [olMonths, setOlMonths] = useState(3);
  const [olStartDate, setOlStartDate] = useState("");
  const [olEndDate, setOlEndDate] = useState("");
  const [olLetterDate, setOlLetterDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [olGenerating, setOlGenerating] = useState(false);
  const [olError, setOlError] = useState("");
  const [olSuccess, setOlSuccess] = useState("");

  // Bins & Form Studio states
  const [selectedBin, setSelectedBin] = useState<string>("all");
  const [binsList, setBinsList] = useState<FormBin[]>([]);
  const [allBinsTotal, setAllBinsTotal] = useState<number>(0);
  const [formSettings, setFormSettings] = useState<CareerFormSettings | null>(null);
  const [formSettingsSaving, setFormSettingsSaving] = useState(false);
  const [settingsFeedback, setSettingsFeedback] = useState<string>("");
  const [studioRole, setStudioRole] = useState<string>("saadhyam-development");

  // Confirmation Modal for ON/OFF & Bin Changes
  const [confirmAction, setConfirmAction] = useState<{
    title: string;
    message: string;
    confirmLabel: string;
    tone: "danger" | "success" | "primary";
    onConfirm: () => Promise<void>;
  } | null>(null);
  const [confirmBusy, setConfirmBusy] = useState(false);

  // New Role Modal
  const [newRoleModalOpen, setNewRoleModalOpen] = useState(false);
  const [newRoleTitle, setNewRoleTitle] = useState("");
  const [newRoleDepartment, setNewRoleDepartment] = useState("");
  const [newRoleBadge, setNewRoleBadge] = useState("");
  const [newRoleBranches, setNewRoleBranches] = useState("CSE, AI & DS, IT");
  const [newRoleSkills, setNewRoleSkills] = useState("");
  const [newRoleHeadline, setNewRoleHeadline] = useState("");
  const [newRoleDescription, setNewRoleDescription] = useState("");
  const [newRoleTargetBinId, setNewRoleTargetBinId] = useState("");

  // New Bin Modal
  const [newBinModalOpen, setNewBinModalOpen] = useState(false);
  const [newBinName, setNewBinName] = useState("");
  const [newBinDesc, setNewBinDesc] = useState("");
  const [newBinRole, setNewBinRole] = useState<string>("all");
  const [newBinCreating, setNewBinCreating] = useState(false);

  // Delete Bin Modal
  const [deleteBinModalOpen, setDeleteBinModalOpen] = useState(false);
  const [binToDelete, setBinToDelete] = useState<FormBin | null>(null);
  const [deleteConfirmText, setDeleteConfirmText] = useState("");
  const [binDeleting, setBinDeleting] = useState(false);
  const [deleteBinError, setDeleteBinError] = useState("");

  // Custom Field Modal
  const [customFieldModalOpen, setCustomFieldModalOpen] = useState(false);
  const [newFieldLabel, setNewFieldLabel] = useState("");
  const [newFieldKey, setNewFieldKey] = useState("");
  const [newFieldType, setNewFieldType] = useState<"text" | "number" | "select" | "textarea" | "url">("text");
  const [newFieldStep, setNewFieldStep] = useState<number>(6);
  const [newFieldRequired, setNewFieldRequired] = useState(false);
  const [newFieldOptions, setNewFieldOptions] = useState("");
  const [newFieldPlaceholder, setNewFieldPlaceholder] = useState("");
  const [metrics, setMetrics] = useState<OverviewMetrics>({
    total: 0,
    btech: 0,
    mba: 0,
    internship: 0,
    submitted: 0,
    underReview: 0,
    shortlisted: 0,
    interview: 0,
    selected: 0,
    rejected: 0,
  });
  const [positionStats, setPositionStats] = useState<{ position_name: string; count: number }[]>([]);
  const [gradYearStats, setGradYearStats] = useState<{ graduation_year: string; count: number }[]>([]);
  const [recentApplications, setRecentApplications] = useState<ApplicationSummary[]>([]);

  // Applicants list states
  const [applications, setApplications] = useState<ApplicationSummary[]>([]);
  const [totalApps, setTotalApps] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [searchQuery, setSearchQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [gradYearFilter, setGradYearFilter] = useState("all");
  const [listLoading, setListLoading] = useState(false);

  // Selected applicant details modal
  const [selectedApp, setSelectedApp] = useState<ApplicationDetailData | null>(null);
  const [modalLoading, setModalLoading] = useState(false);
  const [newStatus, setNewStatus] = useState("");
  const [statusUpdating, setStatusUpdating] = useState(false);
  const [newNote, setNewNote] = useState("");
  const [noteSubmitting, setNoteSubmitting] = useState(false);

  // Export panel states
  const [exportBin, setExportBin] = useState("all");
  const [exportType, setExportType] = useState("all");
  const [exportFormat, setExportFormat] = useState("xlsx");
  const [exportStatus, setExportStatus] = useState("all");

  const pinRefs = useRef<(HTMLInputElement | null)[]>([]);

  // Check current session on mount
  useEffect(() => {
    checkSession();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const [isRefreshing, setIsRefreshing] = useState(false);

  const loadFormConfig = useCallback(async () => {
    try {
      const res = await fetch(`/api/ca/admin/form-config?t=${Date.now()}`, {
        cache: "no-store",
      });
      if (res.ok) {
        const json = await res.json();
        const conf = json.data || json.settings;
        if (json.success && conf) {
          setFormSettings(conf);
          if (Array.isArray(conf.bins)) {
            setBinsList(conf.bins);
          }
        }
      }
    } catch (err) {
      console.warn("Failed to load form config:", err);
    }
  }, []);

  const loadConfirmations = useCallback(async () => {
    setConfirmationsLoading(true);
    try {
      const res = await fetch(`/api/ca/admin/confirmations?t=${Date.now()}`, {
        cache: "no-store",
      });
      if (res.ok) {
        const json = await res.json();
        if (json.success && Array.isArray(json.data?.confirmations)) {
          setConfirmations(json.data.confirmations);
        }
      }
    } catch (err) {
      console.warn("Failed to load confirmations:", err);
    } finally {
      setConfirmationsLoading(false);
    }
  }, []);

  const checkSession = useCallback(async (binOverride?: string) => {
    try {
      const activeBinParam = binOverride !== undefined ? binOverride : selectedBin;
      const binQuery = activeBinParam !== "all" ? `&bin=${encodeURIComponent(activeBinParam)}` : "";
      const res = await fetch(`/api/ca/admin/dashboard?t=${Date.now()}${binQuery}`, {
        cache: "no-store",
        headers: { "Cache-Control": "no-cache" },
      });
      if (res.ok) {
        const json = await res.json();
        if (json.success && json.data) {
          setIsAuthenticated(true);
          const rawM = json.data.metrics || json.data.overview || {};
          setMetrics({
            total: rawM.total ?? rawM.totalApplicants ?? 0,
            btech: rawM.btech ?? rawM.btechTotal ?? 0,
            mba: rawM.mba ?? rawM.mbaTotal ?? 0,
            internship: rawM.internship ?? rawM.internshipTotal ?? 0,
            submitted: rawM.submitted ?? 0,
            underReview: rawM.underReview ?? 0,
            shortlisted: rawM.shortlisted ?? 0,
            interview: rawM.interview ?? 0,
            selected: rawM.selected ?? 0,
            rejected: rawM.rejected ?? 0,
          });
          if (rawM.allBinsTotal !== undefined) {
            setAllBinsTotal(rawM.allBinsTotal);
          }
          setPositionStats(Array.isArray(json.data.positionStats) ? json.data.positionStats : []);
          setGradYearStats(Array.isArray(json.data.gradYearStats) ? json.data.gradYearStats : []);
          setRecentApplications(Array.isArray(json.data.recentApplications) ? json.data.recentApplications : []);
          return;
        }
      }
      setIsAuthenticated(false);
    } catch {
      setIsAuthenticated(false);
    }
  }, [selectedBin]);

  const loadApplications = useCallback(async (overrideSearch?: string, binOverride?: string) => {
    setListLoading(true);
    try {
      const query = overrideSearch !== undefined ? overrideSearch : searchQuery;
      const activeBinParam = binOverride !== undefined ? binOverride : selectedBin;
      const params = new URLSearchParams({
        page: currentPage.toString(),
        limit: "12",
        type: typeFilter,
        status: statusFilter,
        gradYear: gradYearFilter,
        search: query,
        bin: activeBinParam,
        t: Date.now().toString(),
      });

      const res = await fetch(`/api/ca/admin/applications?${params.toString()}`, {
        cache: "no-store",
        headers: { "Cache-Control": "no-cache" },
      });
      if (res.ok) {
        const json = await res.json();
        if (json.success && json.data) {
          const appsList = Array.isArray(json.data.applications) ? json.data.applications : [];
          setApplications(appsList);
          const totalCount = json.data.pagination?.total ?? appsList.length;
          setTotalApps(totalCount);
        }
      }
    } catch (err) {
      console.error("Failed to load applicants:", err);
    } finally {
      setListLoading(false);
    }
  }, [currentPage, typeFilter, statusFilter, gradYearFilter, searchQuery, selectedBin]);

  const handleSelectBin = (binId: string) => {
    setSelectedBin(binId);
    setCurrentPage(1);
    checkSession(binId);
    loadApplications(undefined, binId);
  };

  const handleSaveSettings = async (customConfig?: CareerFormSettings): Promise<boolean> => {
    const toSave = customConfig || formSettings;
    if (!toSave) return false;
    setFormSettingsSaving(true);
    setSettingsFeedback("");
    try {
      const res = await fetch("/api/ca/admin/form-config", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(toSave),
      });
      const json = await res.json();
      if (res.ok && json.success) {
        const conf = json.data || json.settings;
        if (conf) {
          setFormSettings(conf);
          if (Array.isArray(conf.bins)) setBinsList(conf.bins);
        }
        await loadFormConfig();
        setSettingsFeedback("Settings and dynamic form configuration saved successfully.");
        setTimeout(() => setSettingsFeedback(""), 4000);
        return true;
      } else {
        throw new Error(json.error || "Failed to update settings");
      }
    } catch (err: unknown) {
      setSettingsFeedback(`Error: ${(err as Error).message}`);
      return false;
    } finally {
      setFormSettingsSaving(false);
    }
  };

  const handleSetActiveBin = async (binId: string) => {
    try {
      const res = await fetch("/api/ca/admin/bins", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ binId }),
      });
      const json = await res.json();
      if (res.ok && json.success) {
        const conf = json.data || json.settings;
        if (conf) {
          setFormSettings(conf);
          if (Array.isArray(conf.bins)) setBinsList(conf.bins);
        }
        await loadFormConfig();
      }
    } catch (err) {
      console.error("Activate bin error:", err);
    }
  };

  const handleOpenDeleteBinModal = (bin: FormBin) => {
    setBinToDelete(bin);
    setDeleteConfirmText("");
    setDeleteBinError("");
    setDeleteBinModalOpen(true);
  };

  const handleConfirmDeleteBin = async () => {
    if (!binToDelete) return;
    const requiredText = binToDelete.id === "bin-1" ? "DELETE KIET ARCHIVE" : "DELETE";
    if (deleteConfirmText.trim() !== requiredText) {
      setDeleteBinError(`Please type '${requiredText}' to confirm.`);
      return;
    }

    setBinDeleting(true);
    setDeleteBinError("");
    try {
      const res = await fetch("/api/ca/admin/bins", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          binId: binToDelete.id,
          confirmText: deleteConfirmText.trim(),
        }),
      });
      const json = await res.json();
      if (res.ok && json.success) {
        setDeleteBinModalOpen(false);
        setBinToDelete(null);
        setDeleteConfirmText("");
        const conf = json.data || json.settings;
        if (conf) {
          setFormSettings(conf);
          if (Array.isArray(conf.bins)) setBinsList(conf.bins);
        }
        await loadFormConfig();
      } else {
        setDeleteBinError(json.error || "Failed to delete cohort bin");
      }
    } catch (err: unknown) {
      setDeleteBinError((err as Error).message);
    } finally {
      setBinDeleting(false);
    }
  };

  const handleCreateBin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBinName.trim()) return;
    setNewBinCreating(true);
    try {
      const connectedDepts =
        newBinRole === "all"
          ? ["All Departments"]
          : [
              formSettings?.roles?.find((r) => r.roleId === newBinRole)?.department ||
                formSettings?.roles?.find((r) => r.roleId === newBinRole)?.roleTitle ||
                newBinRole,
            ];
      const res = await fetch("/api/ca/admin/bins", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newBinName.trim(),
          description: newBinDesc.trim() || `Intake cohort created on ${new Date().toLocaleDateString()}`,
          targetRole: newBinRole,
          connectedDepartments: connectedDepts,
        }),
      });
      const json = await res.json();
      if (res.ok && json.success) {
        setNewBinName("");
        setNewBinDesc("");
        setNewBinModalOpen(false);
        const conf = json.data || json.settings;
        if (conf) {
          setFormSettings(conf);
          if (Array.isArray(conf.bins)) setBinsList(conf.bins);
        }
        await loadFormConfig();
      }
    } catch (err) {
      console.error("Create bin error:", err);
    } finally {
      setNewBinCreating(false);
    }
  };

  const getActiveRoleConfig = (roleId: string): RoleFormSettings | undefined => {
    if (!formSettings) return undefined;
    return (
      formSettings.roles?.find((r) => r.roleId === roleId) ||
      (roleId === "btech" ? formSettings.btech : roleId === "mba" ? formSettings.mba : undefined)
    );
  };

  const updateRoleInSettings = (
    settings: CareerFormSettings,
    roleId: string,
    updater: (r: RoleFormSettings) => RoleFormSettings
  ): CareerFormSettings => {
    const updatedRoles = (settings.roles || []).map((r) => (r.roleId === roleId ? updater(r) : r));
    return {
      ...settings,
      roles: updatedRoles,
      btech: roleId === "btech" ? updater(settings.btech) : settings.btech,
      mba: roleId === "mba" ? updater(settings.mba) : settings.mba,
    };
  };

  const toggleGlobalOpen = () => {
    if (!formSettings) return;
    const nextOpen = !formSettings.globalOpen;
    setConfirmAction({
      title: nextOpen ? "Turn Career Portal ON?" : "Turn Career Portal OFF?",
      message: nextOpen
        ? "All enabled career roles will become visible and open for candidate applications on /career."
        : "This will immediately pause ALL career applications across the entire /career portal until turned back ON.",
      confirmLabel: nextOpen ? "Confirm Turn ON" : "Confirm Turn OFF",
      tone: nextOpen ? "success" : "danger",
      onConfirm: async () => {
        const updated: CareerFormSettings = {
          ...formSettings,
          globalOpen: nextOpen,
        };
        await handleSaveSettings(updated);
      },
    });
  };

  const toggleRoleOpen = (roleId: string) => {
    if (!formSettings) return;
    const target = getActiveRoleConfig(roleId);
    if (!target) return;
    const nextOpen = !target.isOpen;
    setConfirmAction({
      title: nextOpen ? `Turn "${target.roleTitle}" ON?` : `Turn "${target.roleTitle}" OFF?`,
      message: nextOpen
        ? `"${target.roleTitle}" will be published and visible on /career so B.Tech candidates can apply.`
        : `"${target.roleTitle}" will be hidden from /career and new applications will be blocked.`,
      confirmLabel: nextOpen ? "Confirm Turn ON" : "Confirm Turn OFF",
      tone: nextOpen ? "success" : "danger",
      onConfirm: async () => {
        const updated = updateRoleInSettings(formSettings, roleId, (r) => ({
          ...r,
          isOpen: nextOpen,
        }));
        await handleSaveSettings(updated);
      },
    });
  };

  const handleUpdateRoleTargetBin = (roleId: string, targetBinId: string) => {
    if (!formSettings) return;
    const target = getActiveRoleConfig(roleId);
    const binObj = binsList.find((b) => b.id === targetBinId);
    if (!target || !binObj) return;
    setConfirmAction({
      title: `Change Destination Bin for "${target.roleTitle}"?`,
      message: `All new applications submitted for "${target.roleTitle}" will be stored inside "${binObj.name}" (${binObj.id}).`,
      confirmLabel: "Confirm Bin Change",
      tone: "primary",
      onConfirm: async () => {
        const updated = updateRoleInSettings(formSettings, roleId, (r) => ({
          ...r,
          targetBinId,
        }));
        await handleSaveSettings(updated);
      },
    });
  };

  const handleCreateNewRole = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formSettings || !newRoleTitle.trim()) return;
    const slug =
      newRoleTitle
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "") || `role-${Date.now()}`;
    const uniqueId = formSettings.roles.some((r) => r.roleId === slug)
      ? `${slug}-${Date.now().toString(36)}`
      : slug;
    const branches = newRoleBranches
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    const skills = newRoleSkills
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    const targetBinId = newRoleTargetBinId || formSettings.activeBinId || formSettings.bins[0]?.id || "bin-1";

    const newRole: RoleFormSettings = {
      isOpen: true,
      roleId: uniqueId,
      roleTitle: newRoleTitle.trim(),
      department: newRoleDepartment.trim() || newRoleTitle.trim(),
      badge: newRoleBadge.trim() || "Career Path",
      categoryTag: newRoleDepartment.trim() || "Mentneo",
      eligibleBranches: branches,
      skills,
      requirements: [
        ...(branches.length > 0 ? [`Eligible Branches: ${branches.join(", ")}`] : []),
        "Full-time in-person role at Mentneo Labs, Hyderabad",
      ],
      location: "Hyderabad",
      headline: newRoleHeadline.trim() || `${newRoleTitle.trim()} · Mentneo`,
      description:
        newRoleDescription.trim() ||
        `Join Mentneo's ${newRoleDepartment.trim() || newRoleTitle.trim()} team in Hyderabad.`,
      targetBinId,
      closedMessage: `Applications for ${newRoleTitle.trim()} are currently closed.`,
      isCustomRole: true,
      fields: [
        { id: "fullName", label: "Full Legal Name", type: "text", placeholder: "e.g. John Doe", step: 1, enabled: true, required: true },
        { id: "email", label: "Email Address", type: "email", placeholder: "e.g. john@university.edu", step: 1, enabled: true, required: true },
        { id: "mobile", label: "Mobile Number", type: "tel", placeholder: "e.g. +91 98765 43210", step: 1, enabled: true, required: true },
        { id: "collegeRollNumber", label: "College Roll / Registration Number", type: "text", placeholder: "e.g. 21B01A0501", step: 1, enabled: true, required: true },
        { id: "collegeName", label: "College / University Name", type: "text", placeholder: "Enter your college name", step: 2, enabled: true, required: true },
        {
          id: "branch",
          label: "Branch / Specialization",
          type: branches.length > 0 ? "select" : "text",
          step: 2,
          enabled: true,
          required: true,
          options: branches.length > 0 ? branches : undefined,
        },
        { id: "currentCgpa", label: "Current CGPA (or Percentage)", type: "text", placeholder: "e.g. 8.50 / 10", step: 2, enabled: true, required: true },
        { id: "graduationYear", label: "Graduation Year", type: "select", step: 2, enabled: true, required: true, options: ["2025", "2026", "2027"] },
        { id: "positions", label: "Target Position Track", type: "select", step: 3, enabled: false, required: false, options: [newRoleTitle.trim()] },
        { id: "technicalSkills", label: "Core Skills & Domain Experience", type: "textarea", placeholder: "Describe your relevant skills and projects.", step: 4, enabled: true, required: true },
        { id: "githubUrl", label: "GitHub / Portfolio URL", type: "url", placeholder: "https://github.com/yourhandle", step: 4, enabled: true, required: false },
        { id: "linkedinUrl", label: "LinkedIn Profile URL", type: "url", placeholder: "https://linkedin.com/in/yourprofile", step: 4, enabled: true, required: false },
        { id: "relocationWillingness", label: "Are you willing to work in-person at Mentneo Labs, Hyderabad?", type: "select", step: 5, enabled: true, required: true, options: ["Yes", "No"] },
        { id: "resume", label: "Curriculum Vitae / Resume (PDF)", type: "file", helpText: "Upload PDF up to 4 MB", step: 7, enabled: true, required: true },
      ],
    };

    const updated: CareerFormSettings = {
      ...formSettings,
      roles: [...(formSettings.roles || []), newRole],
    };
    setFormSettings(updated);
    setStudioRole(uniqueId);
    setNewRoleModalOpen(false);
    setNewRoleTitle("");
    setNewRoleDepartment("");
    setNewRoleBadge("");
    setNewRoleSkills("");
    setNewRoleHeadline("");
    setNewRoleDescription("");
    await handleSaveSettings(updated);
  };

  const handleDeleteCustomRole = async (roleId: string) => {
    if (!formSettings) return;
    const updated: CareerFormSettings = {
      ...formSettings,
      roles: formSettings.roles.filter((r) => r.roleId !== roleId),
    };
    setFormSettings(updated);
    if (studioRole === roleId) {
      setStudioRole(updated.roles[0]?.roleId || "btech");
    }
    await handleSaveSettings(updated);
  };

  const toggleFieldEnabled = (roleId: string, fieldId: string) => {
    if (!formSettings) return;
    const updated = updateRoleInSettings(formSettings, roleId, (r) => ({
      ...r,
      fields: r.fields.map((f) => (f.id === fieldId ? { ...f, enabled: !f.enabled } : f)),
    }));
    setFormSettings(updated);
  };

  const toggleFieldRequired = (roleId: string, fieldId: string) => {
    if (!formSettings) return;
    const updated = updateRoleInSettings(formSettings, roleId, (r) => ({
      ...r,
      fields: r.fields.map((f) => (f.id === fieldId ? { ...f, required: !f.required } : f)),
    }));
    setFormSettings(updated);
  };

  const handleAddCustomField = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formSettings || !newFieldLabel.trim()) return;
    const autoKey =
      newFieldKey.trim() ||
      newFieldLabel.toLowerCase().replace(/[^a-z0-9]/g, "_").replace(/^_+|_+$/g, "") ||
      `custom_${Date.now()}`;
    const newField: FormFieldConfig = {
      id: autoKey,
      label: newFieldLabel.trim(),
      type: newFieldType,
      step: Number(newFieldStep) || 6,
      enabled: true,
      required: newFieldRequired,
      isCustom: true,
      placeholder: newFieldPlaceholder.trim() || undefined,
      options:
        newFieldType === "select" && newFieldOptions.trim()
          ? newFieldOptions.split(",").map((s) => s.trim()).filter(Boolean)
          : undefined,
    };

    const updated = updateRoleInSettings(formSettings, studioRole, (r) => ({
      ...r,
      fields: [...r.fields, newField],
    }));
    setFormSettings(updated);
    setCustomFieldModalOpen(false);
    setNewFieldLabel("");
    setNewFieldKey("");
    setNewFieldPlaceholder("");
    setNewFieldOptions("");
    setNewFieldRequired(false);
  };

  const handleDeleteCustomField = (roleId: string, fieldId: string) => {
    if (!formSettings) return;
    const updated = updateRoleInSettings(formSettings, roleId, (r) => ({
      ...r,
      fields: r.fields.filter((f) => f.id !== fieldId),
    }));
    setFormSettings(updated);
  };

  useEffect(() => {
    if (isAuthenticated) {
      loadFormConfig();
      loadConfirmations();
    }
  }, [isAuthenticated, loadFormConfig, loadConfirmations]);

  const handleManualRefresh = async () => {
    setIsRefreshing(true);
    await Promise.all([checkSession(), loadApplications(), loadFormConfig()]);
    setTimeout(() => setIsRefreshing(false), 500);
  };

  // Real-time polling: auto-refresh candidates every 10 seconds
  useEffect(() => {
    if (!isAuthenticated) return;
    const interval = setInterval(() => {
      checkSession();
      loadApplications();
    }, 10000);
    return () => clearInterval(interval);
  }, [isAuthenticated, checkSession, loadApplications]);

  // Load applicants list when switching to applicants tab or changing filters
  useEffect(() => {
    if (isAuthenticated) {
      loadApplications();
    }
  }, [isAuthenticated, loadApplications]);

  // PIN Input handlers
  const handlePinChange = (index: number, val: string) => {
    const digit = val.slice(-1);
    if (digit && !/^[0-9]$/.test(digit)) return;

    const nextDigits = [...pinDigits];
    nextDigits[index] = digit;
    setPinDigits(nextDigits);

    if (digit && index < 7) {
      pinRefs.current[index + 1]?.focus();
    }
  };

  const handlePinKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace" && !pinDigits[index] && index > 0) {
      pinRefs.current[index - 1]?.focus();
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError("");

    const pin = pinDigits.join("");
    if (pin.length !== 8) {
      setLoginError("Please enter all 8 digits of your security PIN.");
      return;
    }

    setLoginLoading(true);
    try {
      const res = await fetch("/api/ca/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pin, password: pin }),
      });

      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || "Authentication failed.");
      }

      setIsAuthenticated(true);
      checkSession();
    } catch (err: unknown) {
      setLoginError((err as Error).message || "Invalid credentials.");
    } finally {
      setLoginLoading(false);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/ca/admin/logout", { method: "POST" });
    setIsAuthenticated(false);
    setPinDigits(Array(8).fill(""));
  };

  // Open applicant detail drawer
  const openApplicant = async (id: number) => {
    setModalLoading(true);
    setSelectedApp(null);
    try {
      const res = await fetch(`/api/ca/admin/applications/${id}`);
      if (res.ok) {
        const json = await res.json();
        if (json.success) {
          setSelectedApp(json.data);
          setNewStatus(json.data.application.application_status);
        }
      }
    } catch (err) {
      console.error("Failed to load applicant detail:", err);
    } finally {
      setModalLoading(false);
    }
  };

  // Update applicant status
  const handleStatusUpdate = async () => {
    if (!selectedApp || !newStatus) return;
    setStatusUpdating(true);
    try {
      const res = await fetch(`/api/ca/admin/applications/${selectedApp.application.id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });

      if (res.ok) {
        openApplicant(selectedApp.application.id);
        loadApplications();
        checkSession();
      }
    } catch (err) {
      console.error("Status update error:", err);
    } finally {
      setStatusUpdating(false);
    }
  };

  // Add Admin Note
  const handleAddNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedApp || !newNote.trim()) return;
    setNoteSubmitting(true);
    try {
      const res = await fetch(`/api/ca/admin/applications/${selectedApp.application.id}/notes`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ note: newNote }),
      });

      if (res.ok) {
        setNewNote("");
        openApplicant(selectedApp.application.id);
      }
    } catch (err) {
      console.error("Note submit error:", err);
    } finally {
      setNoteSubmitting(false);
    }
  };

  // Cohort Bin Filter Bar Helper
  const renderCohortBinFilterBar = () => (
    <div className="p-2.5 sm:p-3 rounded-2xl border border-[#E9E7E1] bg-white shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-3">
      {/* Scrollable Bins Area */}
      <div className="flex-1 min-w-0 flex items-center gap-2 overflow-x-auto pb-1 md:pb-0 scrollbar-none">
        <div className="flex items-center gap-1.5 shrink-0 text-[#737883] pl-1 pr-1">
          <FolderArchive className="w-3.5 h-3.5" />
          <span className="font-mono text-[11px] uppercase tracking-wide font-medium">
            Cohort Bin:
          </span>
        </div>

        <button
          onClick={() => handleSelectBin("all")}
          className={`px-3 py-1.5 rounded-xl font-mono text-xs transition-all shrink-0 whitespace-nowrap ${
            selectedBin === "all"
              ? "bg-[#0B0C0E] text-white font-semibold shadow-xs"
              : "bg-[#FAFAFA] text-[#4A4E57] hover:bg-[#F0EFEB] hover:text-[#0B0C0E] border border-[#EAEAEA]"
          }`}
        >
          All Bins ({allBinsTotal || metrics.total})
        </button>

        {binsList.map((bin) => {
          const isSelected = selectedBin === bin.id;
          const isActiveIntake = bin.id === formSettings?.activeBinId || bin.status === "active";
          return (
            <button
              key={bin.id}
              onClick={() => handleSelectBin(bin.id)}
              className={`px-3 py-1.5 rounded-xl font-mono text-xs transition-all flex items-center gap-1.5 shrink-0 whitespace-nowrap ${
                isSelected
                  ? "bg-[#0B0C0E] text-white font-semibold shadow-xs"
                  : "bg-[#FAFAFA] text-[#4A4E57] hover:bg-[#F0EFEB] hover:text-[#0B0C0E] border border-[#EAEAEA]"
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                  isActiveIntake ? "bg-emerald-500 animate-pulse" : "bg-gray-400"
                }`}
              />
              <span className="max-w-[240px] truncate">{bin.name}</span>
              <span
                className={`px-1.5 py-0.5 rounded-md text-[10px] font-bold ${
                  isSelected ? "bg-white/20 text-white" : "bg-[#E9E7E1] text-[#0B0C0E]"
                }`}
              >
                {bin.applicationCount ?? 0}
              </span>
            </button>
          );
        })}
      </div>

      {/* Action Button - separated cleanly by divider, never overlaps */}
      <div className="shrink-0 flex items-center pt-2 md:pt-0 border-t md:border-t-0 md:border-l md:pl-3 border-[#EAEAEA]">
        <button
          onClick={() => setActiveTab("form_studio")}
          className="w-full md:w-auto px-3.5 py-1.5 rounded-xl border border-[#E9E7E1] hover:border-[#0B0C0E]/40 text-xs font-mono text-[#2F5BFF] bg-white hover:bg-[#FAFAFA] transition-colors flex items-center justify-center gap-1.5 shadow-2xs whitespace-nowrap"
        >
          <Sliders className="w-3.5 h-3.5" />
          <span>Manage Bins &amp; Forms</span>
        </button>
      </div>
    </div>
  );

  // Status Badge Helper
  const renderStatusBadge = (st: string) => {
    let colorClass = "bg-gray-100 text-gray-700 border-gray-200";
    if (st === "Submitted") colorClass = "bg-blue-50 text-blue-700 border-blue-200";
    if (st === "Under Review") colorClass = "bg-amber-50 text-amber-700 border-amber-200";
    if (st === "Shortlisted") colorClass = "bg-indigo-50 text-indigo-700 border-indigo-200";
    if (st === "Interview") colorClass = "bg-purple-50 text-purple-700 border-purple-200";
    if (st === "Selected") colorClass = "bg-emerald-50 text-emerald-700 border-emerald-200";
    if (st === "Rejected") colorClass = "bg-rose-50 text-rose-700 border-rose-200";

    return (
      <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-mono border font-medium ${colorClass}`}>
        {st}
      </span>
    );
  };

  // If checking authentication
  if (isAuthenticated === null) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="font-mono text-xs text-[#737883] animate-pulse">
          AUTHENTICATING COMMAND CREDENTIALS...
        </div>
      </div>
    );
  }

  // =========================================================================
  // LOGIN SCREEN (Dual Credentials: Password + 8-Digit Segmented PIN)
  // =========================================================================
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-[#FBFBFA] flex flex-col justify-between selection:bg-black selection:text-white">
        <header className="border-b border-[#E9E7E1] py-4 px-6 bg-white">
          <div className="max-w-5xl mx-auto flex items-center justify-between">
            <Link href="/career" className="flex items-center gap-2">
              <Logo variant="light" size="sm" showWordmark={true} showTagline={false} />
              <span className="pl-3 border-l border-[#E9E7E1] text-[11px] font-mono uppercase text-[#737883]">
                Recruitment Command
              </span>
            </Link>

            <Link
              href="/career"
              className="text-xs font-mono text-[#737883] hover:text-[#0B0C0E] transition-colors"
            >
              ← Public Career Portal
            </Link>
          </div>
        </header>

        <main className="flex-1 flex items-center justify-center p-6">
          <div className="w-full max-w-md p-8 sm:p-10 rounded-3xl border border-[#E9E7E1] bg-white shadow-[0_15px_40px_rgba(0,0,0,0.03)] space-y-6">
            <div className="text-center space-y-2">
              <div className="w-12 h-12 rounded-2xl border border-[#E9E7E1] bg-[#FAFAFA] flex items-center justify-center mx-auto text-[#2F5BFF]">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <h1 className="text-xl font-semibold tracking-tight text-[#0B0C0E]">
                Recruitment Admin Access
              </h1>
              <p className="text-xs text-[#737883]">
                Enter your 8-digit administrator security PIN to manage candidate applications.
              </p>
            </div>

            <form onSubmit={handleLogin} className="space-y-6">
              {/* 8-Digit Segmented PIN */}
              <div>
                <label className="block text-xs font-mono uppercase tracking-wide text-[#4A4E57] mb-2.5 text-center">
                  <span>8-Digit Security PIN</span>
                </label>

                <div className="grid grid-cols-8 gap-1.5">
                  {pinDigits.map((digit, idx) => (
                    <input
                      key={idx}
                      ref={(el) => {
                        pinRefs.current[idx] = el;
                      }}
                      type="password"
                      inputMode="numeric"
                      maxLength={1}
                      value={digit}
                      onChange={(e) => handlePinChange(idx, e.target.value)}
                      onKeyDown={(e) => handlePinKeyDown(idx, e)}
                      className="w-full h-11 text-center font-mono text-sm font-bold rounded-lg border border-[#E9E7E1] bg-[#FAFAFA] text-[#0B0C0E] focus:outline-none focus:border-[#2F5BFF] focus:bg-white transition-all"
                    />
                  ))}
                </div>
              </div>

              {loginError && (
                <div className="p-3 rounded-xl border border-red-200 bg-red-50 text-xs text-red-600 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{loginError}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={loginLoading}
                className="w-full py-3 rounded-xl bg-[#0B0C0E] text-white text-xs font-semibold hover:bg-black transition-all shadow-sm disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {loginLoading ? (
                  <span>Authenticating...</span>
                ) : (
                  <>
                    <span>Unlock Recruitment Dashboard</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>

            <div className="pt-2 border-t border-[#E9E7E1] text-center">
              <span className="font-mono text-[10px] text-[#737883] uppercase tracking-wider">
                Cryptographic session attestation · Rate-limited
              </span>
            </div>
          </div>
        </main>

        <footer className="py-4 border-t border-[#E9E7E1] text-center font-mono text-[11px] text-[#737883]">
          MENTNEO SECURE INFRASTRUCTURE · AUTHENTICATED ACCESS ONLY
        </footer>
      </div>
    );
  }

  // =========================================================================
  // AUTHENTICATED ADMIN DASHBOARD
  // =========================================================================
  return (
    <div className="min-h-screen bg-[#FBFBFA] text-[#0B0C0E] flex flex-col justify-between selection:bg-black selection:text-white">
      {/* Top Navigation Bar */}
      <header className="border-b border-[#E9E7E1] py-3.5 px-6 bg-white sticky top-0 z-30 shadow-[0_2px_10px_rgba(0,0,0,0.02)]">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Logo variant="light" size="sm" showWordmark={true} showTagline={false} />
            <span className="hidden sm:inline-block pl-3 border-l border-[#E9E7E1] font-mono text-xs uppercase text-[#737883]">
              Recruitment Command · 2026
            </span>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={handleManualRefresh}
              disabled={isRefreshing}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-[#E9E7E1] bg-white text-xs font-mono text-[#0B0C0E] hover:border-[#0B0C0E]/40 hover:bg-[#FAFAFA] transition-all shadow-sm"
              title="Refresh candidate data now"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? "animate-spin text-[#2F5BFF]" : "text-[#737883]"}`} />
              <span className="hidden sm:inline">{isRefreshing ? "Updating..." : "Live Refresh"}</span>
            </button>

            <div className="hidden sm:flex items-center gap-2 px-3 py-1 rounded-full border border-[#10B981]/30 bg-[#10B981]/[0.08] text-[11px] font-mono text-[#059669]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#10B981] animate-pulse" />
              <span>Session Authenticated</span>
            </div>

            <button
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-[#E9E7E1] bg-white text-xs font-mono text-[#737883] hover:text-red-600 hover:border-red-200 transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Log out</span>
            </button>
          </div>
        </div>
      </header>

      {/* Navigation Sub-Tabs */}
      <div className="bg-white border-b border-[#E9E7E1] px-6">
        <div className="max-w-7xl mx-auto flex items-center gap-1 overflow-x-auto py-2">
          {[
            { id: "overview", label: "Dashboard Overview" },
            { id: "applicants", label: `Applicants (${totalApps || metrics?.total || 0})` },
            { id: "analytics", label: "Analytics & Trends" },
            { id: "export", label: "Export Records" },
            { id: "form_studio", label: "Form & Bins Studio" },
            { id: "confirmations", label: `Offer Confirmations (${confirmations.length})` },
            { id: "offer_letters", label: "Offer Letter Generator" },
          ].map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() =>
                  setActiveTab(
                    tab.id as
                      | "overview"
                      | "applicants"
                      | "analytics"
                      | "export"
                      | "form_studio"
                      | "confirmations"
                      | "offer_letters"
                  )
                }
                className={`px-4 py-2 rounded-xl text-xs font-medium transition-all ${
                  isActive
                    ? "bg-[#0B0C0E] text-white shadow-sm"
                    : "text-[#4A4E57] hover:bg-[#FAFAFA] hover:text-[#0B0C0E]"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Tab Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-6 py-8">
        {/* =========================================================================
            TAB 1: OVERVIEW
        ========================================================================= */}
        {activeTab === "overview" && (
          <div className="space-y-6">
            {renderCohortBinFilterBar()}
            {/* Top Stat Tiles */}
            <div className="grid grid-cols-2 md:grid-cols-5 gap-3.5">
              <div className="p-5 rounded-2xl border border-[#E9E7E1] bg-white shadow-sm">
                <span className="font-mono text-[10px] text-[#737883] uppercase tracking-wide block mb-1">
                  Total Applicants
                </span>
                <span className="text-3xl font-bold tracking-tight text-[#0B0C0E] block">
                  {metrics?.total || 0}
                </span>
                <span className="text-[11px] text-[#737883] mt-1 block">All registered cohorts</span>
              </div>

              <div className="p-5 rounded-2xl border border-[#E9E7E1] bg-white shadow-sm">
                <span className="font-mono text-[10px] text-[#2F5BFF] uppercase tracking-wide block mb-1">
                  BTech Engineering
                </span>
                <span className="text-3xl font-bold tracking-tight text-[#2F5BFF] block">
                  {metrics?.btech || 0}
                </span>
                <span className="text-[11px] text-[#737883] mt-1 block">AI/ML &amp; Software</span>
              </div>

              <div className="p-5 rounded-2xl border border-[#E9E7E1] bg-white shadow-sm">
                <span className="font-mono text-[10px] text-[#0B0C0E] uppercase tracking-wide block mb-1">
                  MBA Commercial
                </span>
                <span className="text-3xl font-bold tracking-tight text-[#0B0C0E] block">
                  {metrics?.mba || 0}
                </span>
                <span className="text-[11px] text-[#737883] mt-1 block">Sales &amp; Marketing</span>
              </div>

              <div className="p-5 rounded-2xl border border-[#E9E7E1] bg-white shadow-sm">
                <span className="font-mono text-[10px] text-amber-600 uppercase tracking-wide block mb-1">
                  Under Review
                </span>
                <span className="text-3xl font-bold tracking-tight text-amber-600 block">
                  {(metrics?.underReview || 0) + (metrics?.submitted || 0)}
                </span>
                <span className="text-[11px] text-[#737883] mt-1 block">Pending screening</span>
              </div>

              <div className="p-5 rounded-2xl border border-[#E9E7E1] bg-white shadow-sm">
                <span className="font-mono text-[10px] text-emerald-600 uppercase tracking-wide block mb-1">
                  Shortlisted / Interview
                </span>
                <span className="text-3xl font-bold tracking-tight text-emerald-600 block">
                  {(metrics?.shortlisted || 0) + (metrics?.interview || 0)}
                </span>
                <span className="text-[11px] text-[#737883] mt-1 block">Advancing candidates</span>
              </div>
            </div>

            {/* Middle Section: Recent Applications & Position Distribution */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Recent Applications (2 cols) */}
              <div className="lg:col-span-2 p-6 rounded-3xl border border-[#E9E7E1] bg-white shadow-sm space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-[#E9E7E1]">
                  <div>
                    <h3 className="text-base font-semibold text-[#0B0C0E]">Recent Applications</h3>
                    <p className="text-xs text-[#737883]">Latest candidates submitted via portal</p>
                  </div>
                  <button
                    onClick={() => setActiveTab("applicants")}
                    className="text-xs font-mono text-[#2F5BFF] hover:underline"
                  >
                    View All →
                  </button>
                </div>

                {recentApplications.length === 0 ? (
                  <div className="py-12 text-center text-xs text-[#737883]">
                    No applications received yet.
                  </div>
                ) : (
                  <div className="divide-y divide-[#E9E7E1]">
                    {recentApplications.map((app) => (
                      <div
                        key={app.id}
                        className="py-3 flex items-center justify-between gap-4 hover:bg-[#FAFAFA] px-2 rounded-xl transition-colors cursor-pointer"
                        onClick={() => openApplicant(app.id)}
                      >
                        <div className="space-y-0.5">
                          <div className="flex items-center gap-2">
                            <span className="font-medium text-sm text-[#0B0C0E]">{app.full_name}</span>
                            <span className="font-mono text-[10px] text-[#737883]">
                              {app.application_reference}
                            </span>
                          </div>
                          <p className="text-xs text-[#737883]">
                            {app.branch || app.mba_specialization || "Candidate"} · Batch {app.graduation_year}
                          </p>
                        </div>

                        <div className="flex items-center gap-3">
                          {renderStatusBadge(app.application_status)}
                          <span className="text-xs font-mono text-[#737883]">
                            {new Date(app.submitted_at).toLocaleDateString()}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Position Distribution (1 col) */}
              <div className="p-6 rounded-3xl border border-[#E9E7E1] bg-white shadow-sm space-y-4">
                <div className="pb-3 border-b border-[#E9E7E1]">
                  <h3 className="text-base font-semibold text-[#0B0C0E]">Demand by Role</h3>
                  <p className="text-xs text-[#737883]">Distribution across positions applied</p>
                </div>

                <div className="space-y-3">
                  {positionStats.map((pos) => {
                    const percent = (metrics?.total || 0) > 0 ? Math.round((pos.count / (metrics?.total || 1)) * 100) : 0;
                    return (
                      <div key={pos.position_name} className="space-y-1">
                        <div className="flex justify-between text-xs">
                          <span className="font-medium text-[#0B0C0E] line-clamp-1">
                            {pos.position_name}
                          </span>
                          <span className="font-mono text-[#737883]">{pos.count}</span>
                        </div>
                        <div className="w-full h-1.5 bg-[#F0EFEB] rounded-full overflow-hidden">
                          <div
                            className="h-full bg-[#2F5BFF]"
                            style={{ width: `${Math.min(percent, 100)}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* =========================================================================
            TAB 2: APPLICANTS MANAGEMENT
        ========================================================================= */}
        {activeTab === "applicants" && (
          <div className="space-y-5">
            {renderCohortBinFilterBar()}
            {/* Search & Filters Bar */}
            <div className="p-4 rounded-2xl border border-[#E9E7E1] bg-white shadow-sm flex flex-col md:flex-row items-center justify-between gap-4">
              {/* Search Box */}
              <div className="relative w-full md:w-80">
                <Search className="w-4 h-4 text-[#737883] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    loadApplications(e.target.value);
                  }}
                  placeholder="Search name, email, roll number, or role..."
                  className="w-full pl-10 pr-4 py-2 rounded-xl border border-[#E9E7E1] bg-[#FAFAFA] text-xs text-[#0B0C0E] placeholder-[#737883] focus:outline-none focus:border-[#0B0C0E] focus:bg-white transition-all font-sans"
                />
              </div>

              {/* Filters */}
              <div className="flex flex-wrap items-center gap-2.5 w-full md:w-auto">
                {/* Type Filter */}
                <select
                  value={typeFilter}
                  onChange={(e) => {
                    setTypeFilter(e.target.value);
                    setCurrentPage(1);
                  }}
                  className="px-3 py-1.5 rounded-xl border border-[#E9E7E1] bg-[#FAFAFA] text-xs text-[#0B0C0E] focus:outline-none"
                >
                  <option value="all">All Cohorts &amp; Departments</option>
                  {(formSettings?.roles || []).map((r) => (
                    <option key={r.roleId} value={r.roleId}>
                      {r.department || r.roleTitle}
                    </option>
                  ))}
                  <option value="internship">Internship</option>
                </select>

                {/* Status Filter */}
                <select
                  value={statusFilter}
                  onChange={(e) => {
                    setStatusFilter(e.target.value);
                    setCurrentPage(1);
                  }}
                  className="px-3 py-1.5 rounded-xl border border-[#E9E7E1] bg-[#FAFAFA] text-xs text-[#0B0C0E] focus:outline-none"
                >
                  <option value="all">All Statuses</option>
                  <option value="Submitted">Submitted</option>
                  <option value="Under Review">Under Review</option>
                  <option value="Shortlisted">Shortlisted</option>
                  <option value="Interview">Interview</option>
                  <option value="Selected">Selected</option>
                  <option value="Rejected">Rejected</option>
                </select>

                {/* Graduation Year Filter */}
                <select
                  value={gradYearFilter}
                  onChange={(e) => {
                    setGradYearFilter(e.target.value);
                    setCurrentPage(1);
                  }}
                  className="px-3 py-1.5 rounded-xl border border-[#E9E7E1] bg-[#FAFAFA] text-xs text-[#0B0C0E] focus:outline-none"
                >
                  <option value="all">All Batches</option>
                  <option value="2026">Batch of 2026</option>
                  <option value="2025">Batch of 2025</option>
                  <option value="2027">Batch of 2027</option>
                </select>

                <button
                  onClick={() => {
                    setSearchQuery("");
                    setTypeFilter("all");
                    setStatusFilter("all");
                    setGradYearFilter("all");
                    setCurrentPage(1);
                    loadApplications("");
                  }}
                  className="p-2 rounded-xl border border-[#E9E7E1] text-[#737883] hover:text-[#0B0C0E]"
                  title="Reset Filters"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Applications Table */}
            <div className="rounded-2xl border border-[#E9E7E1] bg-white shadow-sm overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#FAFAFA] border-b border-[#E9E7E1] text-[#737883] font-mono text-[10px] uppercase tracking-wider">
                    <tr>
                      <th className="py-3 px-4">Ref Code</th>
                      <th className="py-3 px-4">Candidate</th>
                      <th className="py-3 px-4">Cohort</th>
                      <th className="py-3 px-4">Applied Positions</th>
                      <th className="py-3 px-4">Grad Year</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4">Date</th>
                      <th className="py-3 px-4 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E9E7E1]">
                    {listLoading ? (
                      <tr>
                        <td colSpan={8} className="py-12 text-center text-xs text-[#737883]">
                          Loading candidate registry...
                        </td>
                      </tr>
                    ) : applications.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="py-12 text-center text-xs text-[#737883]">
                          No candidate records found matching current query.
                        </td>
                      </tr>
                    ) : (
                      applications.map((app) => (
                        <tr
                          key={app.id}
                          className="hover:bg-[#FAFAFA] transition-colors cursor-pointer"
                          onClick={() => openApplicant(app.id)}
                        >
                          <td className="py-3 px-4 font-mono font-medium text-[#2F5BFF]">
                            {app.application_reference}
                          </td>
                          <td className="py-3 px-4">
                            <div className="font-semibold text-[#0B0C0E]">{app.full_name}</div>
                            <div className="font-mono text-[11px] text-[#737883]">{app.email}</div>
                          </td>
                          <td className="py-3 px-4 font-mono uppercase text-[10px] font-semibold text-[#4A4E57]">
                            {app.applicant_type}
                          </td>
                          <td className="py-3 px-4">
                            <div className="flex flex-wrap gap-1 max-w-xs">
                              {(app.positions || []).slice(0, 2).map((pos, pI) => (
                                <span
                                  key={pI}
                                  className="text-[10px] px-1.5 py-0.5 rounded bg-[#FAFAFA] border border-[#E9E7E1] text-[#4A4E57] line-clamp-1"
                                >
                                  {pos}
                                </span>
                              ))}
                              {(app.positions || []).length > 2 && (
                                <span className="text-[10px] text-[#737883]">
                                  +{(app.positions || []).length - 2}
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="py-3 px-4 font-mono text-[#0B0C0E]">
                            {app.graduation_year}
                          </td>
                          <td className="py-3 px-4">{renderStatusBadge(app.application_status)}</td>
                          <td className="py-3 px-4 font-mono text-[11px] text-[#737883]">
                            {new Date(app.submitted_at).toLocaleDateString()}
                          </td>
                          <td className="py-3 px-4 text-right">
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                openApplicant(app.id);
                              }}
                              className="px-3 py-1 rounded-lg border border-[#E9E7E1] bg-white text-xs font-medium text-[#0B0C0E] hover:bg-[#0B0C0E] hover:text-white transition-all inline-flex items-center gap-1"
                            >
                              <Eye className="w-3 h-3" />
                              <span>Inspect</span>
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              {/* Table Pagination */}
              <div className="py-3 px-4 bg-[#FAFAFA] border-t border-[#E9E7E1] flex items-center justify-between text-xs text-[#737883]">
                <span>
                  Showing {applications.length} of {totalApps} candidate profiles
                </span>

                <div className="flex items-center gap-2">
                  <button
                    disabled={currentPage <= 1}
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    className="p-1.5 rounded-lg border border-[#E9E7E1] bg-white disabled:opacity-40"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                  </button>
                  <span className="font-mono text-xs text-[#0B0C0E]">Page {currentPage}</span>
                  <button
                    disabled={applications.length < 12}
                    onClick={() => setCurrentPage((p) => p + 1)}
                    className="p-1.5 rounded-lg border border-[#E9E7E1] bg-white disabled:opacity-40"
                  >
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* =========================================================================
            TAB 3: ANALYTICS & TRENDS
        ========================================================================= */}
        {activeTab === "analytics" && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Funnel Distribution */}
              <div className="p-6 rounded-3xl border border-[#E9E7E1] bg-white shadow-sm space-y-4">
                <div className="pb-3 border-b border-[#E9E7E1]">
                  <h3 className="text-base font-semibold text-[#0B0C0E]">Candidate Funnel Stages</h3>
                  <p className="text-xs text-[#737883]">Conversion drop-off across evaluation milestones</p>
                </div>

                <div className="space-y-3 pt-2">
                  {[
                    { label: "Submitted", count: metrics?.submitted || 0, color: "bg-blue-500" },
                    { label: "Under Review", count: metrics?.underReview || 0, color: "bg-amber-500" },
                    { label: "Shortlisted", count: metrics?.shortlisted || 0, color: "bg-indigo-500" },
                    { label: "Interview Scheduled", count: metrics?.interview || 0, color: "bg-purple-500" },
                    { label: "Offer Selected", count: metrics?.selected || 0, color: "bg-emerald-500" },
                    { label: "Rejected / Withdrawn", count: metrics?.rejected || 0, color: "bg-rose-500" },
                  ].map((stage) => {
                    const totalCount = metrics?.total || 0;
                    const pct = totalCount > 0 ? Math.round((stage.count / totalCount) * 100) : 0;
                    return (
                      <div key={stage.label} className="space-y-1">
                        <div className="flex justify-between text-xs">
                          <span className="font-medium text-[#0B0C0E]">{stage.label}</span>
                          <span className="font-mono text-[#737883]">
                            {stage.count} ({pct}%)
                          </span>
                        </div>
                        <div className="w-full h-2 bg-[#F0EFEB] rounded-full overflow-hidden">
                          <div
                            className={`h-full ${stage.color}`}
                            style={{ width: `${Math.min(pct, 100)}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Graduation Batch Distribution */}
              <div className="p-6 rounded-3xl border border-[#E9E7E1] bg-white shadow-sm space-y-4">
                <div className="pb-3 border-b border-[#E9E7E1]">
                  <h3 className="text-base font-semibold text-[#0B0C0E]">Graduation Year Metrics</h3>
                  <p className="text-xs text-[#737883]">Cohort breakdown across graduating years</p>
                </div>

                <div className="space-y-3 pt-2">
                  {gradYearStats.map((yr) => {
                    const totalCount = metrics?.total || 0;
                    const pct = totalCount > 0 ? Math.round((yr.count / totalCount) * 100) : 0;
                    return (
                      <div key={yr.graduation_year} className="space-y-1">
                        <div className="flex justify-between text-xs">
                          <span className="font-medium text-[#0B0C0E]">
                            Batch of {yr.graduation_year}
                          </span>
                          <span className="font-mono text-[#737883]">
                            {yr.count} applicants ({pct}%)
                          </span>
                        </div>
                        <div className="w-full h-2 bg-[#F0EFEB] rounded-full overflow-hidden">
                          <div
                            className="h-full bg-[#0B0C0E]"
                            style={{ width: `${Math.min(pct, 100)}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* =========================================================================
            TAB 4: EXPORT APPLICANTS
        ========================================================================= */}
        {activeTab === "export" && (
          <div className="max-w-2xl mx-auto p-8 rounded-3xl border border-[#E9E7E1] bg-white shadow-sm space-y-6">
            <div>
              <div className="w-12 h-12 rounded-2xl border border-[#E9E7E1] bg-[#FAFAFA] flex items-center justify-center text-[#2F5BFF] mb-3">
                <FileSpreadsheet className="w-6 h-6" />
              </div>
              <h2 className="text-xl font-semibold text-[#0B0C0E]">Export Applicant Records</h2>
              <p className="text-xs text-[#737883] mt-1">
                Download structured recruitment records in XLSX (Excel) or CSV formats with secure resume access links.
              </p>
            </div>

            <div className="space-y-4 pt-2">
              <div>
                <label className="block text-xs font-mono uppercase tracking-wide text-[#4A4E57] mb-1.5 flex items-center justify-between">
                  <span>Source Cohort Bin</span>
                  <span className="text-[10px] text-[#737883] font-sans">Filter by recruitment drive</span>
                </label>
                <select
                  value={exportBin}
                  onChange={(e) => setExportBin(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border border-[#E9E7E1] bg-[#FAFAFA] text-xs text-[#0B0C0E] focus:outline-none focus:border-[#0B0C0E]"
                >
                  <option value="all">All Cohort Bins (Entire Registry - {metrics.total || 567}+ Candidates)</option>
                  {binsList.map((bin) => (
                    <option key={bin.id} value={bin.id}>
                      {bin.name} ({bin.applicationCount ?? 0} candidates){bin.id === formSettings?.activeBinId ? " [ACTIVE INTAKE]" : ""}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-mono uppercase tracking-wide text-[#4A4E57] mb-1.5">
                  Role / Track Filter
                </label>
                <select
                  value={exportType}
                  onChange={(e) => setExportType(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border border-[#E9E7E1] bg-[#FAFAFA] text-xs text-[#0B0C0E] focus:outline-none focus:border-[#0B0C0E]"
                >
                  <option value="all">All Candidates (B.Tech ML + MBA + Internship)</option>
                  <option value="btech">B.Tech Machine Learning Track Only</option>
                  <option value="mba">MBA Management &amp; Operations Only</option>
                  <option value="internship">Internship Registrations Only</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-mono uppercase tracking-wide text-[#4A4E57] mb-1.5">
                  Status Filter
                </label>
                <select
                  value={exportStatus}
                  onChange={(e) => setExportStatus(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border border-[#E9E7E1] bg-[#FAFAFA] text-xs text-[#0B0C0E]"
                >
                  <option value="all">All Application Statuses</option>
                  <option value="Submitted">Submitted</option>
                  <option value="Under Review">Under Review</option>
                  <option value="Shortlisted">Shortlisted</option>
                  <option value="Interview">Interview</option>
                  <option value="Selected">Selected</option>
                  <option value="Rejected">Rejected</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-mono uppercase tracking-wide text-[#4A4E57] mb-1.5">
                  Export File Format
                </label>
                <div className="grid grid-cols-2 gap-3">
                  {[
                    { id: "xlsx", label: "Microsoft Excel (.xlsx)", icon: FileSpreadsheet },
                    { id: "csv", label: "Standard CSV (.csv)", icon: FileText },
                  ].map((fmt) => {
                    const isSelected = exportFormat === fmt.id;
                    return (
                      <button
                        key={fmt.id}
                        type="button"
                        onClick={() => setExportFormat(fmt.id)}
                        className={`p-3.5 rounded-xl border text-left flex items-center gap-2.5 transition-all ${
                          isSelected
                            ? "bg-[#0B0C0E] text-white border-[#0B0C0E]"
                            : "bg-white text-[#4A4E57] border-[#E9E7E1] hover:border-[#0B0C0E]/30"
                        }`}
                      >
                        <fmt.icon className="w-4 h-4 shrink-0" />
                        <span className="text-xs font-medium">{fmt.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="pt-4">
                <a
                  href={`/api/ca/admin/export?format=${exportFormat}&type=${exportType}&status=${exportStatus}&bin=${exportBin}`}
                  download
                  className="w-full py-3.5 rounded-xl bg-[#2F5BFF] text-white text-xs font-semibold hover:bg-[#2563EB] transition-all flex items-center justify-center gap-2 shadow-sm"
                >
                  <Download className="w-4 h-4" />
                  <span>Generate &amp; Download {exportFormat.toUpperCase()} Export</span>
                </a>
              </div>
            </div>
          </div>
        )}

        {/* =========================================================================
            TAB 6: OFFER & JOINING CONFIRMATIONS
        ========================================================================= */}
        {activeTab === "confirmations" && (
          <div className="space-y-6">
            <div className="p-6 rounded-3xl border border-[#E9E7E1] bg-white shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-bold tracking-tight text-[#0B0C0E]">
                  Offer &amp; Joining Confirmations
                </h2>
                <p className="text-xs text-[#737883] mt-0.5">
                  Share the confirmation link in your offer emails. Candidates who accept and submit appear here.
                </p>
              </div>

              <div className="flex items-center gap-2.5 flex-wrap">
                <button
                  type="button"
                  onClick={() => {
                    const url = `${window.location.origin}/career/confirmation`;
                    navigator.clipboard?.writeText(url);
                    setCopiedConfirmLink(true);
                    setTimeout(() => setCopiedConfirmLink(false), 2500);
                  }}
                  className="px-4 py-2 rounded-xl bg-[#2F5BFF] hover:bg-[#2563EB] text-white text-xs font-semibold transition-colors"
                >
                  {copiedConfirmLink ? "Copied /career/confirmation Link!" : "Copy Confirmation Page Link"}
                </button>
                <a
                  href="/career/confirmation"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-4 py-2 rounded-xl border border-[#E9E7E1] bg-[#FAFAFA] hover:bg-white text-xs font-medium text-[#0B0C0E] flex items-center gap-1.5"
                >
                  <span>Preview Page</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
                <button
                  type="button"
                  onClick={loadConfirmations}
                  className="p-2 rounded-xl border border-[#E9E7E1] text-[#737883] hover:text-[#0B0C0E]"
                  title="Refresh Confirmations"
                >
                  <RefreshCw className={`w-4 h-4 ${confirmationsLoading ? "animate-spin" : ""}`} />
                </button>
              </div>
            </div>

            <div className="rounded-2xl border border-[#E9E7E1] bg-white shadow-sm overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#FAFAFA] border-b border-[#E9E7E1] text-[#737883] font-mono text-[10px] uppercase tracking-wider">
                    <tr>
                      <th className="py-3 px-4">Confirmation Code</th>
                      <th className="py-3 px-4">Candidate Name</th>
                      <th className="py-3 px-4">Email</th>
                      <th className="py-3 px-4">Phone</th>
                      <th className="py-3 px-4">Role / App Ref</th>
                      <th className="py-3 px-4">Confirmed At</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E9E7E1]">
                    {confirmationsLoading ? (
                      <tr>
                        <td colSpan={6} className="py-12 text-center text-xs text-[#737883]">
                          Loading confirmations...
                        </td>
                      </tr>
                    ) : confirmations.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-12 text-center text-xs text-[#737883]">
                          No offer confirmations submitted yet. Share <span className="font-mono text-[#0B0C0E]">/career/confirmation</span> with shortlisted candidates.
                        </td>
                      </tr>
                    ) : (
                      confirmations.map((c) => (
                        <tr key={c.confirmation_reference} className="hover:bg-[#FAFAFA]/70">
                          <td className="py-3.5 px-4 font-mono font-semibold text-[#2F5BFF]">
                            {c.confirmation_reference}
                          </td>
                          <td className="py-3.5 px-4 font-semibold text-[#0B0C0E]">
                            {c.full_name}
                          </td>
                          <td className="py-3.5 px-4 font-mono text-[#4A4E57]">{c.email}</td>
                          <td className="py-3.5 px-4 font-mono text-[#4A4E57]">{c.phone}</td>
                          <td className="py-3.5 px-4 text-[#4A4E57]">
                            <div>{c.role_title || "—"}</div>
                            {c.application_reference && (
                              <span className="font-mono text-[10px] text-[#737883]">
                                {c.application_reference}
                              </span>
                            )}
                          </td>
                          <td className="py-3.5 px-4 font-mono text-[11px] text-[#737883]">
                            {new Date(c.confirmed_at).toLocaleString()}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* =========================================================================
            TAB 7: OFFER LETTER GENERATOR
        ========================================================================= */}
        {activeTab === "offer_letters" && (
          <div className="space-y-6">
            <div className="p-6 rounded-3xl border border-[#E9E7E1] bg-white shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-bold tracking-tight text-[#0B0C0E]">
                  Offer Letter Generator
                </h2>
                <p className="text-xs text-[#737883] mt-0.5">
                  Upload an Excel (.xlsx) sheet for bulk PDF generation (downloaded as a ZIP) or enter one candidate below.
                </p>
              </div>
              <a
                href="/api/ca/admin/offer-letters/template"
                download
                className="px-4 py-2 rounded-xl border border-[#E9E7E1] bg-[#FAFAFA] hover:bg-white text-xs font-semibold text-[#0B0C0E] flex items-center gap-2 transition-colors shrink-0"
              >
                <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
                <span>Download Excel Template (.xlsx)</span>
              </a>
            </div>

            {olError && (
              <div className="p-4 rounded-2xl border border-rose-200 bg-rose-50 text-rose-700 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{olError}</span>
              </div>
            )}
            {olSuccess && (
              <div className="p-4 rounded-2xl border border-emerald-200 bg-emerald-50 text-emerald-800 text-xs flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{olSuccess}</span>
              </div>
            )}

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setOlError("");
                setOlSuccess("");
                if (!olStartDate) {
                  setOlError("Please select a Start Date.");
                  return;
                }
                if (!olExcelFile && !olName.trim()) {
                  setOlError("Please upload an Excel (.xlsx) file or enter a candidate name.");
                  return;
                }

                setOlGenerating(true);
                try {
                  const fd = new FormData();
                  if (olExcelFile) fd.append("excel", olExcelFile);
                  fd.append("name", olName);
                  fd.append("branch", olBranch);
                  fd.append("email", olEmail);
                  fd.append("phone", olPhone);
                  fd.append("department", olDepartment);
                  fd.append("position", olPosition);
                  fd.append("location", olLocation);
                  fd.append("reportingTo", olReportingTo);
                  fd.append("internshipType", olInternshipType);
                  fd.append("supportType", olSupportType);
                  if (olStipendAmount.trim()) fd.append("stipendAmount", olStipendAmount.trim());
                  fd.append("months", String(olMonths));
                  fd.append("startDate", olStartDate);
                  if (olEndDate) fd.append("endDate", olEndDate);
                  if (olLetterDate) fd.append("letterDate", olLetterDate);

                  const res = await fetch("/api/ca/admin/offer-letters/generate", {
                    method: "POST",
                    body: fd,
                  });

                  if (!res.ok) {
                    const errJson = await res.json().catch(() => ({}));
                    throw new Error(errJson.error || "Failed to generate offer letters");
                  }

                  const blob = await res.blob();
                  const cd = res.headers.get("content-disposition") || "";
                  const match = cd.match(/filename="([^"]+)"/);
                  const filename = match?.[1] || "offer_letter.pdf";

                  const url = URL.createObjectURL(blob);
                  const a = document.createElement("a");
                  a.href = url;
                  a.download = filename;
                  document.body.appendChild(a);
                  a.click();
                  a.remove();
                  URL.revokeObjectURL(url);

                  setOlSuccess(`Generated and downloaded ${filename}`);
                } catch (err: unknown) {
                  setOlError((err as Error).message || "Generation failed.");
                } finally {
                  setOlGenerating(false);
                }
              }}
              className="grid grid-cols-1 lg:grid-cols-2 gap-6"
            >
              {/* Left: Candidate Source */}
              <div className="p-6 rounded-3xl border border-[#E9E7E1] bg-white shadow-sm space-y-4">
                <h3 className="text-sm font-bold text-[#0B0C0E] border-b border-[#E9E7E1] pb-2">
                  1. Candidate Source (Excel or Single Entry)
                </h3>

                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-[#0B0C0E]">
                    Upload Excel (.xlsx) — columns: Name, Branch, Email, Phone
                  </label>
                  <input
                    type="file"
                    accept=".xlsx,.xls"
                    onChange={(e) => setOlExcelFile(e.target.files?.[0] || null)}
                    className="w-full px-3 py-2 rounded-xl border border-[#E9E7E1] bg-[#FAFAFA] text-xs text-[#0B0C0E]"
                  />
                  {olExcelFile && (
                    <div className="flex items-center justify-between text-[11px] text-emerald-700 bg-emerald-50 px-3 py-1.5 rounded-lg border border-emerald-200">
                      <span>Selected: {olExcelFile.name}</span>
                      <button
                        type="button"
                        onClick={() => setOlExcelFile(null)}
                        className="text-rose-600 font-semibold hover:underline"
                      >
                        Clear
                      </button>
                    </div>
                  )}
                </div>

                <div className="text-[11px] text-[#737883] border-t border-[#E9E7E1] pt-3">
                  Or fill one candidate manually (used only when no Excel file is uploaded):
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-[#0B0C0E] mb-1">Full Name</label>
                    <input
                      type="text"
                      value={olName}
                      onChange={(e) => setOlName(e.target.value)}
                      placeholder="e.g. Aarav Sharma"
                      className="w-full px-3 py-2 rounded-xl border border-[#E9E7E1] bg-[#FAFAFA] text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#0B0C0E] mb-1">Branch</label>
                    <input
                      type="text"
                      value={olBranch}
                      onChange={(e) => setOlBranch(e.target.value)}
                      placeholder="e.g. CSE"
                      className="w-full px-3 py-2 rounded-xl border border-[#E9E7E1] bg-[#FAFAFA] text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#0B0C0E] mb-1">Email</label>
                    <input
                      type="email"
                      value={olEmail}
                      onChange={(e) => setOlEmail(e.target.value)}
                      placeholder="candidate@example.com"
                      className="w-full px-3 py-2 rounded-xl border border-[#E9E7E1] bg-[#FAFAFA] text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#0B0C0E] mb-1">Phone</label>
                    <input
                      type="text"
                      value={olPhone}
                      onChange={(e) => setOlPhone(e.target.value)}
                      placeholder="+91 9876543210"
                      className="w-full px-3 py-2 rounded-xl border border-[#E9E7E1] bg-[#FAFAFA] text-xs"
                    />
                  </div>
                </div>
              </div>

              {/* Right: Batch Internship Details */}
              <div className="p-6 rounded-3xl border border-[#E9E7E1] bg-white shadow-sm space-y-4">
                <h3 className="text-sm font-bold text-[#0B0C0E] border-b border-[#E9E7E1] pb-2">
                  2. Internship Details (Applied to Batch)
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-[#0B0C0E] mb-1">Department</label>
                    <input
                      type="text"
                      list="ol-departments-list"
                      value={olDepartment}
                      onChange={(e) => setOlDepartment(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-[#E9E7E1] bg-[#FAFAFA] text-xs"
                    />
                    <datalist id="ol-departments-list">
                      <option value="AI Developer Engineer" />
                      <option value="Web Development" />
                      <option value="Embedded Hardware" />
                      <option value="IoT" />
                      <option value="Digital Marketing" />
                      <option value="Sales" />
                      <option value="Saadhyam Development" />
                      <option value="Saadhyam Sales" />
                      <option value="GAHANA Hardware" />
                      <option value="GAHANA IoT Software" />
                    </datalist>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#0B0C0E] mb-1">Position</label>
                    <input
                      type="text"
                      value={olPosition}
                      onChange={(e) => setOlPosition(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-[#E9E7E1] bg-[#FAFAFA] text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#0B0C0E] mb-1">Work Location</label>
                    <input
                      type="text"
                      value={olLocation}
                      onChange={(e) => setOlLocation(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-[#E9E7E1] bg-[#FAFAFA] text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#0B0C0E] mb-1">Reporting To</label>
                    <input
                      type="text"
                      value={olReportingTo}
                      onChange={(e) => setOlReportingTo(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-[#E9E7E1] bg-[#FAFAFA] text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#0B0C0E] mb-1">Duration</label>
                    <select
                      value={olMonths}
                      onChange={(e) => {
                        const m = Number(e.target.value);
                        setOlMonths(m);
                        if (olStartDate) {
                          const d = new Date(`${olStartDate}T00:00:00`);
                          const day = d.getDate();
                          d.setDate(1);
                          d.setMonth(d.getMonth() + m);
                          const last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
                          d.setDate(Math.min(day, last));
                          setOlEndDate(
                            `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`
                          );
                        }
                      }}
                      className="w-full px-3 py-2 rounded-xl border border-[#E9E7E1] bg-[#FAFAFA] text-xs"
                    >
                      {[1, 2, 3, 4, 5, 6].map((m) => (
                        <option key={m} value={m}>
                          {m} Month{m > 1 ? "s" : ""}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#0B0C0E] mb-1">Internship Type</label>
                    <input
                      type="text"
                      value={olInternshipType}
                      onChange={(e) => setOlInternshipType(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-[#E9E7E1] bg-[#FAFAFA] text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#0B0C0E] mb-1">
                      Stipend / Accommodation
                    </label>
                    <select
                      value={olSupportType}
                      onChange={(e) =>
                        setOlSupportType(e.target.value as "accommodation" | "stipend" | "none")
                      }
                      className="w-full px-3 py-2 rounded-xl border border-[#E9E7E1] bg-[#FAFAFA] text-xs"
                    >
                      <option value="accommodation">Accommodation Provided (No Stipend)</option>
                      <option value="stipend">Stipend Provided (No Accommodation)</option>
                      <option value="none">Unpaid / Neither</option>
                    </select>
                  </div>
                  {olSupportType === "stipend" && (
                    <div>
                      <label className="block text-xs font-medium text-[#0B0C0E] mb-1">
                        Stipend Amount (Optional)
                      </label>
                      <input
                        type="text"
                        value={olStipendAmount}
                        onChange={(e) => setOlStipendAmount(e.target.value)}
                        placeholder="e.g. Rs. 10,000 / month"
                        className="w-full px-3 py-2 rounded-xl border border-[#E9E7E1] bg-[#FAFAFA] text-xs"
                      />
                    </div>
                  )}
                  <div>
                    <label className="block text-xs font-medium text-[#0B0C0E] mb-1">Start Date *</label>
                    <input
                      type="date"
                      required
                      value={olStartDate}
                      onChange={(e) => {
                        const val = e.target.value;
                        setOlStartDate(val);
                        if (val) {
                          const d = new Date(`${val}T00:00:00`);
                          const day = d.getDate();
                          d.setDate(1);
                          d.setMonth(d.getMonth() + olMonths);
                          const last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
                          d.setDate(Math.min(day, last));
                          setOlEndDate(
                            `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`
                          );
                        }
                      }}
                      className="w-full px-3 py-2 rounded-xl border border-[#E9E7E1] bg-[#FAFAFA] text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#0B0C0E] mb-1">
                      End Date (auto-calculated, editable)
                    </label>
                    <input
                      type="date"
                      value={olEndDate}
                      onChange={(e) => setOlEndDate(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-[#E9E7E1] bg-[#FAFAFA] text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#0B0C0E] mb-1">Letter Date</label>
                    <input
                      type="date"
                      value={olLetterDate}
                      onChange={(e) => setOlLetterDate(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-[#E9E7E1] bg-[#FAFAFA] text-xs"
                    />
                  </div>
                </div>

                <div className="pt-2">
                  <button
                    type="submit"
                    disabled={olGenerating}
                    className="w-full py-3.5 rounded-xl bg-[#2F5BFF] hover:bg-[#2563EB] text-white text-xs font-semibold transition-all flex items-center justify-center gap-2 shadow-sm disabled:opacity-50"
                  >
                    {olGenerating ? (
                      <>
                        <RefreshCw className="w-4 h-4 animate-spin" />
                        <span>Generating PDF(s)...</span>
                      </>
                    ) : (
                      <>
                        <Download className="w-4 h-4" />
                        <span>Generate Offer Letter PDF(s)</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </form>
          </div>
        )}

        {/* =========================================================================
            TAB 5: RECRUITMENT FORM & BINS STUDIO
        ========================================================================= */}
        {activeTab === "form_studio" && (
          <div className="space-y-8">
            {/* Header & Global Status Notification */}
            <div className="p-6 rounded-3xl border border-[#E9E7E1] bg-white shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2.5">
                  <Sliders className="w-5 h-5 text-[#2F5BFF]" />
                  <h2 className="text-lg font-bold tracking-tight text-[#0B0C0E]">
                    Recruitment Form &amp; Bins Studio
                  </h2>
                </div>
                <p className="text-xs text-[#737883] mt-1 max-w-2xl leading-relaxed">
                  Manage candidate intake cycles (Bins), dynamically toggle role application forms on or off, and customize mandatory requirements so candidates cannot proceed without filling vital information.
                </p>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                <button
                  type="button"
                  onClick={() => handleSaveSettings()}
                  disabled={formSettingsSaving}
                  className="px-5 py-2.5 rounded-xl bg-[#0B0C0E] hover:bg-black text-white text-xs font-semibold shadow-sm transition-all flex items-center gap-2 disabled:opacity-50"
                >
                  {formSettingsSaving ? (
                    <RefreshCw className="w-4 h-4 animate-spin text-[#2F5BFF]" />
                  ) : (
                    <Check className="w-4 h-4 text-emerald-400" />
                  )}
                  <span>{formSettingsSaving ? "Saving Config..." : "Save Settings"}</span>
                </button>
              </div>
            </div>

            {settingsFeedback && (
              <div className="p-4 rounded-2xl border border-emerald-200 bg-emerald-50 text-xs text-emerald-800 flex items-center justify-between animate-in fade-in">
                <div className="flex items-center gap-2 font-medium">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>{settingsFeedback}</span>
                </div>
                <button onClick={() => setSettingsFeedback("")} className="text-emerald-600 hover:text-emerald-900">
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}

            {/* SECTION 1: MASTER RECRUITMENT TOGGLES & BINS */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Master Global Toggle Card */}
              <div className="p-6 rounded-3xl border border-[#E9E7E1] bg-white shadow-sm space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-[#E9E7E1]">
                  <div>
                    <h3 className="text-sm font-semibold text-[#0B0C0E]">Global Applications Gate</h3>
                    <p className="text-[11px] text-[#737883]">Master on/off switch for entire career portal</p>
                  </div>
                  <span className={`w-2.5 h-2.5 rounded-full ${formSettings?.globalOpen ? "bg-emerald-500 animate-pulse" : "bg-rose-500"}`} />
                </div>

                <div className="flex items-center justify-between p-3.5 rounded-2xl border border-[#E9E7E1] bg-[#FAFAFA]">
                  <div>
                    <span className="text-xs font-bold text-[#0B0C0E] block">
                      {formSettings?.globalOpen ? "Applications ACTIVE (Open)" : "Applications PAUSED (Closed)"}
                    </span>
                    <span className="text-[10px] text-[#737883]">
                      {formSettings?.globalOpen ? "Accepting candidate submissions" : "Portal shows closed notice"}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={toggleGlobalOpen}
                    className={`px-3 py-1.5 rounded-xl text-xs font-mono font-semibold transition-all flex items-center gap-1.5 ${
                      formSettings?.globalOpen
                        ? "bg-emerald-100 text-emerald-800 hover:bg-emerald-200"
                        : "bg-rose-100 text-rose-800 hover:bg-rose-200"
                    }`}
                  >
                    {formSettings?.globalOpen ? <Unlock className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
                    <span>{formSettings?.globalOpen ? "Turn OFF" : "Turn ON"}</span>
                  </button>
                </div>

                <div className="p-3.5 rounded-2xl border border-[#E9E7E1] bg-white text-xs space-y-2">
                  <span className="font-mono text-[10px] uppercase text-[#737883] tracking-wider block font-semibold">
                    Active Intake Destination Bin
                  </span>
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-[#0B0C0E]">
                      {binsList.find((b) => b.id === formSettings?.activeBinId)?.name || "Active Intake Bin"}
                    </span>
                    <span className="font-mono text-[10px] text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-md">
                      {formSettings?.activeBinId}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#737883]">
                    New candidate submissions are automatically stamped with this bin ID.
                  </p>
                </div>
              </div>

              {/* Cohort Bins Management (2 cols) */}
              <div className="lg:col-span-2 p-6 rounded-3xl border border-[#E9E7E1] bg-white shadow-sm space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-[#E9E7E1]">
                  <div>
                    <h3 className="text-sm font-semibold text-[#0B0C0E]">Cohort Bins Registry</h3>
                    <p className="text-[11px] text-[#737883]">
                      Existing candidate data is preserved in historical archive bins.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setNewBinModalOpen(true)}
                    className="px-3 py-1.5 rounded-xl bg-[#2F5BFF] hover:bg-[#2563EB] text-white text-xs font-medium shadow-xs transition-colors flex items-center gap-1.5"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Create New Bin</span>
                  </button>
                </div>

                <div className="space-y-3">
                  {binsList.map((bin) => {
                    const isActive = bin.id === formSettings?.activeBinId;
                    const connectedRoles = (formSettings?.roles || []).filter(
                      (r) => (r.targetBinId || formSettings?.activeBinId) === bin.id
                    );
                    return (
                      <div
                        key={bin.id}
                        className={`p-4 rounded-2xl border transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                          isActive
                            ? "border-emerald-300 bg-emerald-50/30"
                            : "border-[#E9E7E1] bg-[#FAFAFA] hover:bg-white"
                        }`}
                      >
                        <div className="space-y-1.5">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-bold text-xs text-[#0B0C0E]">{bin.name}</span>
                            <span className="font-mono text-[10px] px-2 py-0.5 rounded-md bg-white border border-[#E9E7E1] text-[#737883]">
                              {bin.id}
                            </span>
                            {isActive ? (
                              <span className="font-mono text-[10px] px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 font-semibold border border-emerald-200 flex items-center gap-1">
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                                ACTIVE INTAKE
                              </span>
                            ) : (
                              <span className="font-mono text-[10px] px-2 py-0.5 rounded-md bg-[#F0EFEB] text-[#60646C] border border-[#E0DED8]">
                                ARCHIVED COHORT
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-[#737883] leading-relaxed">{bin.description}</p>
                          <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
                            <span className="font-mono text-[10px] uppercase text-[#737883]">
                              Connected Departments:
                            </span>
                            {connectedRoles.length > 0 ? (
                              connectedRoles.map((cr) => (
                                <span
                                  key={cr.roleId}
                                  className="text-[10px] font-medium px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 border border-blue-200"
                                >
                                  {cr.department || cr.roleTitle}
                                </span>
                              ))
                            ) : bin.connectedDepartments && bin.connectedDepartments.length > 0 ? (
                              bin.connectedDepartments.map((dept) => (
                                <span
                                  key={dept}
                                  className="text-[10px] font-medium px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 border border-blue-200"
                                >
                                  {dept}
                                </span>
                              ))
                            ) : (
                              <span className="text-[10px] font-mono text-[#999999]">
                                Historical Archive ({bin.targetRole || "all"})
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-2.5 shrink-0">
                          <div className="text-right pr-2">
                            <span className="font-mono text-sm font-bold text-[#0B0C0E] block">
                              {bin.applicationCount ?? 0}
                            </span>
                            <span className="text-[10px] text-[#737883]">Candidates</span>
                          </div>

                          {!isActive && (
                            <button
                              type="button"
                              onClick={() => handleSetActiveBin(bin.id)}
                              className="px-3 py-1.5 rounded-xl border border-[#E9E7E1] bg-white text-xs font-medium hover:border-[#0B0C0E] hover:bg-[#FAFAFA] transition-colors"
                            >
                              Set as Active
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => handleOpenDeleteBinModal(bin)}
                            disabled={isActive}
                            title={
                              isActive
                                ? "Active intake bin cannot be deleted. Set another bin as active first."
                                : `Delete cohort bin '${bin.name}'`
                            }
                            className={`p-2 rounded-xl border transition-colors flex items-center justify-center ${
                              isActive
                                ? "opacity-30 cursor-not-allowed border-[#E9E7E1] bg-[#F5F5F5] text-[#999999]"
                                : "border-[#E9E7E1] bg-white text-red-600 hover:bg-red-50 hover:border-red-200"
                            }`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* SECTION 1.5: CAREER PATHS & ROLES MANAGER (ON/OFF + BIN MAPPING + ADD ROLE) */}
            {formSettings && (
              <div className="p-6 rounded-3xl border border-[#E9E7E1] bg-white shadow-sm space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#E9E7E1]">
                  <div>
                    <h3 className="text-sm font-semibold text-[#0B0C0E]">
                      Career Paths &amp; Department Roles Manager
                    </h3>
                    <p className="text-[11px] text-[#737883]">
                      Turn individual career paths ON/OFF, add new roles, and see or change which bin each department&apos;s data routes into.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setNewRoleTargetBinId(formSettings.activeBinId || formSettings.bins[0]?.id || "bin-1");
                      setNewRoleModalOpen(true);
                    }}
                    className="px-3.5 py-2 rounded-xl bg-[#2F5BFF] hover:bg-[#2563EB] text-white text-xs font-semibold shadow-xs transition-colors flex items-center gap-1.5 shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add New Role</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {(formSettings.roles || []).map((role) => {
                    const effectiveBinId = role.targetBinId || formSettings.activeBinId;
                    const isSelected = studioRole === role.roleId;
                    return (
                      <div
                        key={role.roleId}
                        className={`p-4 rounded-2xl border transition-all flex flex-col justify-between gap-3 ${
                          isSelected
                            ? "border-[#2F5BFF] bg-[#2F5BFF]/[0.03]"
                            : "border-[#E9E7E1] bg-[#FAFAFA] hover:bg-white"
                        }`}
                      >
                        <div className="space-y-2">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="text-xs font-bold text-[#0B0C0E]">
                                  {role.roleTitle}
                                </span>
                                {role.badge && (
                                  <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-white border border-[#E9E7E1] text-[#60646C]">
                                    {role.badge}
                                  </span>
                                )}
                              </div>
                              <span className="text-[11px] text-[#737883] block mt-0.5">
                                Dept: {role.department || role.roleTitle}
                              </span>
                            </div>

                            <button
                              type="button"
                              onClick={() => toggleRoleOpen(role.roleId)}
                              className={`px-2.5 py-1 rounded-lg text-[10px] font-mono font-semibold transition-all flex items-center gap-1 shrink-0 ${
                                role.isOpen
                                  ? "bg-emerald-100 text-emerald-800 hover:bg-emerald-200"
                                  : "bg-rose-100 text-rose-800 hover:bg-rose-200"
                              }`}
                            >
                              {role.isOpen ? <Unlock className="w-3 h-3" /> : <Lock className="w-3 h-3" />}
                              <span>{role.isOpen ? "ON" : "OFF"}</span>
                            </button>
                          </div>

                          {role.eligibleBranches && role.eligibleBranches.length > 0 && (
                            <p className="text-[11px] text-[#4A4E57]">
                              Eligible: <strong>{role.eligibleBranches.join(", ")}</strong>
                            </p>
                          )}

                          <div>
                            <label className="block text-[10px] font-mono uppercase text-[#737883] mb-1">
                              Connected Destination Bin
                            </label>
                            <select
                              value={effectiveBinId}
                              onChange={(e) => handleUpdateRoleTargetBin(role.roleId, e.target.value)}
                              className="w-full px-2.5 py-1.5 rounded-lg border border-[#E9E7E1] bg-white text-[11px] text-[#0B0C0E] focus:outline-none"
                            >
                              {binsList.map((b) => (
                                <option key={b.id} value={b.id}>
                                  {b.name} ({b.id})
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>

                        <div className="flex items-center justify-between pt-2 border-t border-[#E9E7E1]">
                          <button
                            type="button"
                            onClick={() => setStudioRole(role.roleId)}
                            className={`text-[11px] font-semibold ${
                              isSelected ? "text-[#2F5BFF]" : "text-[#4A4E57] hover:text-[#0B0C0E]"
                            }`}
                          >
                            {isSelected ? "Editing Form ↓" : "Edit Form Fields →"}
                          </button>

                          {role.isCustomRole && (
                            <button
                              type="button"
                              onClick={() => handleDeleteCustomRole(role.roleId)}
                              className="p-1 rounded text-red-500 hover:bg-red-50"
                              title="Delete custom role"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* SECTION 2: ROLE APPLICATION FORMS & DYNAMIC FIELD STUDIO */}
            {(() => {
              const activeRole = getActiveRoleConfig(studioRole);
              if (!formSettings || !activeRole) return null;
              return (
                <div className="p-6 rounded-3xl border border-[#E9E7E1] bg-white shadow-sm space-y-6">
                  {/* Role Sub-Tabs & Role Open/Close Switch */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#E9E7E1]">
                    <div className="flex items-center gap-2 flex-wrap">
                      {(formSettings.roles || []).map((r) => (
                        <button
                          key={r.roleId}
                          type="button"
                          onClick={() => setStudioRole(r.roleId)}
                          className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-all ${
                            studioRole === r.roleId
                              ? "bg-[#2F5BFF] text-white shadow-sm"
                              : "bg-[#FAFAFA] text-[#4A4E57] hover:bg-[#F0EFEB]"
                          }`}
                        >
                          {r.roleTitle}
                        </button>
                      ))}
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <span className="text-xs text-[#737883]">
                        Role Status: <strong>{activeRole.isOpen ? "OPEN" : "CLOSED"}</strong>
                      </span>
                      <button
                        type="button"
                        onClick={() => toggleRoleOpen(activeRole.roleId)}
                        className={`px-3.5 py-1.5 rounded-xl text-xs font-mono font-semibold transition-all flex items-center gap-1.5 ${
                          activeRole.isOpen
                            ? "bg-emerald-100 text-emerald-800 hover:bg-emerald-200"
                            : "bg-rose-100 text-rose-800 hover:bg-rose-200"
                        }`}
                      >
                        {activeRole.isOpen ? <Unlock className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
                        <span>{activeRole.isOpen ? "Turn Form OFF" : "Turn Form ON"}</span>
                      </button>
                    </div>
                  </div>

                  {/* Role Header Info */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 rounded-2xl border border-[#E9E7E1] bg-[#FAFAFA]">
                    <div>
                      <label className="block text-[10px] font-mono uppercase text-[#737883] mb-1">
                        Role Headline
                      </label>
                      <input
                        type="text"
                        value={activeRole.headline}
                        onChange={(e) => {
                          setFormSettings(
                            updateRoleInSettings(formSettings, activeRole.roleId, (r) => ({
                              ...r,
                              headline: e.target.value,
                            }))
                          );
                        }}
                        className="w-full px-3 py-1.5 rounded-xl border border-[#E9E7E1] bg-white text-xs font-medium text-[#0B0C0E]"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-mono uppercase text-[#737883] mb-1">
                        Message Shown When Application is Closed
                      </label>
                      <input
                        type="text"
                        value={activeRole.closedMessage}
                        onChange={(e) => {
                          setFormSettings(
                            updateRoleInSettings(formSettings, activeRole.roleId, (r) => ({
                              ...r,
                              closedMessage: e.target.value,
                            }))
                          );
                        }}
                        className="w-full px-3 py-1.5 rounded-xl border border-[#E9E7E1] bg-white text-xs font-medium text-[#0B0C0E]"
                      />
                    </div>
                  </div>

                  {/* Field Configuration Header & Action */}
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="text-sm font-semibold text-[#0B0C0E]">Form Field Requirements &amp; Steps</h4>
                      <p className="text-xs text-[#737883]">
                        Toggle field visibility and mark requirements as mandatory so candidates cannot go to the next step without filling.
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setNewFieldStep(6);
                        setCustomFieldModalOpen(true);
                      }}
                      className="px-3.5 py-1.5 rounded-xl border border-[#2F5BFF] bg-[#2F5BFF]/10 text-[#2F5BFF] hover:bg-[#2F5BFF] hover:text-white text-xs font-medium transition-all flex items-center gap-1.5"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>+ Add Custom Question</span>
                    </button>
                  </div>

                  {/* Step-by-Step Fields Studio */}
                  <div className="space-y-6">
                    {[1, 2, 3, 4, 5, 6, 7].map((stepNumber) => {
                      const stepFields = activeRole.fields.filter((f) => f.step === stepNumber);
                      if (stepFields.length === 0 && stepNumber !== 6) return null;

                      const stepLabels: Record<number, string> = {
                        1: "Step 1: Personal & Identification Details",
                        2: "Step 2: Academic Qualifications",
                        3: "Step 3: Target Role & Position Track",
                        4: "Step 4: Technical Skills & Profile Links",
                        5: "Step 5: Relocation & In-person Presence",
                        6: "Step 6: Custom Role Questions & Assessments",
                        7: "Step 7: Curriculum Vitae / Resume Document",
                      };

                      return (
                        <div key={stepNumber} className="border border-[#E9E7E1] rounded-2xl overflow-hidden bg-white">
                          <div className="px-4 py-2.5 bg-[#FAFAFA] border-b border-[#E9E7E1] flex items-center justify-between">
                            <span className="font-mono text-xs font-bold text-[#0B0C0E]">
                              {stepLabels[stepNumber] || `Step ${stepNumber}`}
                            </span>
                            <span className="text-[11px] text-[#737883] font-mono">
                              {stepFields.length} field{stepFields.length !== 1 ? "s" : ""}
                            </span>
                          </div>

                          {stepFields.length === 0 ? (
                            <div className="p-4 text-center text-xs text-[#737883]">
                              No custom questions added yet. Click &quot;+ Add Custom Question&quot; above to add questions for this step.
                            </div>
                          ) : (
                            <div className="divide-y divide-[#E9E7E1]">
                              {stepFields.map((field) => (
                                <div
                                  key={field.id}
                                  className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#FAFAFA]/60 transition-colors"
                                >
                                  <div className="space-y-0.5">
                                    <div className="flex items-center gap-2">
                                      <span className="text-xs font-semibold text-[#0B0C0E]">{field.label}</span>
                                      {field.required && (
                                        <span className="text-rose-500 font-bold" title="Required field">*</span>
                                      )}
                                      <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-[#F0EFEB] text-[#737883]">
                                        {field.id}
                                      </span>
                                      <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200">
                                        {field.type}
                                      </span>
                                      {field.isCustom && (
                                        <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-purple-50 text-purple-700 border border-purple-200">
                                          Custom
                                        </span>
                                      )}
                                    </div>
                                    {field.placeholder && (
                                      <p className="text-[11px] text-[#737883]">Placeholder: {field.placeholder}</p>
                                    )}
                                    {field.type === "select" && (
                                      <div className="pt-1 flex items-center gap-2">
                                        <span className="text-[10px] font-mono text-[#737883] shrink-0">
                                          Options:
                                        </span>
                                        <input
                                          type="text"
                                          value={(field.options || []).join(", ")}
                                          onChange={(e) => {
                                            const opts = e.target.value
                                              .split(",")
                                              .map((s) => s.trim())
                                              .filter(Boolean);
                                            setFormSettings(
                                              updateRoleInSettings(formSettings, activeRole.roleId, (r) => ({
                                                ...r,
                                                fields: r.fields.map((f) =>
                                                  f.id === field.id ? { ...f, options: opts } : f
                                                ),
                                              }))
                                            );
                                          }}
                                          placeholder="Comma-separated options"
                                          className="w-full max-w-sm px-2 py-1 rounded-lg border border-[#E9E7E1] bg-white text-[11px] text-[#0B0C0E]"
                                        />
                                      </div>
                                    )}
                                  </div>

                                  <div className="flex items-center gap-4 shrink-0">
                                    <label className="flex items-center gap-2 cursor-pointer text-xs">
                                      <input
                                        type="checkbox"
                                        checked={field.enabled}
                                        onChange={() => toggleFieldEnabled(activeRole.roleId, field.id)}
                                        className="rounded border-[#E9E7E1] text-[#2F5BFF] focus:ring-0"
                                      />
                                      <span className={field.enabled ? "text-[#0B0C0E] font-medium" : "text-[#737883]"}>
                                        Visible in Form
                                      </span>
                                    </label>

                                    <label className="flex items-center gap-2 cursor-pointer text-xs">
                                      <input
                                        type="checkbox"
                                        checked={field.required}
                                        onChange={() => toggleFieldRequired(activeRole.roleId, field.id)}
                                        className="rounded border-[#E9E7E1] text-rose-600 focus:ring-0"
                                      />
                                      <span className={field.required ? "text-rose-600 font-semibold" : "text-[#737883]"}>
                                        Mandatory (* Required to proceed)
                                      </span>
                                    </label>

                                    {field.isCustom && (
                                      <button
                                        type="button"
                                        onClick={() => handleDeleteCustomField(activeRole.roleId, field.id)}
                                        className="p-1 rounded text-red-500 hover:bg-red-50 transition-colors"
                                        title="Delete custom question"
                                      >
                                        <Trash2 className="w-3.5 h-3.5" />
                                      </button>
                                    )}
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {/* Bottom Save Action Button */}
                  <div className="pt-4 border-t border-[#E9E7E1] flex justify-end">
                    <button
                      type="button"
                      onClick={() => handleSaveSettings()}
                      disabled={formSettingsSaving}
                      className="px-6 py-3 rounded-xl bg-[#0B0C0E] hover:bg-black text-white text-xs font-semibold shadow-sm transition-all flex items-center gap-2 disabled:opacity-50"
                    >
                      {formSettingsSaving ? (
                        <RefreshCw className="w-4 h-4 animate-spin text-[#2F5BFF]" />
                      ) : (
                        <Check className="w-4 h-4 text-emerald-400" />
                      )}
                      <span>{formSettingsSaving ? "Saving Configuration..." : "Save All Form Configuration"}</span>
                    </button>
                  </div>
                </div>
              );
            })()}
          </div>
        )}
      </main>

      {/* =========================================================================
          APPLICANT DETAIL DRAWER / MODAL
      ========================================================================= */}
      {selectedApp && (
        <div className="fixed inset-0 z-50 flex items-center justify-end bg-black/40 backdrop-blur-sm">
          <div className="w-full max-w-2xl h-full bg-white border-l border-[#E9E7E1] flex flex-col justify-between shadow-2xl overflow-y-auto animate-in slide-in-from-right duration-300">
            {/* Drawer Header */}
            <div className="p-6 border-b border-[#E9E7E1] sticky top-0 bg-white z-10 flex items-center justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-bold text-[#2F5BFF]">
                    {selectedApp.application.application_reference}
                  </span>
                  {renderStatusBadge(selectedApp.application.application_status)}
                </div>
                <h3 className="text-xl font-semibold text-[#0B0C0E] mt-1">
                  {selectedApp.application.full_name}
                </h3>
              </div>

              <button
                onClick={() => setSelectedApp(null)}
                className="w-8 h-8 rounded-full border border-[#E9E7E1] flex items-center justify-center text-[#737883] hover:text-[#0B0C0E]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Drawer Body */}
            <div className="p-6 space-y-6 flex-1">
              {/* Contact & Personal */}
              <div className="p-4 rounded-2xl border border-[#E9E7E1] bg-[#FAFAFA] space-y-3">
                <span className="font-mono text-[10px] uppercase text-[#737883] tracking-wide block font-semibold">
                  Contact Channels
                </span>
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <span className="text-[#737883] block">Email:</span>
                    <a
                      href={`mailto:${selectedApp.application.email}`}
                      className="font-mono text-[#0B0C0E] hover:underline"
                    >
                      {selectedApp.application.email}
                    </a>
                  </div>
                  <div>
                    <span className="text-[#737883] block">Mobile:</span>
                    <span className="font-mono text-[#0B0C0E]">{selectedApp.application.mobile}</span>
                  </div>
                  <div>
                    <span className="text-[#737883] block">Roll Number:</span>
                    <span className="font-mono text-[#0B0C0E]">
                      {selectedApp.application.college_roll_number}
                    </span>
                  </div>
                  <div>
                    <span className="text-[#737883] block">College:</span>
                    <span className="text-[#0B0C0E]">
                      {selectedApp.application.college_name || "N/A"}
                    </span>
                  </div>
                </div>
              </div>

              {/* Academics & Positions */}
              <div className="p-4 rounded-2xl border border-[#E9E7E1] bg-[#FAFAFA] space-y-3">
                <span className="font-mono text-[10px] uppercase text-[#737883] tracking-wide block font-semibold">
                  Academic &amp; Role Credentials
                </span>
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <span className="text-[#737883] block">Branch / Specialization:</span>
                    <span className="font-medium text-[#0B0C0E]">
                      {selectedApp.application.branch || selectedApp.application.mba_specialization || "N/A"}
                    </span>
                  </div>
                  <div>
                    <span className="text-[#737883] block">CGPA / Percentage:</span>
                    <span className="font-mono font-medium text-[#0B0C0E]">
                      {selectedApp.application.current_cgpa || selectedApp.application.current_percentage || "N/A"}
                    </span>
                  </div>
                  <div>
                    <span className="text-[#737883] block">Graduation Batch:</span>
                    <span className="font-mono text-[#0B0C0E]">
                      {selectedApp.application.graduation_year}
                    </span>
                  </div>
                  <div>
                    <span className="text-[#737883] block">Relocate to Hyderabad:</span>
                    <span className="font-medium text-[#0B0C0E]">
                      {selectedApp.application.relocation_willingness}
                    </span>
                  </div>
                </div>

                <div className="pt-2 border-t border-[#E9E7E1]">
                  <span className="text-[#737883] text-xs block mb-1">Applied Roles:</span>
                  <div className="flex flex-wrap gap-1.5">
                    {(selectedApp.positions || []).map((p: string, i: number) => (
                      <span
                        key={i}
                        className="px-2 py-0.5 rounded-md bg-white border border-[#E9E7E1] text-xs font-medium text-[#0B0C0E]"
                      >
                        {p}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {/* Skills & Portfolio Links */}
              <div className="p-4 rounded-2xl border border-[#E9E7E1] bg-white space-y-3">
                <span className="font-mono text-[10px] uppercase text-[#737883] tracking-wide block font-semibold">
                  Skills, Portfolio &amp; Experience
                </span>

                <div className="text-xs space-y-2">
                  <div>
                    <span className="text-[#737883] block">Skills / Strengths:</span>
                    <p className="text-[#0B0C0E] mt-0.5 leading-relaxed">
                      {selectedApp.application.technical_skills || selectedApp.application.skills_strengths || "N/A"}
                    </p>
                  </div>

                  {selectedApp.application.previous_experience && (
                    <div>
                      <span className="text-[#737883] block">Previous Experience:</span>
                      <p className="text-[#0B0C0E] mt-0.5 leading-relaxed">
                        {selectedApp.application.previous_experience}
                      </p>
                    </div>
                  )}

                  <div className="flex gap-4 pt-2">
                    {selectedApp.application.github_url && (
                      <a
                        href={selectedApp.application.github_url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-xs text-[#2F5BFF] hover:underline"
                      >
                        <span>GitHub Profile</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                    {selectedApp.application.linkedin_url && (
                      <a
                        href={selectedApp.application.linkedin_url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-xs text-[#2F5BFF] hover:underline"
                      >
                        <span>LinkedIn Profile</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                </div>
              </div>

              {/* Resume Download / Preview Section */}
              <div className="p-4 rounded-2xl border border-[#E9E7E1] bg-[#FAFAFA] flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <FileText className="w-6 h-6 text-[#2F5BFF]" />
                  <div>
                    <span className="text-xs font-semibold text-[#0B0C0E] block">
                      Applicant Resume Document
                    </span>
                    <span className="font-mono text-[10px] text-[#737883]">
                      Secure Private R2 Storage
                    </span>
                  </div>
                </div>

                {selectedApp.application.resume_object_key ? (
                  <a
                    href={`/api/ca/admin/applications/${selectedApp.application.id}/resume`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0B0C0E] text-white text-xs font-medium hover:bg-black transition-colors"
                  >
                    <span>View / Download Resume</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                ) : (
                  <span className="text-xs text-[#737883] font-mono">No resume attached</span>
                )}
              </div>

              {/* Status Update Control */}
              <div className="p-4 rounded-2xl border border-[#E9E7E1] bg-white space-y-3">
                <span className="font-mono text-[10px] uppercase text-[#737883] tracking-wide block font-semibold">
                  Update Application Status
                </span>
                <div className="flex gap-2">
                  <select
                    value={newStatus}
                    onChange={(e) => setNewStatus(e.target.value)}
                    className="flex-1 px-3 py-2 rounded-xl border border-[#E9E7E1] text-xs font-medium text-[#0B0C0E] bg-[#FAFAFA]"
                  >
                    <option value="Submitted">Submitted</option>
                    <option value="Under Review">Under Review</option>
                    <option value="Shortlisted">Shortlisted</option>
                    <option value="Interview">Interview</option>
                    <option value="Selected">Selected</option>
                    <option value="Rejected">Rejected</option>
                  </select>

                  <button
                    onClick={handleStatusUpdate}
                    disabled={statusUpdating || newStatus === selectedApp.application.application_status}
                    className="px-4 py-2 rounded-xl bg-[#0B0C0E] text-white text-xs font-semibold hover:bg-black transition-all disabled:opacity-40"
                  >
                    {statusUpdating ? "Saving..." : "Commit Status"}
                  </button>
                </div>
              </div>

              {/* Admin Notes Section */}
              <div className="p-4 rounded-2xl border border-[#E9E7E1] bg-white space-y-3">
                <span className="font-mono text-[10px] uppercase text-[#737883] tracking-wide block font-semibold flex items-center gap-1.5">
                  <MessageSquare className="w-3.5 h-3.5 text-[#2F5BFF]" />
                  <span>Admin Evaluation Notes</span>
                </span>

                <form onSubmit={handleAddNote} className="space-y-2">
                  <textarea
                    rows={2}
                    value={newNote}
                    onChange={(e) => setNewNote(e.target.value)}
                    placeholder="Log internal interviewer impressions or evaluation notes..."
                    className="w-full px-3 py-2 rounded-xl border border-[#E9E7E1] text-xs text-[#0B0C0E] placeholder-[#737883] focus:outline-none focus:border-[#0B0C0E] resize-none"
                  />
                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={noteSubmitting || !newNote.trim()}
                      className="px-3 py-1.5 rounded-lg bg-[#0B0C0E] text-white text-xs font-medium disabled:opacity-40"
                    >
                      {noteSubmitting ? "Logging..." : "Add Note"}
                    </button>
                  </div>
                </form>

                {selectedApp.notes && selectedApp.notes.length > 0 && (
                  <div className="space-y-2 pt-2 divide-y divide-[#E9E7E1]">
                    {selectedApp.notes.map((n) => (
                      <div key={n.id} className="pt-2 text-xs">
                        <div className="flex justify-between font-mono text-[10px] text-[#737883]">
                          <span>{n.admin_id}</span>
                          <span>{new Date(n.created_at).toLocaleString()}</span>
                        </div>
                        <p className="text-[#0B0C0E] mt-0.5">{n.note}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Application Timeline Audit Log */}
              <div className="p-4 rounded-2xl border border-[#E9E7E1] bg-[#FAFAFA] space-y-3">
                <span className="font-mono text-[10px] uppercase text-[#737883] tracking-wide block font-semibold flex items-center gap-1.5">
                  <History className="w-3.5 h-3.5 text-[#737883]" />
                  <span>Audit History Timeline</span>
                </span>

                <div className="space-y-2 text-xs">
                  {selectedApp.events &&
                    selectedApp.events.map((ev) => (
                      <div key={ev.id} className="flex items-start gap-2.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#2F5BFF] mt-1.5 shrink-0" />
                        <div>
                          <p className="text-[#0B0C0E]">{ev.event_description}</p>
                          <span className="font-mono text-[10px] text-[#737883]">
                            {new Date(ev.created_at).toLocaleString()}
                          </span>
                        </div>
                      </div>
                    ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal Loading indicator */}
      {modalLoading && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/20 backdrop-blur-xs">
          <div className="bg-white p-4 rounded-xl border border-[#E9E7E1] shadow-lg flex items-center gap-2 text-xs font-mono">
            <RefreshCw className="w-4 h-4 animate-spin text-[#2F5BFF]" />
            <span>Loading applicant dossier...</span>
          </div>
        </div>
      )}

      {/* CREATE NEW BIN MODAL */}
      {newBinModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
          <div className="w-full max-w-md bg-white rounded-3xl border border-[#E9E7E1] p-6 shadow-2xl space-y-5 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between pb-3 border-b border-[#E9E7E1]">
              <div className="flex items-center gap-2">
                <FolderArchive className="w-4 h-4 text-[#2F5BFF]" />
                <h3 className="text-sm font-bold text-[#0B0C0E]">Create New Intake Cohort Bin</h3>
              </div>
              <button onClick={() => setNewBinModalOpen(false)} className="text-[#737883] hover:text-[#0B0C0E]">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateBin} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#0B0C0E] mb-1">
                  Cohort / Bin Name *
                </label>
                <input
                  type="text"
                  required
                  value={newBinName}
                  onChange={(e) => setNewBinName(e.target.value)}
                  placeholder="e.g. Spring 2027 Walk-in Drive"
                  className="w-full px-3 py-2 rounded-xl border border-[#E9E7E1] bg-[#FAFAFA] text-xs text-[#0B0C0E] focus:outline-none focus:border-[#0B0C0E]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#0B0C0E] mb-1">
                  Description / Purpose
                </label>
                <textarea
                  rows={2}
                  value={newBinDesc}
                  onChange={(e) => setNewBinDesc(e.target.value)}
                  placeholder="e.g. Intake cohort for Spring 2027 recruitment cycle"
                  className="w-full px-3 py-2 rounded-xl border border-[#E9E7E1] bg-[#FAFAFA] text-xs text-[#0B0C0E] focus:outline-none focus:border-[#0B0C0E] resize-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#0B0C0E] mb-1">
                  Connected Department / Career Path
                </label>
                <select
                  value={newBinRole}
                  onChange={(e) => setNewBinRole(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#E9E7E1] bg-[#FAFAFA] text-xs text-[#0B0C0E] focus:outline-none"
                >
                  <option value="all">All Departments &amp; Career Paths</option>
                  {(formSettings?.roles || []).map((r) => (
                    <option key={r.roleId} value={r.roleId}>
                      {r.department || r.roleTitle} Only
                    </option>
                  ))}
                </select>
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setNewBinModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-[#E9E7E1] text-xs font-medium text-[#737883] hover:text-[#0B0C0E]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={newBinCreating || !newBinName.trim()}
                  className="px-5 py-2 rounded-xl bg-[#0B0C0E] text-white text-xs font-semibold hover:bg-black transition-colors disabled:opacity-50"
                >
                  {newBinCreating ? "Creating..." : "Create Bin"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DELETE BIN CONFIRMATION MODAL */}
      {deleteBinModalOpen && binToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-md bg-white rounded-3xl border border-[#E9E7E1] p-6 shadow-2xl space-y-5 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between pb-3 border-b border-[#E9E7E1]">
              <div className="flex items-center gap-2 text-red-600">
                <Trash2 className="w-4 h-4" />
                <h3 className="text-sm font-bold text-[#0B0C0E]">Delete Cohort Bin</h3>
              </div>
              <button
                onClick={() => {
                  setDeleteBinModalOpen(false);
                  setBinToDelete(null);
                }}
                className="text-[#737883] hover:text-[#0B0C0E]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3.5 rounded-2xl bg-red-50/60 border border-red-200/60 text-xs text-red-800 space-y-1.5">
              <p className="font-semibold flex items-center gap-1.5">
                <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
                <span>Permanent Deletion Warning</span>
              </p>
              <p className="leading-relaxed text-[11px] text-red-700">
                You are about to delete cohort bin <strong>&ldquo;{binToDelete.name}&rdquo;</strong> ({binToDelete.id}) containing <strong>{binToDelete.applicationCount || 0} candidate records</strong>.
              </p>
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-medium text-[#0B0C0E]">
                To confirm permanent deletion, please type{" "}
                <span className="font-mono font-bold text-red-600 bg-red-50 px-1.5 py-0.5 rounded border border-red-200">
                  {binToDelete.id === "bin-1" ? "DELETE KIET ARCHIVE" : "DELETE"}
                </span>{" "}
                below:
              </label>
              <input
                type="text"
                value={deleteConfirmText}
                onChange={(e) => setDeleteConfirmText(e.target.value)}
                placeholder={binToDelete.id === "bin-1" ? "Type DELETE KIET ARCHIVE" : "Type DELETE"}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E9E7E1] bg-[#FAFAFA] font-mono text-xs text-[#0B0C0E] focus:outline-none focus:border-red-500 focus:bg-white"
                autoFocus
              />
              {deleteBinError && (
                <p className="text-[11px] text-red-600 font-medium">{deleteBinError}</p>
              )}
            </div>

            <div className="pt-2 flex items-center justify-end gap-2 border-t border-[#E9E7E1]">
              <button
                type="button"
                onClick={() => {
                  setDeleteBinModalOpen(false);
                  setBinToDelete(null);
                }}
                className="px-4 py-2 rounded-xl border border-[#E9E7E1] text-xs font-medium text-[#737883] hover:text-[#0B0C0E]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDeleteBin}
                disabled={
                  binDeleting ||
                  deleteConfirmText.trim() !== (binToDelete.id === "bin-1" ? "DELETE KIET ARCHIVE" : "DELETE")
                }
                className="px-5 py-2 rounded-xl bg-red-600 text-white text-xs font-semibold hover:bg-red-700 transition-colors disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1.5 shadow-sm"
              >
                {binDeleting ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Deleting Bin...</span>
                  </>
                ) : (
                  <>
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Permanently Delete Bin</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ADD CUSTOM FIELD MODAL */}
      {customFieldModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
          <div className="w-full max-w-lg bg-white rounded-3xl border border-[#E9E7E1] p-6 shadow-2xl space-y-5 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between pb-3 border-b border-[#E9E7E1]">
              <div className="flex items-center gap-2">
                <Plus className="w-4 h-4 text-[#2F5BFF]" />
                <h3 className="text-sm font-bold text-[#0B0C0E]">Add Question to {studioRole.toUpperCase()} Form</h3>
              </div>
              <button onClick={() => setCustomFieldModalOpen(false)} className="text-[#737883] hover:text-[#0B0C0E]">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddCustomField} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="col-span-2">
                  <label className="block text-xs font-medium text-[#0B0C0E] mb-1">
                    Question / Field Label *
                  </label>
                  <input
                    type="text"
                    required
                    value={newFieldLabel}
                    onChange={(e) => setNewFieldLabel(e.target.value)}
                    placeholder="e.g. Portfolio Website or Kaggle Profile"
                    className="w-full px-3 py-2 rounded-xl border border-[#E9E7E1] bg-[#FAFAFA] text-xs text-[#0B0C0E] focus:outline-none focus:border-[#0B0C0E]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#0B0C0E] mb-1">
                    Input Field Type
                  </label>
                  <select
                    value={newFieldType}
                    onChange={(e) => setNewFieldType(e.target.value as "text" | "number" | "select" | "textarea" | "url")}
                    className="w-full px-3 py-2 rounded-xl border border-[#E9E7E1] bg-[#FAFAFA] text-xs text-[#0B0C0E] focus:outline-none"
                  >
                    <option value="text">Single Line Text</option>
                    <option value="textarea">Multi-line Paragraph</option>
                    <option value="number">Numeric</option>
                    <option value="url">Web Link (URL)</option>
                    <option value="select">Dropdown Selection</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#0B0C0E] mb-1">
                    Form Step Placement
                  </label>
                  <select
                    value={newFieldStep}
                    onChange={(e) => setNewFieldStep(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-[#E9E7E1] bg-[#FAFAFA] text-xs text-[#0B0C0E] focus:outline-none"
                  >
                    <option value={1}>Step 1: Personal</option>
                    <option value={2}>Step 2: Academics</option>
                    <option value={3}>Step 3: Position</option>
                    <option value={4}>Step 4: Skills</option>
                    <option value={5}>Step 5: Relocation</option>
                    <option value={6}>Step 6: Custom Questions</option>
                  </select>
                </div>

                <div className="col-span-2">
                  <label className="block text-xs font-medium text-[#0B0C0E] mb-1">
                    Placeholder Text (Optional)
                  </label>
                  <input
                    type="text"
                    value={newFieldPlaceholder}
                    onChange={(e) => setNewFieldPlaceholder(e.target.value)}
                    placeholder="e.g. https://portfolio.dev or Enter details..."
                    className="w-full px-3 py-2 rounded-xl border border-[#E9E7E1] bg-[#FAFAFA] text-xs text-[#0B0C0E] focus:outline-none focus:border-[#0B0C0E]"
                  />
                </div>

                {newFieldType === "select" && (
                  <div className="col-span-2">
                    <label className="block text-xs font-medium text-[#0B0C0E] mb-1">
                      Options (Comma-separated) *
                    </label>
                    <input
                      type="text"
                      value={newFieldOptions}
                      onChange={(e) => setNewFieldOptions(e.target.value)}
                      placeholder="e.g. Option A, Option B, Option C"
                      className="w-full px-3 py-2 rounded-xl border border-[#E9E7E1] bg-[#FAFAFA] text-xs text-[#0B0C0E] focus:outline-none focus:border-[#0B0C0E]"
                    />
                  </div>
                )}

                <div className="col-span-2 pt-2">
                  <label className="flex items-center gap-2 cursor-pointer p-3 rounded-xl border border-rose-200 bg-rose-50/50">
                    <input
                      type="checkbox"
                      checked={newFieldRequired}
                      onChange={(e) => setNewFieldRequired(e.target.checked)}
                      className="rounded border-rose-300 text-rose-600 focus:ring-0"
                    />
                    <div>
                      <span className="text-xs font-bold text-rose-700 block">
                        Mandatory Requirement (* Required)
                      </span>
                      <span className="text-[11px] text-rose-600">
                        Candidates will not be allowed to go to the next step without answering this field.
                      </span>
                    </div>
                  </label>
                </div>
              </div>

              <div className="pt-2 flex justify-end gap-2 border-t border-[#E9E7E1]">
                <button
                  type="button"
                  onClick={() => setCustomFieldModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-[#E9E7E1] text-xs font-medium text-[#737883] hover:text-[#0B0C0E]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!newFieldLabel.trim()}
                  className="px-5 py-2 rounded-xl bg-[#2F5BFF] hover:bg-[#2563EB] text-white text-xs font-semibold shadow-xs transition-colors disabled:opacity-50"
                >
                  Add Field to Form
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* ADD NEW ROLE MODAL */}
      {newRoleModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
          <div className="w-full max-w-lg bg-white rounded-3xl border border-[#E9E7E1] p-6 shadow-2xl space-y-5 animate-in fade-in zoom-in-95 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-[#E9E7E1]">
              <div className="flex items-center gap-2">
                <Plus className="w-4 h-4 text-[#2F5BFF]" />
                <h3 className="text-sm font-bold text-[#0B0C0E]">Add New Career Path / Role</h3>
              </div>
              <button onClick={() => setNewRoleModalOpen(false)} className="text-[#737883] hover:text-[#0B0C0E]">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateNewRole} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#0B0C0E] mb-1">
                    Role Title *
                  </label>
                  <input
                    type="text"
                    required
                    value={newRoleTitle}
                    onChange={(e) => setNewRoleTitle(e.target.value)}
                    placeholder="e.g. Saadhyam QA Engineer"
                    className="w-full px-3 py-2 rounded-xl border border-[#E9E7E1] bg-[#FAFAFA] text-xs text-[#0B0C0E]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#0B0C0E] mb-1">
                    Department Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={newRoleDepartment}
                    onChange={(e) => setNewRoleDepartment(e.target.value)}
                    placeholder="e.g. Saadhyam Development"
                    className="w-full px-3 py-2 rounded-xl border border-[#E9E7E1] bg-[#FAFAFA] text-xs text-[#0B0C0E]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#0B0C0E] mb-1">
                    Badge Label
                  </label>
                  <input
                    type="text"
                    value={newRoleBadge}
                    onChange={(e) => setNewRoleBadge(e.target.value)}
                    placeholder="e.g. Developer, Sales, Hardware"
                    className="w-full px-3 py-2 rounded-xl border border-[#E9E7E1] bg-[#FAFAFA] text-xs text-[#0B0C0E]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#0B0C0E] mb-1">
                    Destination Cohort Bin
                  </label>
                  <select
                    value={newRoleTargetBinId}
                    onChange={(e) => setNewRoleTargetBinId(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#E9E7E1] bg-[#FAFAFA] text-xs text-[#0B0C0E]"
                  >
                    {binsList.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name} ({b.id})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#0B0C0E] mb-1">
                  Eligible Branches (comma-separated)
                </label>
                <input
                  type="text"
                  value={newRoleBranches}
                  onChange={(e) => setNewRoleBranches(e.target.value)}
                  placeholder="e.g. CSE, AI & DS, IT"
                  className="w-full px-3 py-2 rounded-xl border border-[#E9E7E1] bg-[#FAFAFA] text-xs text-[#0B0C0E]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#0B0C0E] mb-1">
                  Key Focus Skills (comma-separated)
                </label>
                <input
                  type="text"
                  value={newRoleSkills}
                  onChange={(e) => setNewRoleSkills(e.target.value)}
                  placeholder="e.g. TypeScript, Next.js, Python"
                  className="w-full px-3 py-2 rounded-xl border border-[#E9E7E1] bg-[#FAFAFA] text-xs text-[#0B0C0E]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#0B0C0E] mb-1">
                  Role Headline
                </label>
                <input
                  type="text"
                  value={newRoleHeadline}
                  onChange={(e) => setNewRoleHeadline(e.target.value)}
                  placeholder="e.g. Build autonomous AI agent systems"
                  className="w-full px-3 py-2 rounded-xl border border-[#E9E7E1] bg-[#FAFAFA] text-xs text-[#0B0C0E]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#0B0C0E] mb-1">
                  Role Description
                </label>
                <textarea
                  rows={2}
                  value={newRoleDescription}
                  onChange={(e) => setNewRoleDescription(e.target.value)}
                  placeholder="Brief summary shown on the Careers page..."
                  className="w-full px-3 py-2 rounded-xl border border-[#E9E7E1] bg-[#FAFAFA] text-xs text-[#0B0C0E] resize-none"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2 border-t border-[#E9E7E1]">
                <button
                  type="button"
                  onClick={() => setNewRoleModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-[#E9E7E1] text-xs font-medium text-[#737883] hover:text-[#0B0C0E]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!newRoleTitle.trim()}
                  className="px-5 py-2 rounded-xl bg-[#2F5BFF] hover:bg-[#2563EB] text-white text-xs font-semibold shadow-xs transition-colors disabled:opacity-50"
                >
                  Create &amp; Enable Role
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* CONFIRMATION MODAL FOR ON/OFF & BIN CHANGES */}
      {confirmAction && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
          <div className="w-full max-w-md bg-white rounded-3xl border border-[#E9E7E1] p-6 shadow-2xl space-y-5 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between pb-3 border-b border-[#E9E7E1]">
              <h3 className="text-sm font-bold text-[#0B0C0E]">{confirmAction.title}</h3>
              <button
                type="button"
                disabled={confirmBusy}
                onClick={() => setConfirmAction(null)}
                className="text-[#737883] hover:text-[#0B0C0E]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-[#4A4E57] leading-relaxed">{confirmAction.message}</p>

            <div className="pt-2 flex justify-end gap-2 border-t border-[#E9E7E1]">
              <button
                type="button"
                disabled={confirmBusy}
                onClick={() => setConfirmAction(null)}
                className="px-4 py-2 rounded-xl border border-[#E9E7E1] text-xs font-medium text-[#737883] hover:text-[#0B0C0E] disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={confirmBusy}
                onClick={async () => {
                  setConfirmBusy(true);
                  try {
                    await confirmAction.onConfirm();
                    setConfirmAction(null);
                  } finally {
                    setConfirmBusy(false);
                  }
                }}
                className={`px-5 py-2 rounded-xl text-white text-xs font-semibold shadow-xs transition-colors flex items-center gap-1.5 disabled:opacity-50 ${
                  confirmAction.tone === "danger"
                    ? "bg-rose-600 hover:bg-rose-700"
                    : confirmAction.tone === "success"
                    ? "bg-emerald-600 hover:bg-emerald-700"
                    : "bg-[#2F5BFF] hover:bg-[#2563EB]"
                }`}
              >
                {confirmBusy && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
                <span>{confirmBusy ? "Saving..." : confirmAction.confirmLabel}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
