"use client";

import React, { useEffect, useState } from "react";
import {
  Bell,
  Send,
  Trash2,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  ShieldAlert,
  Flame,
  Clock,
  HelpCircle,
  Users,
  Target,
  Sparkles,
  Radio,
  Eye,
  Info,
  Terminal,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Announcement } from "@/types";

interface ProctorTeamStat {
  teamId: string;
  teamName: string;
  collegeName?: string;
  pasteCount: number;
  tabSwitchCount: number;
}

interface RegistrationTeam {
  id: string;
  teamName: string;
  collegeName: string;
  status: string;
  examStatus: string;
}

export default function NotificationManagementPage() {
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [newTitle, setNewTitle] = useState<string>("");
  const [newMessage, setNewMessage] = useState<string>("");
  const [newPriority, setNewPriority] = useState<"low" | "medium" | "high" | "critical">("critical");
  const [newTarget, setNewTarget] = useState<"all" | "approved" | "active" | "tab_switched" | "copy_paste" | "specific">("tab_switched");
  const [selectedTeamId, setSelectedTeamId] = useState<string>("");
  const [teams, setTeams] = useState<RegistrationTeam[]>([]);
  const [proctorStats, setProctorStats] = useState<ProctorTeamStat[]>([]);
  const [saveSuccess, setSaveSuccess] = useState<boolean>(false);
  const [isBroadcasting, setIsBroadcasting] = useState<boolean>(false);

  // Helper to ensure announcements is always an array
  const normalizeAnnouncements = (raw: any): Announcement[] => {
    if (Array.isArray(raw)) return raw;
    if (raw && typeof raw === "object") return Object.values(raw);
    return [];
  };

  // Fetch announcements, teams, and proctoring logs
  useEffect(() => {
    Promise.all([
      fetch("/api/config").then((r) => r.json()),
      fetch("/api/admin/registrations").then((r) => r.json()).catch(() => ({ teams: [] })),
      fetch("/api/admin/proctor").then((r) => r.json()).catch(() => ({ teamStats: [] })),
    ])
      .then(([configData, regData, procData]) => {
        if (configData.success && configData.config) {
          setAnnouncements(normalizeAnnouncements(configData.config.announcements));
        }
        if (regData.teams && Array.isArray(regData.teams)) {
          setTeams(regData.teams);
          if (regData.teams.length > 0 && !selectedTeamId) {
            setSelectedTeamId(regData.teams[0].id);
          }
        }
        if (procData.teamStats && Array.isArray(procData.teamStats)) {
          setProctorStats(procData.teamStats);
        }
      })
      .finally(() => setIsLoading(false));
  }, []);

  // Quick Preset Templates
  const applyPreset = (preset: {
    title: string;
    message: string;
    target: "all" | "approved" | "active" | "tab_switched" | "copy_paste" | "specific";
    priority: "low" | "medium" | "high" | "critical";
  }) => {
    setNewTitle(preset.title);
    setNewMessage(preset.message);
    setNewTarget(preset.target);
    setNewPriority(preset.priority);
  };

  // Tab switch violators count
  const tabSwitchedTeams = proctorStats.filter((t) => t.tabSwitchCount > 0);
  const copyPasteTeams = proctorStats.filter((t) => t.pasteCount > 0);

  // Compute estimated recipient count
  const getRecipientEstimate = () => {
    switch (newTarget) {
      case "all":
        return `${teams.length} registered team(s)`;
      case "approved":
        return `${teams.filter((t) => t.status === "approved").length} approved team(s)`;
      case "active":
        return `${teams.filter((t) => t.examStatus === "in_progress").length || "All active coding"} team(s)`;
      case "tab_switched":
        return `${tabSwitchedTeams.length} team(s) with tab-switching violations`;
      case "copy_paste":
        return `${copyPasteTeams.length} team(s) with external paste detections`;
      case "specific": {
        const found = teams.find((t) => t.id === selectedTeamId);
        return found ? `Direct Toast to ${found.teamName} (${found.id})` : "1 Specific Team";
      }
      default:
        return "All Teams";
    }
  };

  const handleBroadcast = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newMessage.trim()) return;

    setIsBroadcasting(true);
    const selectedTeamObj = teams.find((t) => t.id === selectedTeamId);

    const newAnn: Announcement = {
      id: `ann-${Date.now()}`,
      title: newTitle.trim(),
      message: newMessage.trim(),
      priority: newPriority,
      target: newTarget,
      targetTeamId: newTarget === "specific" ? selectedTeamId : undefined,
      targetTeamName: newTarget === "specific" && selectedTeamObj ? selectedTeamObj.teamName : undefined,
      published: true,
      createdAt: Date.now(),
    };

    const currentList = Array.isArray(announcements) ? announcements : [];
    const updated = [newAnn, ...currentList];

    try {
      const res = await fetch("/api/config", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          section: "announcements",
          data: updated,
          reason: `Broadcasted toast announcement "${newAnn.title}" to target "${newAnn.target}"`,
        }),
      });
      const data = await res.json();
      if (data.success && data.config) {
        setAnnouncements(normalizeAnnouncements(data.config.announcements));
        setNewTitle("");
        setNewMessage("");
        setSaveSuccess(true);
        setTimeout(() => setSaveSuccess(false), 4000);
      }
    } catch (e) {
      alert("Failed to broadcast announcement.");
    } finally {
      setIsBroadcasting(false);
    }
  };

  const handleDelete = async (id: string) => {
    const currentList = Array.isArray(announcements) ? announcements : [];
    const updated = currentList.filter((a) => a.id !== id);
    // Optimistic UI update immediately
    setAnnouncements(updated);

    try {
      const res = await fetch(`/api/config?announcementId=${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (data.success && data.config) {
        setAnnouncements(normalizeAnnouncements(data.config.announcements));
      } else {
        alert(data.error || "Failed to delete announcement.");
        setAnnouncements(currentList);
      }
    } catch (e) {
      alert("Failed to delete announcement.");
      setAnnouncements(currentList);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <Loader2 className="w-8 h-8 animate-spin text-[#ffd700]" />
      </div>
    );
  }

  return (
    <div className="space-y-8 max-w-6xl mx-auto pb-12">
      {/* Header */}
      <div className="border-b border-[#c5a059]/20 pb-5">
        <div className="flex items-center gap-3 mb-2">
          <div className="w-10 h-10 rounded-xl bg-[#c5a059]/10 border border-[#c5a059]/30 flex items-center justify-center text-[#ffd700]">
            <Radio className="w-5 h-5 animate-pulse" />
          </div>
          <div>
            <h1 className="text-2xl font-cinzel font-bold text-white tracking-wide">
              Notification & Toast Broadcast Control
            </h1>
            <p className="text-xs text-[#c5a059] font-sans">
              Dispatch real-time proctor decrees, tab-switch warnings, and instant toast alerts directly to contestant coding terminals.
            </p>
          </div>
        </div>
      </div>

      {/* Quick Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 text-xs font-mono">
        <div className="p-4 rounded-xl bg-[#0c0e15] border border-[#c5a059]/30 flex items-center justify-between">
          <div>
            <div className="text-slate-400">Total Registered Teams</div>
            <div className="text-lg font-bold text-white mt-1">{teams.length}</div>
          </div>
          <Users className="w-6 h-6 text-[#ffd700]" />
        </div>

        <div className="p-4 rounded-xl bg-[#0c0e15] border border-rose-500/30 flex items-center justify-between">
          <div>
            <div className="text-rose-400">Tab-Switch Violators</div>
            <div className="text-lg font-bold text-rose-300 mt-1">{tabSwitchedTeams.length} Teams</div>
          </div>
          <Flame className="w-6 h-6 text-rose-400 animate-pulse" />
        </div>

        <div className="p-4 rounded-xl bg-[#0c0e15] border border-amber-500/30 flex items-center justify-between">
          <div>
            <div className="text-amber-400">Paste Flagged Teams</div>
            <div className="text-lg font-bold text-amber-300 mt-1">{copyPasteTeams.length} Teams</div>
          </div>
          <ShieldAlert className="w-6 h-6 text-amber-400" />
        </div>

        <div className="p-4 rounded-xl bg-[#0c0e15] border border-cyan-500/30 flex items-center justify-between">
          <div>
            <div className="text-cyan-400">Active Announcements</div>
            <div className="text-lg font-bold text-cyan-300 mt-1">{announcements.length} Live</div>
          </div>
          <Bell className="w-6 h-6 text-cyan-400" />
        </div>
      </div>

      {/* Success Alert Banner */}
      {saveSuccess && (
        <div className="p-4 rounded-xl bg-emerald-950/70 border border-emerald-600 text-emerald-200 text-xs flex items-center gap-3 animate-in fade-in slide-in-from-top-2">
          <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
          <div>
            <div className="font-bold text-emerald-300">Toast Dispatched Successfully!</div>
            <div>Contestant terminals matching the target audience will display the floating alert toast immediately on their next status poll.</div>
          </div>
        </div>
      )}

      {/* Rapid Proctor Message Presets */}
      <div className="p-5 rounded-2xl bg-[#0c0e15] border border-[#c5a059]/30 space-y-3">
        <div className="flex items-center gap-2 text-xs font-cinzel font-bold text-[#ffd700] uppercase tracking-wider">
          <Sparkles className="w-4 h-4 text-[#ffd700]" /> 1-Click Quick Proctor Presets
        </div>
        <p className="text-[11px] text-slate-400">
          Click any preset below to instantly populate the broadcast headline, message, target audience, and priority:
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 pt-1">
          <button
            type="button"
            onClick={() =>
              applyPreset({
                title: "⚠️ PROCTOR ALERT: Tab-Switch Violation Detected!",
                message:
                  "Our automated proctoring engine detected navigation away from your examination window. Tab switching is strictly prohibited. Continued violations will freeze your terminal and trigger immediate disqualification.",
                target: "tab_switched",
                priority: "critical",
              })
            }
            className="p-3 rounded-xl bg-rose-950/30 border border-rose-500/40 hover:border-rose-400 text-left transition-all hover:bg-rose-950/50 group"
          >
            <div className="flex items-center justify-between font-bold text-rose-300 text-xs mb-1">
              <span className="flex items-center gap-1.5">
                <Flame className="w-3.5 h-3.5 text-rose-400" /> Tab-Switch Warning
              </span>
              <span className="text-[10px] uppercase font-mono px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-300 border border-rose-500/40">
                Critical
              </span>
            </div>
            <div className="text-[11px] text-rose-200/80 line-clamp-2">
              Automated warning sent only to teams with recorded tab-switches.
            </div>
          </button>

          <button
            type="button"
            onClick={() =>
              applyPreset({
                title: "⚠️ INTEGRITY NOTICE: External Paste Detected!",
                message:
                  "External clipboard pasting has been logged. Quiz rules require all work to be completed inside this portal. Any external copying will result in automatic score nullification.",
                target: "copy_paste",
                priority: "high",
              })
            }
            className="p-3 rounded-xl bg-amber-950/30 border border-amber-500/40 hover:border-amber-400 text-left transition-all hover:bg-amber-950/50 group"
          >
            <div className="flex items-center justify-between font-bold text-amber-300 text-xs mb-1">
              <span className="flex items-center gap-1.5">
                <ShieldAlert className="w-3.5 h-3.5 text-amber-400" /> External Paste Alert
              </span>
              <span className="text-[10px] uppercase font-mono px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/40">
                High
              </span>
            </div>
            <div className="text-[11px] text-amber-200/80 line-clamp-2">
              Alerts teams that pasted code from outside into the editor.
            </div>
          </button>

          <button
            type="button"
            onClick={() =>
              applyPreset({
                title: "⏳ Proctor Notice: 15 Minutes Remaining",
                message:
                  "Attention contestants: Exactly 15 minutes remain in the examination. Ensure your solutions are thoroughly compiled, test cases pass, and the final solution is submitted before time runs out.",
                target: "active",
                priority: "high",
              })
            }
            className="p-3 rounded-xl bg-[#c5a059]/15 border border-[#c5a059]/40 hover:border-[#ffd700] text-left transition-all hover:bg-[#c5a059]/25 group"
          >
            <div className="flex items-center justify-between font-bold text-[#ffd700] text-xs mb-1">
              <span className="flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-[#ffd700]" /> 15-Minute Countdown
              </span>
              <span className="text-[10px] uppercase font-mono px-1.5 py-0.5 rounded bg-[#c5a059]/20 text-[#ffd700] border border-[#c5a059]/40">
                High
              </span>
            </div>
            <div className="text-[11px] text-slate-300 line-clamp-2">
              Time warning delivered to all active quiz terminals.
            </div>
          </button>

          <button
            type="button"
            onClick={() =>
              applyPreset({
                title: "📢 Official Clarification: Quiz Navigation & Saving",
                message:
                  "Notice to all contestants: Select or enter your answer before the per-question timer expires. Your answer is automatically saved when the timer reaches 00:00.",
                target: "all",
                priority: "medium",
              })
            }
            className="p-3 rounded-xl bg-cyan-950/30 border border-cyan-500/40 hover:border-cyan-400 text-left transition-all hover:bg-cyan-950/50 group"
          >
            <div className="flex items-center justify-between font-bold text-cyan-300 text-xs mb-1">
              <span className="flex items-center gap-1.5">
                <HelpCircle className="w-3.5 h-3.5 text-cyan-400" /> Quiz Navigation Clarification
              </span>
              <span className="text-[10px] uppercase font-mono px-1.5 py-0.5 rounded bg-cyan-500/20 text-cyan-300 border border-cyan-500/40">
                Medium
              </span>
            </div>
            <div className="text-[11px] text-cyan-200/80 line-clamp-2">
              Clarification sent to all registered tournament teams.
            </div>
          </button>

          <button
            type="button"
            onClick={() =>
              applyPreset({
                title: "🛡️ Terminal Check: Strict One-PC Rule Active",
                message:
                  "Strict one-computer policy is actively enforced. All team members must participate from the primary registered computer. Any secondary login attempts are blocked and logged.",
                target: "active",
                priority: "critical",
              })
            }
            className="p-3 rounded-xl bg-indigo-950/30 border border-indigo-500/40 hover:border-indigo-400 text-left transition-all hover:bg-indigo-950/50 group"
          >
            <div className="flex items-center justify-between font-bold text-indigo-300 text-xs mb-1">
              <span className="flex items-center gap-1.5">
                <Radio className="w-3.5 h-3.5 text-indigo-400" /> 1-PC Rule Decree
              </span>
              <span className="text-[10px] uppercase font-mono px-1.5 py-0.5 rounded bg-indigo-500/20 text-indigo-300 border border-indigo-500/40">
                Critical
              </span>
            </div>
            <div className="text-[11px] text-indigo-200/80 line-clamp-2">
              Broadcasts single computer rule to all active teams.
            </div>
          </button>

          <button
            type="button"
            onClick={() =>
              applyPreset({
                title: "⏱️ Guide: Question Timer & Auto-Advance",
                message:
                  "Each question has an independent countdown timer. Click 'Save & Next' once you are confident, or let the timer automatically save your selected answer and advance to the next question.",
                target: "active",
                priority: "high",
              })
            }
            className="p-3 rounded-xl bg-emerald-950/30 border border-emerald-500/40 hover:border-emerald-400 text-left transition-all hover:bg-emerald-950/50 group"
          >
            <div className="flex items-center justify-between font-bold text-emerald-300 text-xs mb-1">
              <span className="flex items-center gap-1.5">
                <Terminal className="w-3.5 h-3.5 text-emerald-400" /> Quiz Timer Guide
              </span>
              <span className="text-[10px] uppercase font-mono px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                High
              </span>
            </div>
            <div className="text-[11px] text-emerald-200/80 line-clamp-2">
              Explains how question timers and auto-save work during the quiz.
            </div>
          </button>
        </div>
      </div>

      {/* Main Broadcast Dispatch Form & Live Toast Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Form Column */}
        <form
          onSubmit={handleBroadcast}
          className="lg:col-span-7 p-6 rounded-2xl bg-[#0c0e15] border border-[#c5a059]/30 space-y-5 shadow-2xl relative"
        >
          <div className="flex items-center justify-between border-b border-[#c5a059]/20 pb-3">
            <h3 className="text-sm font-cinzel font-bold text-[#ffd700] uppercase tracking-wider flex items-center gap-2">
              <Send className="w-4 h-4 text-[#ffd700]" /> Dispatch Toast Announcement
            </h3>
            <span className="text-[11px] font-mono text-[#c5a059] flex items-center gap-1">
              <Target className="w-3.5 h-3.5" /> Toast Target: {newTarget.toUpperCase()}
            </span>
          </div>

          <div className="space-y-4 text-xs">
            {/* Target Audience Dropdown */}
            <div>
              <label className="block text-xs font-semibold text-slate-200 mb-1.5 flex items-center justify-between">
                <span>Target Audience *</span>
                <span className="text-[11px] font-mono text-[#ffd700]">
                  Recipient Count: {getRecipientEstimate()}
                </span>
              </label>
              <select
                value={newTarget}
                onChange={(e) => setNewTarget(e.target.value as any)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#06070a] border border-[#c5a059]/40 text-white font-medium focus:border-[#ffd700] focus:ring-1 focus:ring-[#ffd700] outline-none"
              >
                <option value="all">🌐 All Registered Teams</option>
                <option value="approved">✅ Approved Teams Only</option>
                <option value="active">💻 Active Coding Teams Only</option>
                <option value="tab_switched">⚠️ Tab-Switched Teams (Violators)</option>
                <option value="copy_paste">📋 Copy-Paste Flagged Teams</option>
                <option value="specific">🎯 Specific Team (Direct Message)</option>
              </select>
            </div>

            {/* Target Audience Explanation Banner */}
            <div className="p-3 rounded-xl bg-[#06070a] border border-[#c5a059]/20 text-[11px] text-slate-300 flex items-start gap-2.5">
              <Info className="w-4 h-4 text-[#ffd700] shrink-0 mt-0.5" />
              <div>
                {newTarget === "tab_switched" && (
                  <span className="text-rose-300 font-semibold">
                    Targeting Tab-Switched Teams: Only teams that have switched tabs away from the exam will receive this toast alert. Teams with 0 tab switches will NOT see this message.
                  </span>
                )}
                {newTarget === "copy_paste" && (
                  <span className="text-amber-300 font-semibold">
                    Targeting External Paste Teams: Only teams with external clipboard copy-paste logs will receive this toast alert.
                  </span>
                )}
                {newTarget === "all" && (
                  <span>Broadcast to all contestants: Displayed as an urgent notification on every registered team screen.</span>
                )}
                {newTarget === "active" && (
                  <span>Active Coding Teams: Delivered to all contestant terminals currently solving questions.</span>
                )}
                {newTarget === "approved" && (
                  <span>Approved Teams: Delivered to all verified and approved tournament teams.</span>
                )}
                {newTarget === "specific" && (
                  <span className="text-cyan-300 font-semibold">
                    Direct Team Toast: Sent exclusively to the single selected team terminal below.
                  </span>
                )}
              </div>
            </div>

            {/* Specific Team Selector (if specific chosen) */}
            {newTarget === "specific" && (
              <div className="p-3 rounded-xl bg-[#06070a] border border-cyan-500/40 space-y-2">
                <label className="block text-xs font-semibold text-cyan-300">Select Specific Target Team:</label>
                <select
                  value={selectedTeamId}
                  onChange={(e) => setSelectedTeamId(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#0c0e15] border border-cyan-500/40 text-white font-mono text-xs focus:border-cyan-300 outline-none"
                >
                  {teams.map((t) => {
                    const proc = proctorStats.find((p) => p.teamId === t.id);
                    const switches = proc?.tabSwitchCount || 0;
                    return (
                      <option key={t.id} value={t.id}>
                        [{t.id}] {t.teamName} - {t.collegeName} (Tab Switches: {switches})
                      </option>
                    );
                  })}
                </select>
              </div>
            )}

            {/* Headline */}
            <div>
              <label className="block text-xs font-semibold text-slate-200 mb-1.5">Headline *</label>
              <input
                type="text"
                required
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="e.g. ⚠️ Warning: Tab Switching Detected on Terminal"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#06070a] border border-[#c5a059]/40 text-white font-medium focus:border-[#ffd700] focus:ring-1 focus:ring-[#ffd700] outline-none"
              />
            </div>

            {/* Announcement Body */}
            <div>
              <label className="block text-xs font-semibold text-slate-200 mb-1.5">Announcement Message *</label>
              <textarea
                rows={4}
                required
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                placeholder="Enter detailed instructions, proctor notice, or violation decree..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#06070a] border border-[#c5a059]/40 text-white font-sans text-xs focus:border-[#ffd700] focus:ring-1 focus:ring-[#ffd700] outline-none leading-relaxed"
              />
            </div>

            {/* Priority Selector */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Priority Level</label>
                <select
                  value={newPriority}
                  onChange={(e) => setNewPriority(e.target.value as any)}
                  className="w-full px-3 py-2 rounded-xl bg-[#06070a] border border-[#c5a059]/40 text-white font-mono text-xs focus:border-[#ffd700] outline-none"
                >
                  <option value="critical">🚨 Critical (Urgent Rose Glow + Audio Chime)</option>
                  <option value="high">⚠️ High (Gold Border Toast + Alert Chime)</option>
                  <option value="medium">📢 Medium (Informational Notification)</option>
                  <option value="low">ℹ️ Low (Standard Advisory)</option>
                </select>
              </div>
            </div>
          </div>

          <div className="flex justify-end pt-3 border-t border-[#c5a059]/20">
            <Button
              type="submit"
              disabled={isBroadcasting || !newTitle.trim() || !newMessage.trim()}
              className="bg-gradient-to-r from-[#ffd700] via-[#c5a059] to-[#996515] text-black font-cinzel font-bold text-xs px-6 py-2.5 rounded-xl hover:shadow-[0_0_20px_rgba(255,215,0,0.4)] transition-all flex items-center gap-2"
            >
              {isBroadcasting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" /> Dispatching...
                </>
              ) : (
                <>
                  <Send className="w-4 h-4" /> Broadcast Toast to Teams
                </>
              )}
            </Button>
          </div>
        </form>

        {/* Live Toast Preview Column */}
        <div className="lg:col-span-5 space-y-4">
          <div className="p-5 rounded-2xl bg-[#0c0e15] border border-[#c5a059]/30 space-y-4 shadow-xl">
            <div className="flex items-center justify-between border-b border-[#c5a059]/20 pb-2">
              <h3 className="text-xs font-cinzel font-bold text-[#ffd700] uppercase tracking-wider flex items-center gap-2">
                <Eye className="w-4 h-4 text-[#ffd700]" /> Live Contestant Toast Preview
              </h3>
              <span className="text-[10px] text-slate-400 font-mono">Real-Time Mockup</span>
            </div>

            <p className="text-[11px] text-slate-400">
              This is the exact floating Toast Alert that appears in the top-right of the contestant&apos;s coding workspace:
            </p>

            {/* Simulated Floating Toast Card */}
            <div
              className={`p-4 rounded-2xl bg-[#06070a]/95 backdrop-blur-xl border-2 transition-all ${
                newPriority === "critical"
                  ? "border-rose-500 shadow-[0_0_25px_rgba(244,63,94,0.35)]"
                  : newPriority === "high"
                  ? "border-[#ffd700] shadow-[0_0_25px_rgba(255,215,0,0.25)]"
                  : "border-[#c5a059]/60 shadow-[0_0_15px_rgba(197,160,89,0.15)]"
              }`}
            >
              {/* Toast Header */}
              <div className="flex items-start justify-between gap-3 mb-2">
                <div className="flex items-center gap-2">
                  <div
                    className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                      newPriority === "critical"
                        ? "bg-rose-500/20 text-rose-400 border border-rose-500/50 animate-pulse"
                        : "bg-[#c5a059]/20 text-[#ffd700] border border-[#c5a059]/50"
                    }`}
                  >
                    <Bell className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`text-[9px] font-mono font-bold uppercase px-1.5 py-0.5 rounded ${
                          newPriority === "critical"
                            ? "bg-rose-500/20 text-rose-300 border border-rose-500/40"
                            : "bg-[#c5a059]/20 text-[#ffd700] border border-[#c5a059]/40"
                        }`}
                      >
                        {newPriority.toUpperCase()} PROCTOR NOTICE
                      </span>
                      <span className="text-[9px] text-slate-400 font-mono">Just Now</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Toast Title */}
              <div className="font-cinzel font-bold text-white text-xs mb-1">
                {newTitle.trim() || "Proctor Broadcast Headline"}
              </div>

              {/* Toast Body */}
              <div className="text-[11px] text-slate-300 font-sans leading-relaxed mb-3">
                {newMessage.trim() ||
                  "This message body will be displayed to contestant teams. An audible notification tone will accompany the alert."}
              </div>

              {/* Toast Footer Action */}
              <div className="flex items-center justify-between pt-2 border-t border-white/10">
                <span className="text-[10px] text-slate-500 font-mono">
                  Target: {newTarget.replace("_", " ").toUpperCase()}
                </span>
                <button
                  type="button"
                  className="px-3 py-1 rounded-lg bg-[#c5a059] hover:bg-[#ffd700] text-black font-bold text-[10px] transition-all flex items-center gap-1 shadow-md"
                >
                  <CheckCircle2 className="w-3 h-3" /> Acknowledge
                </button>
              </div>
            </div>

            {/* Sound chime notification notice */}
            <div className="p-3 rounded-xl bg-[#06070a] border border-[#c5a059]/20 text-[10px] text-slate-400 space-y-1">
              <div className="text-[#ffd700] font-bold flex items-center gap-1.5">
                <Radio className="w-3.5 h-3.5" /> High-Priority Audio Chime Enabled
              </div>
              <div>
                When dispatched, contestants will hear a distinctive multi-tone synthesizer alert chime alerting them even if their attention is focused on typing code.
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Active Broadcasts Ledger */}
      {(() => {
        const safeList = Array.isArray(announcements) ? announcements : [];
        return (
          <div className="p-6 rounded-2xl bg-[#0c0e15] border border-[#c5a059]/30 space-y-4 shadow-xl">
            <div className="flex items-center justify-between border-b border-[#c5a059]/20 pb-3">
              <h3 className="text-sm font-cinzel font-bold text-white uppercase tracking-wider flex items-center gap-2">
                <Radio className="w-4 h-4 text-[#ffd700]" /> Active Broadcasts & Decrees ({safeList.length})
              </h3>
              <span className="text-xs text-slate-400 font-mono">All Live Transmissions</span>
            </div>

            {safeList.length === 0 ? (
              <div className="p-8 text-center text-slate-500 text-xs font-mono">
                No active announcements. Broadcast your first notification above.
              </div>
            ) : (
              <div className="space-y-3">
                {safeList.map((ann) => (
                  <div
                    key={ann.id}
                    className="p-4 rounded-xl bg-[#06070a] border border-[#c5a059]/25 flex items-start justify-between gap-4 text-xs hover:border-[#ffd700]/50 transition-all"
                  >
                    <div className="space-y-1.5 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-cinzel font-bold text-white text-sm">{ann.title}</span>
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase font-mono ${
                            ann.priority === "critical"
                              ? "bg-rose-500/20 text-rose-300 border border-rose-500/40"
                              : ann.priority === "high"
                              ? "bg-amber-500/20 text-amber-300 border border-amber-500/40"
                              : "bg-cyan-500/10 text-cyan-400 border border-cyan-500/30"
                          }`}
                        >
                          {ann.priority}
                        </span>
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase font-mono bg-[#c5a059]/15 text-[#ffd700] border border-[#c5a059]/30">
                          Target: {ann.target.replace("_", " ").toUpperCase()}
                          {ann.targetTeamName ? ` (${ann.targetTeamName})` : ""}
                        </span>
                      </div>
                      <p className="text-slate-300 leading-relaxed font-sans">{ann.message}</p>
                      <span className="text-[10px] text-slate-500 block font-mono">
                        Published: {new Date(ann.createdAt).toLocaleString()}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleDelete(ann.id)}
                      className="text-slate-500 hover:text-rose-400 p-2 rounded-lg hover:bg-rose-950/30 transition-all shrink-0"
                      title="Revoke / Delete Announcement"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        );
      })()}
    </div>
  );
}
