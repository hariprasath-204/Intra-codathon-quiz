"use client";

import React, { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { siteConfig } from "@/config/site";
import {
  Play,
  RefreshCw,
  Crown,
  Bell,
  X,
  User,
} from "lucide-react";
import { Announcement } from "@/types";

export default function ExamWaitingPage() {
  const router = useRouter();
  const [team, setTeam] = useState<any>(null);
  const [eventStatus, setEventStatus] = useState<string>("ready_to_start");
  const [durationMinutes, setDurationMinutes] = useState<number>(60);
  const [isStarting, setIsStarting] = useState<boolean>(false);
  const [isChecking, setIsChecking] = useState<boolean>(false);
  const [activeToast, setActiveToast] = useState<Announcement | null>(null);
  const seenAnnouncementIds = useRef<Set<string>>(new Set());

  useEffect(() => {
    const teamId = sessionStorage.getItem("quiz_team_id");
    const token = sessionStorage.getItem("quiz_session_token");

    if (!teamId || !token) {
      router.push("/login");
      return;
    }

    // Load team details
    fetch("/api/auth/verify-session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ teamId, token }),
    })
      .then((r) => r.json())
      .then((data) => {
        if (data.success && data.team) {
          setTeam(data.team);
        } else if (data.code === "INVALID_TOKEN") {
          router.push("/login");
        }
      })
      .catch(() => {});

    // Status polling check every 2.5s
    const checkEventStatus = async () => {
      try {
        const res = await fetch(
          `/api/exam/status?teamId=${encodeURIComponent(teamId)}`,
          { cache: "no-store" }
        );
        const data = await res.json();
        if (data.success) {
          setEventStatus(data.eventStatus || "ready_to_start");
          if (data.durationMinutes) {
            setDurationMinutes(data.durationMinutes);
          }

          if (Array.isArray(data.announcements) && data.announcements.length > 0) {
            const latest = data.announcements[data.announcements.length - 1];
            if (latest?.id && !seenAnnouncementIds.current.has(latest.id)) {
              seenAnnouncementIds.current.add(latest.id);
              setActiveToast(latest);
            }
          }

          if (data.isLive) {
            setIsStarting(true);
            setTimeout(() => {
              router.push("/exam");
            }, 1200);
          } else if (data.isEnded) {
            router.push("/exam/ended");
          }
        }
      } catch (e) {
        console.warn("Event status check error:", e);
      }
    };

    checkEventStatus();
    const interval = setInterval(checkEventStatus, 2500);

    return () => clearInterval(interval);
  }, [router]);

  const handleManualCheck = async () => {
    setIsChecking(true);
    try {
      const teamId = sessionStorage.getItem("quiz_team_id");
      const res = await fetch(
        `/api/exam/status?teamId=${encodeURIComponent(teamId || "")}`,
        { cache: "no-store" }
      );
      const data = await res.json();
      if (data.success) {
        setEventStatus(data.eventStatus || "ready_to_start");
        if (data.isLive) {
          setIsStarting(true);
          router.push("/exam");
        } else if (data.isEnded) {
          router.push("/exam/ended");
        }
      }
    } finally {
      setTimeout(() => setIsChecking(false), 500);
    }
  };

  const member1 = team?.members?.[0];
  const member2 = team?.members?.[1];

  return (
    <div className="min-h-screen bg-[#06070a] text-slate-200 flex flex-col justify-center items-center py-10 px-4 sm:px-6 lg:px-8 relative overflow-hidden">
      {/* Ambient background gold aura */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-96 h-96 bg-[#ffd700]/5 rounded-full blur-3xl pointer-events-none" />

      {/* Top-right Live Broadcast Toast */}
      {activeToast && (
        <div className="fixed top-4 right-4 z-50 max-w-sm w-full bg-[#0c0e15]/95 border border-[#ffd700]/60 rounded-xl p-4 shadow-[0_10px_35px_rgba(0,0,0,0.85)] backdrop-blur-md flex items-start gap-3">
          <Bell className="w-4 h-4 text-[#ffd700] shrink-0 mt-0.5 animate-pulse" />
          <div className="flex-1 text-left">
            <div className="text-[11px] font-cinzel font-bold text-[#ffd700] uppercase tracking-wider">
              Administrator Broadcast
            </div>
            <p className="text-xs text-slate-200 font-sans mt-1 leading-relaxed">
              {activeToast.message}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setActiveToast(null)}
            className="text-slate-400 hover:text-white p-1"
            aria-label="Dismiss announcement"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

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

        {/* 2. Central Unified Status Card */}
        <div className="ww-card p-6 sm:p-10 text-center space-y-6 border-2 border-[#c5a059]/40 shadow-[0_0_40px_rgba(255,215,0,0.12)] rounded-2xl bg-[#0b0e17]/85 backdrop-blur-sm">
          {isStarting ? (
            <div className="space-y-4 py-4 animate-pulse">
              <div className="w-16 h-16 rounded-full bg-emerald-500/20 border-2 border-emerald-500 text-emerald-400 flex items-center justify-center mx-auto">
                <Play className="w-8 h-8 fill-current animate-ping" />
              </div>
              <h1 className="font-cinzel text-2xl sm:text-3xl font-extrabold text-emerald-400 uppercase tracking-wider">
                EVENT COMMENCED!
              </h1>
              <p className="text-xs sm:text-sm text-slate-300 font-sans">
                Transporting your squad into the secure examination arena...
              </p>
            </div>
          ) : (
            <>
              <div className="space-y-2">
                <div className="ww-category-badge">✦ THE GREAT AWAITING CHAMBER ✦</div>
                <h1 className="text-2xl sm:text-4xl font-cinzel font-extrabold text-[#ffd700] uppercase tracking-wider drop-shadow-[0_2px_10px_rgba(0,0,0,0.8)]">
                  WAITING FOR EVENT TO START
                </h1>
                <p className="text-xs sm:text-sm text-slate-300 max-w-xl mx-auto font-sans leading-relaxed">
                  The examination hall is currently locked. Your synchronized terminal will auto-launch the moment the Event Administrator initiates the event.
                </p>
              </div>

              {/* Live Status Pulse */}
              <div className="flex items-center justify-center gap-3 pt-1">
                <span className="relative flex h-3.5 w-3.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-3.5 w-3.5 bg-amber-500"></span>
                </span>
                <span className="font-cinzel text-xs sm:text-sm font-bold text-[#ffd700] tracking-widest uppercase">
                  AWAITING ADMINISTRATOR SIGNAL
                </span>
              </div>

              {/* Metrics Bar (3 columns) */}
              <div className="p-4 rounded-xl bg-[#0c0e15] border border-[#c5a059]/30 grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs font-mono">
                <div className="space-y-1">
                  <span className="text-slate-400 block text-[10px] font-sans uppercase tracking-wider">
                    CURRENT STATE
                  </span>
                  <span className="text-amber-400 font-bold uppercase">
                    {eventStatus === "ready_to_start"
                      ? "WAITING"
                      : eventStatus.replace(/_/g, " ")}
                  </span>
                </div>
                <div className="space-y-1 sm:border-x sm:border-slate-800 sm:px-3">
                  <span className="text-slate-400 block text-[10px] font-sans uppercase tracking-wider">
                    SYNCHRONIZED DURATION
                  </span>
                  <span className="text-[#ffd700] font-bold">
                    {durationMinutes} MINUTES
                  </span>
                </div>
                <div className="space-y-1">
                  <span className="text-slate-400 block text-[10px] font-sans uppercase tracking-wider">
                    TERMINAL DISPATCH
                  </span>
                  <span className="text-emerald-400 font-bold">
                    AUTOMATIC AUTO-LAUNCH
                  </span>
                </div>
              </div>

              <div className="pt-1 flex items-center justify-center">
                <button
                  type="button"
                  onClick={handleManualCheck}
                  disabled={isChecking || isStarting}
                  className="btn-ww-secondary !py-2.5 !px-6 rounded-lg text-xs font-cinzel flex items-center gap-2 cursor-pointer"
                >
                  <RefreshCw
                    className={`w-3.5 h-3.5 ${isChecking ? "animate-spin" : ""}`}
                  />
                  <span>{isChecking ? "Checking Status..." : "Check Status"}</span>
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
