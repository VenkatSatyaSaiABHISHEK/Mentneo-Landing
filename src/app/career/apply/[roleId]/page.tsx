"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import Logo from "@/components/ui/Logo";
import {
  ArrowLeft,
  ArrowRight,
  UploadCloud,
  FileText,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Lock,
  ShieldCheck,
  X,
} from "lucide-react";

interface FormFieldConfig {
  id: string;
  label: string;
  type: string;
  placeholder?: string;
  step: number;
  enabled: boolean;
  required: boolean;
  options?: string[];
  isCustom?: boolean;
  helpText?: string;
}

interface RoleFormConfig {
  isOpen: boolean;
  roleId: string;
  roleTitle: string;
  department?: string;
  badge?: string;
  eligibleBranches?: string[];
  headline: string;
  description: string;
  targetBinId: string;
  closedMessage: string;
  fields: FormFieldConfig[];
}

const STEPS = [
  { step: 1, title: "Personal" },
  { step: 2, title: "Academics" },
  { step: 3, title: "Position" },
  { step: 4, title: "Skills" },
  { step: 5, title: "Relocation" },
  { step: 6, title: "Custom Questions" },
  { step: 7, title: "Resume & Submit" },
];

export default function DynamicRoleApplyPage() {
  const params = useParams();
  const roleId = typeof params?.roleId === "string" ? params.roleId : "";

  const [config, setConfig] = useState<RoleFormConfig | null>(null);
  const [loadingConfig, setLoadingConfig] = useState(true);
  const [notFoundError, setNotFoundError] = useState(false);

  const [currentStep, setCurrentStep] = useState(1);
  const [values, setValues] = useState<Record<string, string>>({
    graduationYear: "2026",
    relocationWillingness: "",
  });
  const [resumeFile, setResumeFile] = useState<File | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [stepError, setStepError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submissionResult, setSubmissionResult] = useState<{
    reference: string;
    submittedAt: string;
    cohortName?: string;
    department?: string;
  } | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!roleId) return;
    async function fetchConfig() {
      try {
        setLoadingConfig(true);
        const res = await fetch(`/api/career/form-config?role=${encodeURIComponent(roleId)}&t=${Date.now()}`, {
          cache: "no-store",
        });
        if (res.status === 404) {
          setNotFoundError(true);
          return;
        }
        if (res.ok) {
          const json = await res.json();
          const d: RoleFormConfig = json.data || json.roleConfig;
          if (json.success && d) {
            setConfig(d);
            // Initialize select defaults
            const init: Record<string, string> = { graduationYear: "2026" };
            for (const f of d.fields || []) {
              if (f.id === "positions") {
                init.positions = d.roleTitle;
              } else if (f.id === "branch" && f.options && f.options.length > 0) {
                init.branch = f.options[0];
              }
            }
            setValues((prev) => ({ ...init, ...prev }));
          }
        }
      } catch (err) {
        console.warn("Failed to load dynamic form config:", err);
      } finally {
        setLoadingConfig(false);
      }
    }
    fetchConfig();
  }, [roleId]);

  const setFieldValue = (id: string, val: string) => {
    setValues((prev) => ({ ...prev, [id]: val }));
    if (errors[id]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[id];
        return next;
      });
    }
    if (stepError) setStepError("");
  };

  // Determine which steps have at least one enabled field (always keep step 7 for submit)
  const activeSteps = STEPS.filter((s) => {
    if (s.step === 7) return true;
    return (config?.fields || []).some((f) => f.step === s.step && f.enabled);
  });

  const validateStep = (stepNum: number): boolean => {
    if (!config) return true;
    const stepFields = config.fields.filter((f) => f.step === stepNum && f.enabled);
    const newErrs: Record<string, string> = {};

    for (const f of stepFields) {
      if (f.id === "resume") {
        if (f.required && !resumeFile) {
          newErrs.resume = "Please upload your resume in PDF format (max 4 MB).";
        }
        continue;
      }

      const val = (values[f.id] || "").trim();
      if (f.required && !val) {
        newErrs[f.id] = `${f.label} is required.`;
        continue;
      }

      if (val && f.type === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val)) {
        newErrs[f.id] = "Please enter a valid email address.";
      }
    }

    if (Object.keys(newErrs).length > 0) {
      setErrors(newErrs);
      setStepError("Please fill in all required (*) fields before continuing.");
      return false;
    }

    setErrors({});
    setStepError("");
    return true;
  };

  const handleNext = () => {
    if (!validateStep(currentStep)) return;
    const idx = activeSteps.findIndex((s) => s.step === currentStep);
    if (idx >= 0 && idx < activeSteps.length - 1) {
      setCurrentStep(activeSteps[idx + 1].step);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const handlePrev = () => {
    const idx = activeSteps.findIndex((s) => s.step === currentStep);
    if (idx > 0) {
      setCurrentStep(activeSteps[idx - 1].step);
      setStepError("");
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.name.toLowerCase().endsWith(".pdf")) {
      setErrors((prev) => ({ ...prev, resume: "Only PDF documents (.pdf) are accepted." }));
      return;
    }
    if (file.size > 4 * 1024 * 1024) {
      setErrors((prev) => ({ ...prev, resume: "Resume file must be under 4.0 MB." }));
      return;
    }
    setResumeFile(file);
    setErrors((prev) => {
      const next = { ...prev };
      delete next.resume;
      return next;
    });
    setStepError("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateStep(currentStep) || !config) return;

    setSubmitting(true);
    setStepError("");

    try {
      const fd = new FormData();
      for (const [k, v] of Object.entries(values)) {
        if (k === "positions") {
          fd.append("positions", JSON.stringify([v || config.roleTitle]));
        } else {
          fd.append(k, v);
        }
      }
      if (!values.positions) {
        fd.append("positions", JSON.stringify([config.roleTitle]));
      }
      if (resumeFile) {
        fd.append("resume", resumeFile);
      }

      const res = await fetch(`/api/career/apply/${encodeURIComponent(roleId)}`, {
        method: "POST",
        body: fd,
      });

      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || "Failed to submit application");
      }

      setSubmissionResult({
        reference: json.reference || json.data?.reference,
        submittedAt: json.submittedAt || new Date().toISOString(),
        cohortName: json.cohortName || json.data?.cohortName,
        department: json.department || config.department || config.roleTitle,
      });
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err: unknown) {
      setStepError((err as Error).message || "Submission failed. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loadingConfig) {
    return (
      <div className="min-h-screen bg-white flex flex-col items-center justify-center p-6">
        <Loader2 className="w-6 h-6 animate-spin text-black mb-3" />
        <p className="text-xs font-mono text-[#666666]">Loading application form...</p>
      </div>
    );
  }

  if (notFoundError || !config) {
    return (
      <div className="min-h-screen bg-white flex flex-col items-center justify-center p-6 text-center space-y-4">
        <AlertCircle className="w-10 h-10 text-rose-500" />
        <h1 className="text-2xl font-medium text-black">Career Track Not Found</h1>
        <p className="text-sm text-[#666666] max-w-md">
          The requested career track does not exist or has been removed.
        </p>
        <Link
          href="/career"
          className="px-5 py-2.5 rounded-full bg-black text-white text-xs font-semibold"
        >
          Back to Careers
        </Link>
      </div>
    );
  }

  if (!config.isOpen) {
    return (
      <div className="min-h-screen bg-white flex flex-col items-center justify-center p-6 text-center space-y-5">
        <div className="w-14 h-14 rounded-2xl border border-[#E5E5E5] bg-[#FAFAFA] flex items-center justify-center">
          <Lock className="w-6 h-6 text-black" />
        </div>
        <h1 className="text-2xl sm:text-3xl font-normal text-black">{config.roleTitle}</h1>
        <p className="text-sm text-[#666666] max-w-md">{config.closedMessage}</p>
        <Link
          href="/career"
          className="px-5 py-2.5 rounded-full bg-black text-white text-xs font-semibold"
        >
          Return to Careers Portal
        </Link>
      </div>
    );
  }

  const stepFields = config.fields.filter((f) => f.step === currentStep && f.enabled);
  const currentActiveIdx = activeSteps.findIndex((s) => s.step === currentStep);
  const isLastStep = currentActiveIdx === activeSteps.length - 1;

  return (
    <div className="min-h-screen bg-white text-[#0B0C0E] flex flex-col justify-between selection:bg-black selection:text-white">
      <header className="border-b border-[#E9E7E1] py-4 px-6 bg-white sticky top-0 z-30">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <Link href="/career" className="flex items-center gap-2.5">
            <Logo variant="light" size="sm" showWordmark={true} showTagline={false} />
            <span className="hidden sm:inline-block pl-3 border-l border-[#E9E7E1] text-[11px] font-mono uppercase text-[#737883]">
              {config.department || config.roleTitle}
            </span>
          </Link>
          <Link
            href="/career"
            className="text-xs font-mono text-[#737883] hover:text-black flex items-center gap-1.5"
          >
            <span>Exit</span>
            <X className="w-3.5 h-3.5" />
          </Link>
        </div>
      </header>

      <main className="flex-1 max-w-3xl w-full mx-auto px-6 py-10">
        {submissionResult ? (
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            className="py-12 text-center space-y-6"
          >
            <div className="w-16 h-16 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto border border-emerald-200">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <div className="space-y-2">
              <span className="font-mono text-xs uppercase tracking-wider text-emerald-600 font-semibold">
                Application Registered
              </span>
              <h1 className="text-3xl font-normal text-black">
                Thank you for applying to {config.roleTitle}
              </h1>
              <p className="text-sm text-[#555555] max-w-md mx-auto">
                Your profile and resume have been logged in our {submissionResult.department} recruitment cohort.
              </p>
            </div>
            <div className="p-6 rounded-2xl border border-[#E9E7E1] bg-[#FAFAFA] max-w-md mx-auto space-y-2">
              <span className="font-mono text-[11px] uppercase tracking-wider text-[#737883]">
                Application Reference Code
              </span>
              <div className="font-mono text-2xl font-bold text-[#2F5BFF]">
                {submissionResult.reference}
              </div>
              {submissionResult.cohortName && (
                <p className="text-[11px] text-[#737883]">Cohort: {submissionResult.cohortName}</p>
              )}
            </div>
            <Link
              href="/career"
              className="inline-block px-6 py-3 rounded-full bg-black text-white text-xs font-semibold"
            >
              Return to Career Portal
            </Link>
          </motion.div>
        ) : (
          <div className="space-y-8">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                {config.badge && (
                  <span className="px-2.5 py-0.5 rounded-full bg-black text-white text-[11px] font-semibold">
                    {config.badge}
                  </span>
                )}
                {config.eligibleBranches && config.eligibleBranches.length > 0 && (
                  <span className="px-2.5 py-0.5 rounded-full border border-[#E5E5E5] bg-[#FAFAFA] text-[11px] text-[#555555]">
                    Eligible: {config.eligibleBranches.join(", ")}
                  </span>
                )}
              </div>
              <h1 className="text-3xl font-normal tracking-tight text-black">
                {config.roleTitle}
              </h1>
              <p className="text-sm text-[#555555]">{config.headline}</p>
            </div>

            {/* Stepper */}
            <div className="flex items-center gap-2 overflow-x-auto pb-2">
              {activeSteps.map((s, idx) => {
                const isActive = s.step === currentStep;
                const isDone = idx < currentActiveIdx;
                return (
                  <div
                    key={s.step}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap border ${
                      isActive
                        ? "bg-black text-white border-black"
                        : isDone
                        ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                        : "bg-[#FAFAFA] text-[#737883] border-[#E9E7E1]"
                    }`}
                  >
                    <span className="font-mono text-[10px]">0{idx + 1}</span>
                    <span>{s.title}</span>
                  </div>
                );
              })}
            </div>

            {stepError && (
              <div className="p-3.5 rounded-xl border border-rose-200 bg-rose-50 text-rose-700 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{stepError}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-6">
              <AnimatePresence mode="wait">
                <motion.div
                  key={currentStep}
                  initial={{ opacity: 0, x: 10 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -10 }}
                  transition={{ duration: 0.2 }}
                  className="p-6 sm:p-8 rounded-2xl border border-[#E5E5E5] bg-white space-y-5 shadow-xs"
                >
                  {stepFields.map((field) => {
                    if (field.type === "file" || field.id === "resume") {
                      return (
                        <div key={field.id} className="space-y-2">
                          <label className="block text-xs font-semibold text-black">
                            {field.label} {field.required && <span className="text-rose-500">*</span>}
                          </label>
                          <div
                            onClick={() => fileInputRef.current?.click()}
                            className="border-2 border-dashed border-[#E5E5E5] hover:border-black rounded-2xl p-8 text-center cursor-pointer transition-colors bg-[#FAFAFA]"
                          >
                            <input
                              ref={fileInputRef}
                              type="file"
                              accept=".pdf,application/pdf"
                              onChange={handleFileChange}
                              className="hidden"
                            />
                            {resumeFile ? (
                              <div className="flex items-center justify-center gap-3 text-sm font-medium text-black">
                                <FileText className="w-5 h-5 text-emerald-600" />
                                <span>{resumeFile.name}</span>
                                <span className="text-xs text-[#737883]">
                                  ({(resumeFile.size / 1024).toFixed(0)} KB)
                                </span>
                              </div>
                            ) : (
                              <div className="space-y-2">
                                <UploadCloud className="w-8 h-8 mx-auto text-[#737883]" />
                                <p className="text-xs font-medium text-black">
                                  Click to upload PDF Resume
                                </p>
                                <p className="text-[11px] text-[#737883]">
                                  {field.helpText || "Maximum size 4.0 MB (.pdf only)"}
                                </p>
                              </div>
                            )}
                          </div>
                          {errors.resume && (
                            <p className="text-xs text-rose-600">{errors.resume}</p>
                          )}
                        </div>
                      );
                    }

                    if (
                      field.type === "select" &&
                      field.options &&
                      field.options.length === 2 &&
                      field.options.includes("Yes") &&
                      field.options.includes("No")
                    ) {
                      return (
                        <div key={field.id} className="space-y-2.5">
                          <label className="block text-xs font-semibold text-black">
                            {field.label} {field.required && <span className="text-rose-500">*</span>}
                          </label>
                          <div className="grid grid-cols-2 gap-3">
                            {field.options.map((opt) => {
                              const selected = values[field.id] === opt;
                              return (
                                <button
                                  key={opt}
                                  type="button"
                                  onClick={() => setFieldValue(field.id, opt)}
                                  className={`py-3 px-4 rounded-xl border text-sm font-medium transition-all flex items-center justify-center gap-2 ${
                                    selected
                                      ? "bg-black text-white border-black shadow-sm"
                                      : "bg-white text-black border-[#E5E5E5] hover:border-black/40"
                                  }`}
                                >
                                  <span>{opt}</span>
                                </button>
                              );
                            })}
                          </div>
                          {errors[field.id] && (
                            <p className="text-xs text-rose-600">{errors[field.id]}</p>
                          )}
                        </div>
                      );
                    }

                    if (field.type === "select" && field.options && field.options.length > 0) {
                      return (
                        <div key={field.id} className="space-y-1.5">
                          <label className="block text-xs font-semibold text-black">
                            {field.label} {field.required && <span className="text-rose-500">*</span>}
                          </label>
                          <select
                            value={values[field.id] || ""}
                            onChange={(e) => setFieldValue(field.id, e.target.value)}
                            className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E5E5] bg-white text-sm text-black focus:outline-none focus:border-black"
                          >
                            <option value="">Select an option...</option>
                            {field.options.map((opt) => (
                              <option key={opt} value={opt}>
                                {opt}
                              </option>
                            ))}
                          </select>
                          {errors[field.id] && (
                            <p className="text-xs text-rose-600">{errors[field.id]}</p>
                          )}
                        </div>
                      );
                    }

                    if (field.type === "textarea") {
                      return (
                        <div key={field.id} className="space-y-1.5">
                          <label className="block text-xs font-semibold text-black">
                            {field.label} {field.required && <span className="text-rose-500">*</span>}
                          </label>
                          <textarea
                            rows={4}
                            value={values[field.id] || ""}
                            onChange={(e) => setFieldValue(field.id, e.target.value)}
                            placeholder={field.placeholder}
                            className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E5E5] bg-white text-sm text-black focus:outline-none focus:border-black"
                          />
                          {errors[field.id] && (
                            <p className="text-xs text-rose-600">{errors[field.id]}</p>
                          )}
                        </div>
                      );
                    }

                    return (
                      <div key={field.id} className="space-y-1.5">
                        <label className="block text-xs font-semibold text-black">
                          {field.label} {field.required && <span className="text-rose-500">*</span>}
                        </label>
                        <input
                          type={field.type || "text"}
                          value={values[field.id] || ""}
                          onChange={(e) => setFieldValue(field.id, e.target.value)}
                          placeholder={field.placeholder}
                          className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E5E5] bg-white text-sm text-black focus:outline-none focus:border-black"
                        />
                        {errors[field.id] && (
                          <p className="text-xs text-rose-600">{errors[field.id]}</p>
                        )}
                      </div>
                    );
                  })}

                  {isLastStep && (
                    <div className="pt-2 flex items-center gap-2 text-xs text-[#666666]">
                      <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span>
                        Your application will be stored securely in the {config.department || config.roleTitle} cohort registry.
                      </span>
                    </div>
                  )}
                </motion.div>
              </AnimatePresence>

              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  onClick={handlePrev}
                  disabled={currentActiveIdx <= 0}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-[#E5E5E5] text-xs font-semibold text-black disabled:opacity-30"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Previous</span>
                </button>

                {isLastStep ? (
                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-black text-white text-xs font-semibold hover:bg-[#222222] disabled:opacity-50"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Submitting...</span>
                      </>
                    ) : (
                      <>
                        <span>Submit Application</span>
                        <CheckCircle2 className="w-4 h-4" />
                      </>
                    )}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleNext}
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-black text-white text-xs font-semibold hover:bg-[#222222]"
                  >
                    <span>Next Step</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                )}
              </div>
            </form>
          </div>
        )}
      </main>
    </div>
  );
}
