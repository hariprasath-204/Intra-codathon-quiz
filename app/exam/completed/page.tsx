"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import confetti from "canvas-confetti";
import { siteConfig } from "@/config/site";
import {
  CheckCircle2,
  Home,
  ShieldCheck,
  Crown,
  User,
} from "lucide-react";

interface CompletionPayload {
  submissionId?: string;
  submittedAt?: string;
  teamId?: string;
  teamName?: string;
}

export default function ExamCompletedPage() {
  const [team, setTeam] = useState<any>(null);
  const [submissionRef, setSubmissionRef] = useState<string>("SUB-2K26");
  const [recordedTimestamp, setRecordedTimestamp] = useState<string>("--:--:-- --");

  useEffect(() => {
    // Release proctoring locks & fullscreen
    if (typeof document !== "undefined" && document.fullscreenElement) {
      try {
        document.exitFullscreen().catch(() => {});
      } catch (_) {}
    }
    const nav = typeof navigator !== "undefined" ? (navigator as any) : null;
    if (nav?.keyboard && typeof nav.keyboard.unlock === "function") {
      try {
        nav.keyboard.unlock();
      } catch (_) {}
    }

    // Golden confetti burst
    try {
      confetti({
        particleCount: 90,
        spread: 75,
        origin: { y: 0.6 },
        colors: ["#ffd700", "#c5a059", "#e7ca7a", "#10b981", "#ffffff"],
      });
    } catch (_) {}

    // Parse codathan_completion from sessionStorage
    try {
      const raw = sessionStorage.getItem("codathan_completion");
      if (raw) {
        const parsed: CompletionPayload = JSON.parse(raw);
        if (parsed.submissionId) setSubmissionRef(parsed.submissionId);
        if (parsed.submittedAt) {
          setRecordedTimestamp(
            new Date(parsed.submittedAt).toLocaleTimeString("en-US", {
              hour: "2-digit",
              minute: "2-digit",
              second: "2-digit",
              hour12: true,
            })
          );
        }
      } else {
        setSubmissionRef(`SUB-${Math.floor(10000 + Math.random() * 89999)}`);
        setRecordedTimestamp(
          new Date().toLocaleTimeString("en-US", {
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
            hour12: true,
          })
        );
      }
    } catch (_) {
      setSubmissionRef(`SUB-${Math.floor(10000 + Math.random() * 89999)}`);
      setRecordedTimestamp(
        new Date().toLocaleTimeString("en-US", {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
          hour12: true,
        })
      );
    }

    // Fetch Team & Members for Top Header Card
    const teamId = sessionStorage.getItem("quiz_team_id");
    const token = sessionStorage.getItem("quiz_session_token");

    if (teamId && token) {
      fetch("/api/auth/verify-session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ teamId, token }),
      })
        .then((r) => r.json())
        .then((data) => {
          if (data.success && data.team) {
            setTeam(data.team);
          }
        })
        .catch(() => {});
    }
  }, []);

  const member1 = team?.members?.[0];
  const member2 = team?.members?.[1];

  return (
    <div className="min-h-screen bg-[#06070a] text-slate-200 flex flex-col justify-center items-center py-10 px-4 sm:px-6 lg:px-8 relative overflow-hidden">
      {/* Ambient background gold aura */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-96 h-96 bg-[#ffd700]/5 rounded-full blur-3xl pointer-events-none" />

      <div className="max-w-4xl mx-auto w-full space-y-6 relative z-10">
        {/* 1. Top Header Card (Team & Members) */}
        {team && (
          <div className="ww-card p-4 sm:p-5 rounded-2xl border border-[#c5a059]/35 bg-[#0b0e17]/90 shadow-xl backdrop-blur-sm">
            <div className="grid grid-cols-1 md:grid-cols-3 items-center gap-4">
              {/* Left: Member 1 */}
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-full bg-[#ffd700]/15 border border-[#ffd700]/50 text-[#ffd700] flex items-center justify-center shrink-0">
                  {member1?.isLeader ? (
                    <Crown className="w-4 h-4 text-[#ffd700]" />
                  ) : (
                    <span className="font-mono text-xs font-bold">1</span>
                  )}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="font-cinzel font-bold text-xs sm:text-sm text-slate-100 truncate">
                      {member1?.name || "Member 1"}
                    </span>
                    {member1?.isLeader && (
                      <span className="px-1.5 py-0.5 rounded bg-[#ffd700]/15 border border-[#ffd700]/40 text-[#ffd700] text-[9px] font-cinzel font-bold uppercase shrink-0">
                        Leader
                      </span>
                    )}
                  </div>
                  <span className="text-[11px] text-slate-400 font-mono block truncate">
                    {member1?.registerNumber || "—"}
                  </span>
                </div>
              </div>

              {/* Center: Team Details */}
              <div className="text-center border-y md:border-y-0 md:border-x border-[#c5a059]/20 py-2 md:py-0 px-3">
                <div className="font-mono text-xs font-bold text-[#ffd700] tracking-widest uppercase">
                  {team.id}
                </div>
                <div className="font-cinzel text-sm sm:text-base font-extrabold text-[#ffd700] truncate">
                  {team.teamName}
                </div>
                <div className="text-[11px] text-slate-400 font-sans truncate">
                  {team.college || siteConfig.institution}
                </div>
              </div>

              {/* Right: Member 2 */}
              <div className="flex items-center md:justify-end gap-3 min-w-0">
                <div className="min-w-0 md:text-right order-2 md:order-1">
                  <div className="flex items-center md:justify-end gap-1.5">
                    <span className="font-cinzel font-bold text-xs sm:text-sm text-slate-100 truncate">
                      {member2?.name || "Member 2"}
                    </span>
                    {member2?.isLeader && (
                      <span className="px-1.5 py-0.5 rounded bg-[#ffd700]/15 border border-[#ffd700]/40 text-[#ffd700] text-[9px] font-cinzel font-bold uppercase shrink-0">
                        Leader
                      </span>
                    )}
                  </div>
                  <span className="text-[11px] text-slate-400 font-mono block truncate">
                    {member2?.registerNumber || "—"}
                  </span>
                </div>
                <div className="w-10 h-10 rounded-full bg-[#c5a059]/15 border border-[#c5a059]/50 text-[#e7ca7a] flex items-center justify-center shrink-0 order-1 md:order-2">
                  {member2 ? (
                    <span className="font-mono text-xs font-bold">2</span>
                  ) : (
                    <User className="w-4 h-4" />
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 2. Central Unified Card */}
        <div className="ww-card p-6 sm:p-10 text-center space-y-6 border-2 border-[#c5a059]/40 shadow-[0_0_40px_rgba(255,215,0,0.12)] rounded-2xl bg-[#0b0e17]/85 backdrop-blur-sm">
          {/* CheckCircle2 Icon */}
          <div className="w-16 h-16 rounded-full bg-emerald-500/15 border-2 border-emerald-400/60 text-emerald-400 flex items-center justify-center mx-auto shadow-[0_0_25px_rgba(16,185,129,0.3)]">
            <CheckCircle2 className="w-8 h-8 text-emerald-400" />
          </div>

          {/* Heading */}
          <div className="space-y-2">
            <div className="ww-category-badge">✦ TOURNAMENT SUBMISSION SEALED ✦</div>
            <h1 className="text-2xl sm:text-4xl font-cinzel font-extrabold text-[#ffd700] tracking-wider uppercase drop-shadow-[0_2px_10px_rgba(0,0,0,0.8)]">
              TASK COMPLETED SUCCESSFULLY!
            </h1>
          </div>

          {/* Notice Box */}
          <div className="p-5 rounded-xl bg-[#0c0e15] border border-[#c5a059]/30 text-xs sm:text-sm text-slate-300 leading-relaxed font-sans space-y-2 max-w-2xl mx-auto">
            <p>
              Congratulations! All rounds and tasks have been completed and your final submission is securely recorded in the official tournament archives for judging.
            </p>
          </div>

          {/* 3-Column Metrics Bar */}
          <div className="p-4 rounded-xl bg-[#0c0e15] border border-[#c5a059]/30 grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs font-mono">
            <div className="space-y-1">
              <span className="text-slate-400 block text-[10px] font-sans uppercase tracking-wider">
                FINAL STATUS
              </span>
              <span className="text-emerald-400 font-bold uppercase">
                SEALED &amp; SUBMITTED
              </span>
            </div>
            <div className="space-y-1 sm:border-x sm:border-slate-800 sm:px-3">
              <span className="text-slate-400 block text-[10px] font-sans uppercase tracking-wider">
                SUBMISSION REF
              </span>
              <span className="text-[#ffd700] font-bold font-mono">
                {submissionRef}
              </span>
            </div>
            <div className="space-y-1">
              <span className="text-slate-400 block text-[10px] font-sans uppercase tracking-wider">
                RECORDED TIMESTAMP
              </span>
              <span className="text-white font-bold font-mono">
                {recordedTimestamp}
              </span>
            </div>
          </div>

          {/* Security Release Banner */}
          <div className="p-3.5 rounded-xl bg-emerald-950/70 border border-emerald-500/50 text-emerald-200 text-xs flex items-center justify-center gap-3 shadow-[0_0_20px_rgba(16,185,129,0.15)] font-cinzel font-bold">
            <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0" />
            <span>
              TOURNAMENT CONCLUDED • ALL SECURITY RESTRICTIONS &amp; SHORTCUTS RELEASED
            </span>
          </div>

          {/* Institutional Signature */}
          <div className="pt-1 text-xs text-slate-400 space-y-1 font-sans">
            <p className="font-cinzel font-bold text-[#e7ca7a]">
              {siteConfig.institution}
            </p>
            <p>{siteConfig.department}</p>
          </div>

          {/* Action Button */}
          <div className="pt-2 flex items-center justify-center">
            <Link href="/">
              <button
                type="button"
                className="btn-ww-primary !py-3 !px-8 rounded-lg text-xs font-cinzel font-bold tracking-wider uppercase inline-flex items-center gap-2 cursor-pointer"
              >
                <Home className="w-4 h-4" />
                <span>RETURN TO HOME</span>
              </button>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
