"use client";

import React, { useState, useEffect, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import Logo from "@/components/ui/Logo";
import CareerFooter from "@/components/career/CareerFooter";
import {
  CheckCircle2,
  AlertCircle,
  Loader2,
  ShieldCheck,
  Sparkles,
  UserCheck,
  Mail,
  Phone,
  FileCheck2,
  ArrowRight,
} from "lucide-react";

function ConfirmationFormContent() {
  const searchParams = useSearchParams();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [applicationReference, setApplicationReference] = useState("");
  const [roleTitle, setRoleTitle] = useState("");
  const [accommodationRequired, setAccommodationRequired] = useState<"Yes" | "No">("No");
  const [accepted, setAccepted] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<{
    confirmation_reference: string;
    full_name: string;
    email: string;
    phone: string;
    role_title?: string | null;
    accommodation_required?: "Yes" | "No";
    confirmed_at: string;
    alreadyConfirmed?: boolean;
  } | null>(null);

  useEffect(() => {
    const qName = searchParams.get("name");
    const qEmail = searchParams.get("email");
    const qPhone = searchParams.get("phone");
    const qRef = searchParams.get("ref");
    const qRole = searchParams.get("role");

    if (qName) setFullName(qName);
    if (qEmail) setEmail(qEmail);
    if (qPhone) setPhone(qPhone);
    if (qRef) setApplicationReference(qRef);
    if (qRole) setRoleTitle(qRole);
  }, [searchParams]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!fullName.trim()) {
      setError("Please enter your full name.");
      return;
    }
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError("Please enter a valid email address.");
      return;
    }
    if (phone.replace(/\D/g, "").length < 10) {
      setError("Please enter a valid 10-digit phone number.");
      return;
    }
    if (!accepted) {
      setError("Please check the confirmation box to accept your offer and confirm joining.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/career/confirmation", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: fullName.trim(),
          email: email.trim().toLowerCase(),
          phone: phone.trim(),
          applicationReference: applicationReference.trim() || null,
          roleTitle: roleTitle.trim() || null,
          accommodationRequired,
          accepted,
        }),
      });

      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || "Failed to submit confirmation.");
      }

      setResult({
        ...json.data,
        alreadyConfirmed: Boolean(json.alreadyConfirmed),
      });
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err: unknown) {
      setError((err as Error).message || "Something went wrong. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="flex-1 max-w-2xl w-full mx-auto px-6 py-12 sm:py-16">
      {result ? (
        <motion.div
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          className="p-8 sm:p-10 rounded-3xl border border-[#E5E5E5] bg-white shadow-[0_8px_30px_rgba(0,0,0,0.03)] text-center space-y-6"
        >
          <div className="w-16 h-16 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto border border-emerald-200">
            <CheckCircle2 className="w-8 h-8" />
          </div>

          <div className="space-y-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-mono uppercase tracking-wider font-semibold">
              {result.alreadyConfirmed ? "Already Confirmed" : "Joining Confirmed"}
            </span>
            <h1 className="text-2xl sm:text-3xl font-normal tracking-tight text-black">
              Welcome to Mentneo, {result.full_name}
            </h1>
            <p className="text-sm text-[#555555] max-w-md mx-auto leading-relaxed">
              Your offer acceptance and joining confirmation have been recorded. Our team will share
              your onboarding schedule and joining details shortly.
            </p>
          </div>

          <div className="p-5 rounded-2xl border border-[#EAEAEA] bg-[#FAFAFA] space-y-3 text-left">
            <div className="flex items-center justify-between border-b border-[#EAEAEA] pb-3">
              <span className="font-mono text-[11px] uppercase tracking-wider text-[#777777]">
                Confirmation Code
              </span>
              <span className="font-mono text-sm font-bold text-[#2F5BFF]">
                {result.confirmation_reference}
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <span className="text-[#777777] block">Candidate Name</span>
                <span className="font-medium text-black">{result.full_name}</span>
              </div>
              <div>
                <span className="text-[#777777] block">Email Address</span>
                <span className="font-medium text-black">{result.email}</span>
              </div>
              <div>
                <span className="text-[#777777] block">Phone Number</span>
                <span className="font-medium text-black">{result.phone}</span>
              </div>
              {result.role_title && (
                <div>
                  <span className="text-[#777777] block">Selected Role</span>
                  <span className="font-medium text-black">{result.role_title}</span>
                </div>
              )}
              <div>
                <span className="text-[#777777] block">Accommodation Required</span>
                <span className="font-medium text-black">{result.accommodation_required || "No"}</span>
              </div>
            </div>
          </div>

          <div className="pt-2">
            <Link
              href="/career"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-black text-white text-xs font-semibold hover:bg-[#222222] transition-colors"
            >
              <span>Return to Mentneo Careers</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </motion.div>
      ) : (
        <div className="space-y-8">
          {/* Selection Banner */}
          <div className="text-center space-y-3">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-emerald-500/30 bg-emerald-50 text-emerald-800">
              <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
              <span className="font-mono text-[11px] uppercase tracking-wider font-semibold">
                Congratulations · Shortlisted &amp; Selected
              </span>
            </div>

            <h1 className="text-3xl sm:text-4xl font-normal tracking-tight text-black">
              {fullName ? `Congratulations, ${fullName}!` : "Offer & Joining Confirmation"}
            </h1>
            <p className="text-sm text-[#555555] max-w-lg mx-auto leading-relaxed">
              You have been selected for the upcoming cohort at <strong>Mentneo Labs, Hyderabad</strong>.
              Please confirm your details below and accept your offer so we can finalize your onboarding.
            </p>
          </div>

          {/* Confirmation Form Card */}
          <form
            onSubmit={handleSubmit}
            className="p-6 sm:p-8 rounded-3xl border border-[#E5E5E5] bg-white shadow-[0_4px_24px_rgba(0,0,0,0.02)] space-y-5"
          >
            {error && (
              <div className="p-3.5 rounded-xl border border-rose-200 bg-rose-50 text-rose-700 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div className="space-y-1.5">
              <label className="flex items-center gap-1.5 text-xs font-semibold text-black">
                <UserCheck className="w-3.5 h-3.5 text-[#555555]" />
                <span>
                  Full Name <span className="text-rose-500">*</span>
                </span>
              </label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Enter your full name"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E5E5] bg-white text-sm text-black focus:outline-none focus:border-black"
              />
            </div>

            <div className="space-y-1.5">
              <label className="flex items-center gap-1.5 text-xs font-semibold text-black">
                <Mail className="w-3.5 h-3.5 text-[#555555]" />
                <span>
                  Email Address <span className="text-rose-500">*</span>
                </span>
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email address"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E5E5] bg-white text-sm text-black focus:outline-none focus:border-black"
              />
            </div>

            <div className="space-y-1.5">
              <label className="flex items-center gap-1.5 text-xs font-semibold text-black">
                <Phone className="w-3.5 h-3.5 text-[#555555]" />
                <span>
                  Phone Number <span className="text-rose-500">*</span>
                </span>
              </label>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="e.g. +91 98765 43210"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E5E5] bg-white text-sm text-black focus:outline-none focus:border-black"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="flex items-center gap-1.5 text-xs font-semibold text-black">
                  <FileCheck2 className="w-3.5 h-3.5 text-[#555555]" />
                  <span>Selected Role (Optional)</span>
                </label>
                <input
                  type="text"
                  value={roleTitle}
                  onChange={(e) => setRoleTitle(e.target.value)}
                  placeholder="e.g. Saadhyam Development"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E5E5] bg-white text-sm text-black focus:outline-none focus:border-black"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-black block">
                  Application Ref Code (Optional)
                </label>
                <input
                  type="text"
                  value={applicationReference}
                  onChange={(e) => setApplicationReference(e.target.value)}
                  placeholder="e.g. MNT-2026-SD-XXXXX"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E5E5] bg-white text-sm font-mono text-black focus:outline-none focus:border-black"
                />
              </div>
            </div>

            {/* Accommodation Option */}
            <div className="space-y-2">
              <label className="text-xs font-semibold text-black block">
                Do you need accommodation support in Hyderabad? <span className="text-rose-500">*</span>
              </label>
              <div className="grid grid-cols-2 gap-3">
                {(["Yes", "No"] as const).map((opt) => {
                  const selected = accommodationRequired === opt;
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setAccommodationRequired(opt)}
                      className={`py-2.5 px-4 rounded-xl border text-xs font-semibold transition-all ${
                        selected
                          ? "bg-black text-white border-black shadow-xs"
                          : "bg-white text-black border-[#E5E5E5] hover:border-black/40"
                      }`}
                    >
                      {opt === "Yes" ? "Yes, I need accommodation" : "No, I have accommodation"}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Acceptance Checkbox */}
            <label className="flex items-start gap-3 p-4 rounded-2xl border border-[#E5E5E5] bg-[#FAFAFA] cursor-pointer hover:border-black/40 transition-colors">
              <input
                type="checkbox"
                checked={accepted}
                onChange={(e) => setAccepted(e.target.checked)}
                className="mt-0.5 rounded border-[#CCCCCC] text-black focus:ring-0"
              />
              <span className="text-xs text-[#333333] leading-relaxed">
                <strong>I accept the offer</strong> and confirm that the details above are accurate and that I will be joining <strong>Mentneo Labs, Hyderabad</strong> soon.
              </span>
            </label>

            <button
              type="submit"
              disabled={submitting}
              className="w-full inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-black text-white text-xs font-semibold hover:bg-[#222222] transition-all shadow-sm disabled:opacity-50"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Submitting Confirmation...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Accept Offer &amp; Confirm Joining</span>
                </>
              )}
            </button>

            <div className="pt-1 flex items-center justify-center gap-2 text-[11px] text-[#777777]">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span>Your confirmation is securely recorded in Mentneo&apos;s onboarding registry.</span>
            </div>
          </form>
        </div>
      )}
    </main>
  );
}

export default function CareerConfirmationPage() {
  return (
    <div className="min-h-screen bg-white text-[#111111] flex flex-col justify-between selection:bg-black selection:text-white font-sans antialiased">
      <header className="border-b border-[#EAEAEA] py-4 px-6 bg-white sticky top-0 z-30">
        <div className="max-w-5xl mx-auto flex items-center justify-between">
          <Link href="/career" className="flex items-center gap-2.5">
            <Logo variant="light" size="sm" showWordmark={true} showTagline={false} />
            <span className="hidden sm:inline-block pl-3 border-l border-[#E5E5E5] text-[11px] font-mono uppercase text-[#666666]">
              Offer Confirmation
            </span>
          </Link>

          <Link
            href="/career"
            className="text-xs font-medium text-[#666666] hover:text-black transition-colors"
          >
            Mentneo Careers ↗
          </Link>
        </div>
      </header>

      <Suspense
        fallback={
          <main className="flex-1 flex items-center justify-center p-12">
            <Loader2 className="w-6 h-6 animate-spin text-black" />
          </main>
        }
      >
        <ConfirmationFormContent />
      </Suspense>

      <CareerFooter />
    </div>
  );
}
