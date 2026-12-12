"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { siteConfig } from "@/config/site";
import {
  Users,
  CheckCircle2,
  Clock,
  Laptop,
  Cpu,
  AlertTriangle,
  Play,
  FileCheck2,
  Trophy,
  ArrowRight,
  ShieldCheck,
  RefreshCw,
  Sparkles,
  HelpCircle,
  Layers,
  FileCode2,
  Bell,
  EyeOff,
  ClipboardCopy,
  Calendar,
  Crown,
  UserCog,
  CheckSquare,
  Sliders,
} from "lucide-react";
import { Button } from "@/components/ui/button";

interface CurrentAdminUser {
  id: string;
  name: string;
  email: string;
  role: string;
  allowedNavs?: string[];
  isMainAdmin?: boolean;
}

export default function AdminDashboardPage() {
  const [data, setData] = useState<any>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [currentUser, setCurrentUser] = useState<CurrentAdminUser | null>(null);

  const fetchStats = async () => {
    try {
      const res = await fetch("/api/admin/stats");
      const json = await res.json();
      if (json.success) {
        setData(json.stats);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    // Read session user
    const userStr =
      sessionStorage.getItem("quiz_admin_user");
    if (userStr) {
      try {
        setCurrentUser(JSON.parse(userStr));
      } catch (e) {
        console.error(e);
      }
    }

    fetchStats();
    const interval = setInterval(fetchStats, 5000);
    return () => clearInterval(interval);
  }, []);

  if (isLoading && !data) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <div className="w-8 h-8 border-2 border-[#ffd700] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const qm = data?.queueMetrics || {};
  const health = data?.systemHealth || {};

  const role = (currentUser?.role || "Super Admin").toLowerCase();
  const isSuperAdmin =
    !currentUser ||
    currentUser.isMainAdmin ||
    currentUser.role === "Super Admin" ||
    currentUser.allowedNavs?.includes("*");

  const isQuestionManager =
    !isSuperAdmin && (role.includes("question") || role.includes("problem"));
  const isEventManager =
    !isSuperAdmin && (role.includes("event") || role.includes("schedule") || role.includes("start"));
  const isProctorManager =
    !isSuperAdmin && (role.includes("proctor") || role.includes("invigil") || role.includes("security"));
  const isEvaluationManager =
    !isSuperAdmin && (role.includes("evaluat") || role.includes("leaderboard") || role.includes("grad"));
  const isNotificationManager =
    !isSuperAdmin && (role.includes("notif") || role.includes("broadcast"));

  return (
    <div className="space-y-8 max-w-7xl mx-auto text-slate-200">
      {/* Dynamic Header based on Staff Role */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="ww-category-badge flex items-center gap-1.5">
            {isSuperAdmin ? (
              <>
                <Crown className="w-3.5 h-3.5 text-[#ffd700]" />
                <span>SUPERVISORY HIGH COMMAND</span>
              </>
            ) : (
              <>
                <ShieldCheck className="w-3.5 h-3.5 text-cyan-400" />
                <span>{currentUser?.role?.toUpperCase()} OVERVIEW DECK</span>
              </>
            )}
          </div>
          <h1 className="text-2xl font-cinzel font-bold text-[#ffd700]">
            {isSuperAdmin && "Competition Command Center"}
            {isQuestionManager && "Question Engineering & Round Deck"}
            {isEventManager && "Event Start/Stop & Schedule Command"}
            {isProctorManager && "Proctoring & Anti-Cheat Operations"}
            {isEvaluationManager && "Submissions & Evaluation Command"}
            {isNotificationManager && "Public Announcements & Broadcast Center"}
            {!isSuperAdmin &&
              !isQuestionManager &&
              !isEventManager &&
              !isProctorManager &&
              !isEvaluationManager &&
              !isNotificationManager &&
              "Staff Operations Deck"}
          </h1>
          <p className="text-xs text-slate-400 font-sans">
            Logged in as <strong className="text-white">{currentUser?.name || "Administrator"}</strong> (
            <span className="text-[#ffd700]">{currentUser?.role || "Staff"}</span>) •{" "}
            {data?.eventName || siteConfig.name} ({data?.institution || siteConfig.institution})
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Button variant="outline" size="sm" onClick={fetchStats}>
            <RefreshCw className="w-3.5 h-3.5 mr-1.5" /> Refresh Telemetry
          </Button>
          <div className="flex items-center gap-2 px-3 py-1 rounded-lg bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 text-xs font-cinzel font-bold">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
            LIVE MONITORING
          </div>
        </div>
      </div>

      {/* 1. VIEW FOR QUESTION MANAGERS */}
      {isQuestionManager && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="p-5 ww-card space-y-1">
              <span className="font-cinzel text-xs text-[#e7ca7a] font-bold">Question Vault</span>
              <div className="text-3xl font-extrabold text-[#ffd700] font-mono">
                {data?.totalQuestions ?? 0}
              </div>
              <span className="text-[11px] text-[#c5a059]">Active Coding Problems</span>
            </div>

            <div className="p-5 ww-card space-y-1">
              <span className="font-cinzel text-xs text-[#e7ca7a] font-bold">Competition Rounds</span>
              <div className="text-3xl font-extrabold text-cyan-400 font-mono">
                {data?.totalRounds ?? 0}
              </div>
              <span className="text-[11px] text-slate-400">Sequential Stages</span>
            </div>

            <div className="p-5 ww-card space-y-1">
              <span className="font-cinzel text-xs text-[#e7ca7a] font-bold">Total Test Cases</span>
              <div className="text-3xl font-extrabold text-emerald-400 font-mono">
                {data?.totalTestCases ?? 0}
              </div>
              <span className="text-[11px] text-slate-400">Sample &amp; Hidden Tests</span>
            </div>

            <div className="p-5 ww-card space-y-1">
              <span className="font-cinzel text-xs text-[#e7ca7a] font-bold">Submissions Logged</span>
              <div className="text-3xl font-extrabold text-amber-400 font-mono">
                {data?.totalSubmissions ?? 0}
              </div>
              <span className="text-[11px] text-slate-400">Awaiting Evaluation</span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Link
              href="/admin/questions"
              className="p-5 ww-card hover:border-[#ffd700] transition-colors flex items-center justify-between"
            >
              <div>
                <h4 className="font-cinzel text-sm font-bold text-white flex items-center gap-2">
                  <HelpCircle className="w-4 h-4 text-[#ffd700]" /> Question Setting
                </h4>
                <p className="text-xs text-slate-400 mt-1 font-sans">
                  Create, edit, or import problem statements, constraints &amp; test cases.
                </p>
              </div>
              <ArrowRight className="w-4 h-4 text-[#ffd700]" />
            </Link>

            <Link
              href="/admin/rounds"
              className="p-5 ww-card hover:border-[#ffd700] transition-colors flex items-center justify-between"
            >
              <div>
                <h4 className="font-cinzel text-sm font-bold text-white flex items-center gap-2">
                  <Layers className="w-4 h-4 text-[#ffd700]" /> Round Setting
                </h4>
                <p className="text-xs text-slate-400 mt-1 font-sans">
                  Define round criteria, durations, and qualifying thresholds.
                </p>
              </div>
              <ArrowRight className="w-4 h-4 text-[#ffd700]" />
            </Link>

            <Link
              href="/admin/submissions"
              className="p-5 ww-card hover:border-[#ffd700] transition-colors flex items-center justify-between"
            >
              <div>
                <h4 className="font-cinzel text-sm font-bold text-white flex items-center gap-2">
                  <FileCheck2 className="w-4 h-4 text-[#ffd700]" /> Answer Submissions Audit
                </h4>
                <p className="text-xs text-slate-400 mt-1 font-sans">
                  Inspect candidate submitted answers, correct solutions, and scores per team.
                </p>
              </div>
              <ArrowRight className="w-4 h-4 text-[#ffd700]" />
            </Link>
          </div>
        </div>
      )}

      {/* 2. VIEW FOR EVENT & SCHEDULE COORDINATORS */}
      {isEventManager && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="p-5 ww-card space-y-1">
              <span className="font-cinzel text-xs text-[#e7ca7a] font-bold">Event Status</span>
              <div className="text-2xl font-extrabold text-emerald-400 font-mono uppercase">
                {data?.eventStatus || "READY"}
              </div>
              <span className="text-[11px] text-slate-400">Master State</span>
            </div>

            <div className="p-5 ww-card space-y-1">
              <span className="font-cinzel text-xs text-[#e7ca7a] font-bold">Examination Duration</span>
              <div className="text-3xl font-extrabold text-[#ffd700] font-mono">
                {data?.durationMinutes ? `${data.durationMinutes}m` : "120m"}
              </div>
              <span className="text-[11px] text-[#c5a059]">Strict Countdown</span>
            </div>

            <div className="p-5 ww-card space-y-1">
              <span className="font-cinzel text-xs text-[#e7ca7a] font-bold">Enrolled Squads</span>
              <div className="text-3xl font-extrabold text-white font-mono">
                {data?.totalTeams || 0}
              </div>
            </div>

            <div className="p-5 ww-card space-y-1">
              <span className="font-cinzel text-xs text-[#e7ca7a] font-bold">Verified Squads</span>
              <div className="text-3xl font-extrabold text-emerald-400 font-mono">
                {data?.approvedTeams || 0}
              </div>
              <span className="text-[11px] text-slate-400">Ready for Arena Hall</span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Link
              href="/admin/event"
              className="p-5 ww-card hover:border-[#ffd700] transition-colors flex items-center justify-between"
            >
              <div>
                <h4 className="font-cinzel text-sm font-bold text-white flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-[#ffd700]" /> Event Start &amp; Stop Control
                </h4>
                <p className="text-xs text-slate-400 mt-1 font-sans">
                  Trigger event live start, pause countdown, or conclude the competition.
                </p>
              </div>
              <ArrowRight className="w-4 h-4 text-[#ffd700]" />
            </Link>

            <Link
              href="/admin/timer-settings"
              className="p-5 ww-card hover:border-[#ffd700] transition-colors flex items-center justify-between"
            >
              <div>
                <h4 className="font-cinzel text-sm font-bold text-white flex items-center gap-2">
                  <Clock className="w-4 h-4 text-[#ffd700]" /> Timer &amp; Duration Settings
                </h4>
                <p className="text-xs text-slate-400 mt-1 font-sans">
                  Configure server countdown window, round limits &amp; per-question timers.
                </p>
              </div>
              <ArrowRight className="w-4 h-4 text-[#ffd700]" />
            </Link>

            <Link
              href="/admin/notifications"
              className="p-5 ww-card hover:border-[#ffd700] transition-colors flex items-center justify-between"
            >
              <div>
                <h4 className="font-cinzel text-sm font-bold text-white flex items-center gap-2">
                  <Bell className="w-4 h-4 text-[#ffd700]" /> Notification Broadcast
                </h4>
                <p className="text-xs text-slate-400 mt-1 font-sans">
                  Broadcast live alerts and emergency instructions directly to all terminals.
                </p>
              </div>
              <ArrowRight className="w-4 h-4 text-[#ffd700]" />
            </Link>
          </div>
        </div>
      )}

      {/* 3. VIEW FOR PROCTORS & INVIGILATORS */}
      {isProctorManager && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="p-5 ww-card space-y-1">
              <span className="font-cinzel text-xs text-[#e7ca7a] font-bold">Active Device Wards</span>
              <div className="text-3xl font-extrabold text-[#ffd700] font-mono">
                {data?.activeTeamsCount || 0}
              </div>
              <span className="text-[11px] text-slate-400">Strict One-PC Rule</span>
            </div>

            <div className="p-5 ww-card space-y-1">
              <span className="font-cinzel text-xs text-[#e7ca7a] font-bold">Tab Switches</span>
              <div className="text-3xl font-extrabold text-amber-400 font-mono">
                {data?.tabSwitchesCount || 0}
              </div>
              <span className="text-[11px] text-amber-300">Monitored Violations</span>
            </div>

            <div className="p-5 ww-card space-y-1">
              <span className="font-cinzel text-xs text-[#e7ca7a] font-bold">Copy-Paste Events</span>
              <div className="text-3xl font-extrabold text-rose-400 font-mono">
                {data?.copyPasteCount || 0}
              </div>
              <span className="text-[11px] text-rose-300">Flagged Incidents</span>
            </div>

            <div className="p-5 ww-card space-y-1">
              <span className="font-cinzel text-xs text-[#e7ca7a] font-bold">Locked Sessions</span>
              <div className="text-3xl font-extrabold text-cyan-400 font-mono">
                {data?.lockedSessions || 0}
              </div>
              <span className="text-[11px] text-slate-400">Security Hold</span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Link
              href="/admin/tab-switching"
              className="p-5 ww-card hover:border-[#ffd700] transition-colors flex items-center justify-between"
            >
              <div>
                <h4 className="font-cinzel text-sm font-bold text-white flex items-center gap-2">
                  <EyeOff className="w-4 h-4 text-[#ffd700]" /> Tab Switching Monitor
                </h4>
                <p className="text-xs text-slate-400 mt-1 font-sans">
                  Real-time detection of candidates leaving the active examination tab.
                </p>
              </div>
              <ArrowRight className="w-4 h-4 text-[#ffd700]" />
            </Link>

            <Link
              href="/admin/copy-paste"
              className="p-5 ww-card hover:border-[#ffd700] transition-colors flex items-center justify-between"
            >
              <div>
                <h4 className="font-cinzel text-sm font-bold text-white flex items-center gap-2">
                  <ClipboardCopy className="w-4 h-4 text-[#ffd700]" /> Copy-Paste Logs
                </h4>
                <p className="text-xs text-slate-400 mt-1 font-sans">
                  Review external paste attempts, snippet sizes, and violation timestamps.
                </p>
              </div>
              <ArrowRight className="w-4 h-4 text-[#ffd700]" />
            </Link>

            <Link
              href="/admin/sessions"
              className="p-5 ww-card hover:border-[#ffd700] transition-colors flex items-center justify-between"
            >
              <div>
                <h4 className="font-cinzel text-sm font-bold text-white flex items-center gap-2">
                  <Laptop className="w-4 h-4 text-[#ffd700]" /> Session &amp; Device Locks
                </h4>
                <p className="text-xs text-slate-400 mt-1 font-sans">
                  Unlock terminals when a PC crashes or release single-device bindings.
                </p>
              </div>
              <ArrowRight className="w-4 h-4 text-[#ffd700]" />
            </Link>
          </div>
        </div>
      )}

      {/* 4. SUPER ADMIN VIEW / FULL TELEMETRY */}
      {isSuperAdmin && (
        <>
          {/* Team Metric Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="p-5 ww-card space-y-1">
              <span className="font-cinzel text-xs text-[#e7ca7a] font-bold">Total Enrolled</span>
              <div className="text-3xl font-extrabold text-[#ffd700] font-mono">
                {data?.totalTeams || 0}
              </div>
            </div>

            <div className="p-5 ww-card space-y-1">
              <span className="font-cinzel text-xs text-[#e7ca7a] font-bold">Approved Squads</span>
              <div className="text-3xl font-extrabold text-emerald-400 font-mono">
                {data?.approvedTeams || 0}
              </div>
              <span className="text-[11px] text-slate-400">Verified &amp; Eligible</span>
            </div>

            <div className="p-5 ww-card space-y-1">
              <span className="font-cinzel text-xs text-[#e7ca7a] font-bold">Pending Review</span>
              <div className="text-3xl font-extrabold text-amber-400 font-mono">
                {data?.pendingTeams || 0}
              </div>
              <Link href="/admin/registrations" className="text-[11px] text-amber-300 hover:underline">
                Review submissions →
              </Link>
            </div>

            <div className="p-5 ww-card space-y-1">
              <span className="font-cinzel text-xs text-[#e7ca7a] font-bold">Active Device Wards</span>
              <div className="text-3xl font-extrabold text-[#ffd700] font-mono">
                {data?.activeTeamsCount || 0}
              </div>
              <span className="text-[11px] text-slate-400">Single-PC Rule Locked</span>
            </div>
          </div>

          {/* Examination Live Telemetry */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Arena Hall Status */}
            <div className="p-6 ww-card space-y-4">
              <h3 className="font-cinzel text-sm font-bold text-[#ffd700] uppercase tracking-wider flex items-center gap-2">
                <Clock className="w-4 h-4 text-[#ffd700]" /> Arena Hall Status
              </h3>

              <div className="space-y-3 text-xs">
                <div className="flex justify-between items-center p-2.5 rounded-lg bg-[#0c0e15] border border-[#c5a059]/25 font-sans">
                  <span className="text-slate-400">Not Started:</span>
                  <span className="font-mono font-bold text-slate-200">
                    {data?.notStartedTeams || 0}
                  </span>
                </div>

                <div className="flex justify-between items-center p-2.5 rounded-lg bg-[#0c0e15] border border-[#c5a059]/25 font-sans">
                  <span className="text-[#ffd700] font-semibold">Currently Coding:</span>
                  <span className="font-mono font-bold text-[#ffd700]">{data?.codingTeams || 0}</span>
                </div>

                <div className="flex justify-between items-center p-2.5 rounded-lg bg-[#0c0e15] border border-[#c5a059]/25 font-sans">
                  <span className="text-emerald-400 font-semibold">Submitted &amp; Evaluated:</span>
                  <span className="font-mono font-bold text-emerald-400">
                    {data?.submittedTeams || 0}
                  </span>
                </div>
              </div>
            </div>

            {/* Quiz Platform & Proctoring Engine Status */}
            <div className="p-6 ww-card space-y-4 md:col-span-2">
              <div className="flex items-center justify-between">
                <h3 className="font-cinzel text-sm font-bold text-[#ffd700] uppercase tracking-wider flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-[#ffd700]" /> Quiz Platform &amp; Proctoring Engine
                </h3>
                <span className="text-xs px-2.5 py-0.5 rounded-full font-mono bg-emerald-500/15 text-emerald-300 border border-emerald-500/40 flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping inline-block" />
                  <span>Real-Time Stream Active</span>
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div className="p-3 rounded-lg bg-[#0c0e15] border border-[#c5a059]/30">
                  <span className="text-slate-400 block text-[11px] font-cinzel">Submitted Teams</span>
                  <span className="text-lg font-bold text-white font-mono">
                    {data?.submittedTeams || 0}
                  </span>
                </div>

                <div className="p-3 rounded-lg bg-[#0c0e15] border border-[#c5a059]/30">
                  <span className="text-slate-400 block text-[11px] font-cinzel">Active In-Exam</span>
                  <span className="text-lg font-bold text-[#ffd700] font-mono">
                    {data?.codingTeams || 0}
                  </span>
                </div>

                <div className="p-3 rounded-lg bg-[#0c0e15] border border-[#c5a059]/30">
                  <span className="text-slate-400 block text-[11px] font-cinzel">Tab Switch Alerts</span>
                  <span className="text-lg font-bold text-amber-300 font-mono">
                    {data?.tabSwitchLogs || 0}
                  </span>
                </div>

                <div className="p-3 rounded-lg bg-[#0c0e15] border border-[#c5a059]/30">
                  <span className="text-slate-400 block text-[11px] font-cinzel">Copy-Paste Logs</span>
                  <span className="text-lg font-bold text-rose-400 font-mono">
                    {data?.copyPasteLogs || 0}
                  </span>
                </div>
              </div>

              <div className="p-3 rounded-lg bg-[#06070a] border border-[#c5a059]/25 text-[11px] text-slate-400 flex items-center justify-between font-sans">
                <span>
                  Real-time Database: <code className="text-[#ffd700]">Firebase Firestore</code>
                </span>
                <span className="text-emerald-400">4 Competition Rounds Live &amp; Synchronized</span>
              </div>
            </div>
          </div>

          {/* Quick Access Actions across all key sectors */}
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <Link
              href="/admin/questions"
              className="p-5 ww-card hover:border-[#ffd700] transition-colors flex items-center justify-between"
            >
              <div>
                <h4 className="font-cinzel text-sm font-bold text-white">Question Setting</h4>
                <p className="text-xs text-slate-400 mt-0.5 font-sans">Manage problems &amp; rounds.</p>
              </div>
              <ArrowRight className="w-4 h-4 text-[#ffd700]" />
            </Link>

            <Link
              href="/admin/event"
              className="p-5 ww-card hover:border-[#ffd700] transition-colors flex items-center justify-between"
            >
              <div>
                <h4 className="font-cinzel text-sm font-bold text-white">Event Operations</h4>
                <p className="text-xs text-slate-400 mt-0.5 font-sans">Start, stop &amp; timer controls.</p>
              </div>
              <ArrowRight className="w-4 h-4 text-[#ffd700]" />
            </Link>

            <Link
              href="/admin/registrations"
              className="p-5 ww-card hover:border-[#ffd700] transition-colors flex items-center justify-between"
            >
              <div>
                <h4 className="font-cinzel text-sm font-bold text-white">Participants</h4>
                <p className="text-xs text-slate-400 mt-0.5 font-sans">View &amp; manage registered teams.</p>
              </div>
              <ArrowRight className="w-4 h-4 text-[#ffd700]" />
            </Link>

            <Link
              href="/admin/submissions"
              className="p-5 ww-card hover:border-[#ffd700] transition-colors flex items-center justify-between"
            >
              <div>
                <h4 className="font-cinzel text-sm font-bold text-white">Submissions</h4>
                <p className="text-xs text-slate-400 mt-0.5 font-sans">Monitor code solutions &amp; results.</p>
              </div>
              <ArrowRight className="w-4 h-4 text-[#ffd700]" />
            </Link>
          </div>
        </>
      )}
    </div>
  );
}
