"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Calendar,
  Play,
  StopCircle,
  RotateCcw,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Shield,
  Send,
  Loader2,
  Timer,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { modalAlert, modalConfirm } from "@/components/ui/modal-popup";
import { EventConfig, EventStatus } from "@/types";
import { getSyncedNow, syncWithServerTime } from "@/lib/time-sync";

export default function EventManagementPage() {
  const [config, setConfig] = useState<EventConfig | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [saveSuccess, setSaveSuccess] = useState<string | null>(null);
  const [isUpdating, setIsUpdating] = useState<boolean>(false);

  // Live countdown timer state for when event is LIVE
  const [timeRemainingSec, setTimeRemainingSec] = useState<number | null>(null);

  const fetchConfig = () => {
    const reqStart = Date.now();
    fetch("/api/config")
      .then((r) => r.json())
      .then((data) => {
        if (data.serverNow || data.serverTime) {
          syncWithServerTime(data.serverNow || data.serverTime, reqStart);
        }
        if (data.success && data.config) {
          const evt = data.config.event;
          setConfig(evt);
        }
      })
      .finally(() => setIsLoading(false));
  };

  useEffect(() => {
    fetchConfig();
  }, []);

  // Live timer tick for admin view
  useEffect(() => {
    if (!config || config.status !== "live" || !config.examEndAt) {
      setTimeRemainingSec(null);
      return;
    }

    const updateTimer = () => {
      const endMs = new Date(config.examEndAt).getTime();
      const diff = Math.max(0, Math.floor((endMs - getSyncedNow()) / 1000));
      setTimeRemainingSec(diff);
    };

    updateTimer();
    const interval = setInterval(updateTimer, 1000);
    return () => clearInterval(interval);
  }, [config]);

  const saveEventSettings = async (overrideStatus?: EventStatus, customUpdates?: Partial<EventConfig>) => {
    if (!config) return;
    setIsUpdating(true);

    const now = Date.now();
    const durationMins = Number(config.durationMinutes) || 0;
    const durationMs = durationMins * 60 * 1000;

    let updated: EventConfig = {
      ...config,
      durationMinutes: durationMins,
      ...customUpdates,
    };

    if (overrideStatus) {
      updated.status = overrideStatus;

      if (overrideStatus === "live") {
        // Compute synchronized start and end timestamps
        const startTime = new Date(now).toISOString();
        const endTime = new Date(now + durationMs).toISOString();
        updated.eventStartAt = startTime;
        updated.examStartAt = startTime;
        updated.examEndAt = endTime;
      } else if (overrideStatus === "ended") {
        const endTime = new Date(now).toISOString();
        updated.eventEndAt = endTime;
        updated.examEndAt = endTime;
      }
    }

    try {
      const res = await fetch("/api/config", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          section: "event",
          data: updated,
          reason: overrideStatus
            ? `Admin changed event status to: ${overrideStatus.toUpperCase()} with duration: ${durationMins}m`
            : "Admin updated event general configuration",
        }),
      });
      const data = await res.json();
      if (data.success) {
        setConfig(data.config.event);
        if (overrideStatus === "ended") {
          sessionStorage.setItem("admin_grace_end_at", String(Date.now() + 60000));
        }
        setSaveSuccess(
          overrideStatus
            ? `Event transitioned to ${overrideStatus.toUpperCase()}`
            : "Event settings saved!"
        );
        setTimeout(() => setSaveSuccess(null), 4000);
      }
    } catch (e) {
      modalAlert("Failed to update event state.", "Event Update Error", "error");
    } finally {
      setIsUpdating(false);
    }
  };

  const handleAction = async (status: EventStatus, label: string) => {
    const mins = Number(config?.durationMinutes) || 0;
    let message = `Are you sure you want to ${label} the event? This affects all participating teams in real-time.`;

    if (status === "live") {
      message = `Start ONE DAY INTRACODATHON 2k26 now? This will launch the synchronized ${mins > 0 ? `${mins}-minute ` : ""}countdown across all participant terminals simultaneously.`;
    } else if (status === "ended") {
      message = `Are you sure you want to END the event? Active participant terminals will be immediately stopped and redirected to the Ended page.`;
    }

    const ok = await modalConfirm(message, "Event State Transition", status === "ended" ? "error" : "warning");
    if (ok) {
      saveEventSettings(status);
    }
  };

  const handleResetEvent = async () => {
    const ok = await modalConfirm(
      "Are you sure you want to RESET the competition to WAITING state?\n\n• The following event data will be cleanly wiped:\n  - Leaderboard standings & candidate quiz results\n  - Active candidate sessions & device locks (so candidates can re-login)\n  - Proctoring logs\n\n• STRICTLY PRESERVED:\n  - All registered teams & member profiles\n  - All quiz questions & answer choices\n  - All competition rounds\n  - Event settings & identity",
      "Reset Event Confirmation",
      "warning"
    );

    if (!ok) return;

    setIsUpdating(true);
    try {
      const res = await fetch("/api/admin/reset-event", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
      });
      const data = await res.json();
      if (data.success) {
        setSaveSuccess("Event successfully reset to WAITING state! Submissions and progress cleared.");
        fetchConfig();
        setTimeout(() => setSaveSuccess(null), 5000);
      } else {
        modalAlert(data.error || "Failed to reset event.", "Reset Error", "error");
      }
    } catch (e: any) {
      modalAlert(e.message || "Failed to reset event.", "Network Error", "error");
    } finally {
      setIsUpdating(false);
    }
  };

  if (isLoading || !config) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <Loader2 className="w-8 h-8 animate-spin text-cyan-400" />
      </div>
    );
  }

  const getStatusBadge = (status: EventStatus) => {
    const map: Record<EventStatus, { color: string; label: string }> = {
      draft: { color: "bg-slate-800 text-slate-300 border-slate-700", label: "DRAFT" },
      scheduled: { color: "bg-blue-500/10 text-blue-400 border-blue-500/30", label: "SCHEDULED" },
      registration_open: { color: "bg-emerald-500/10 text-emerald-400 border-emerald-500/30", label: "REGISTRATION OPEN" },
      registration_closed: { color: "bg-amber-500/10 text-amber-400 border-amber-500/30", label: "REGISTRATION CLOSED" },
      ready_to_start: { color: "bg-cyan-500/10 text-cyan-400 border-cyan-500/30", label: "READY TO START" },
      waiting: { color: "bg-cyan-500/15 text-cyan-300 border-cyan-500/40", label: "WAITING ROOM" },
      live: { color: "bg-emerald-500/20 text-emerald-300 border-emerald-500/50 animate-pulse", label: "LIVE NOW" },
      paused: { color: "bg-orange-500/10 text-orange-400 border-orange-500/30", label: "PAUSED" },
      ended: { color: "bg-slate-800 text-slate-400 border-slate-700", label: "ENDED" },
      cancelled: { color: "bg-rose-500/10 text-rose-400 border-rose-500/30", label: "CANCELLED" },
    };
    const s = map[status] || map.draft;
    return (
      <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-bold border font-mono ${s.color}`}>
        {s.label}
      </span>
    );
  };

  const formatRemainingTime = (totalSec: number) => {
    const hrs = Math.floor(totalSec / 3600);
    const mins = Math.floor((totalSec % 3600) / 60);
    const secs = totalSec % 60;
    if (hrs > 0) {
      return `${hrs.toString().padStart(2, "0")}:${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
    }
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };


  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-white">Event Lifecycle Management</h1>
        </div>

        <div className="flex items-center gap-3">
          {getStatusBadge(config.status)}
        </div>
      </div>

      {saveSuccess && (
        <div className="p-4 rounded-xl bg-emerald-950/60 border border-emerald-700 text-emerald-200 text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{saveSuccess}</span>
        </div>
      )}

      {/* Synchronized Timer & Duration Control Panel */}
      <div className="p-6 rounded-2xl bg-gradient-to-r from-slate-900 via-slate-900 to-indigo-950/40 border border-cyan-500/30 space-y-4 shadow-2xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
              <Timer className="w-4 h-4 text-cyan-400" /> Synchronized Event Duration &amp; Timer
            </h3>
            <p className="text-xs text-slate-400">
              When started, this exact countdown is broadcast to all active participant terminals.
            </p>
          </div>

          {config.status === "live" && timeRemainingSec !== null && (
            <div className="px-4 py-2 rounded-xl bg-emerald-950/80 border border-emerald-500/50 flex items-center gap-3 shadow-[0_0_20px_rgba(16,185,129,0.3)]">
              <span className="relative flex h-3 w-3">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500"></span>
              </span>
              <div className="text-right">
                <span className="text-[10px] text-emerald-300 uppercase font-mono block">LIVE REMAINING</span>
                <span className="font-mono text-lg font-bold text-emerald-300">
                  {formatRemainingTime(timeRemainingSec)}
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Read-Only Duration Display (Configured strictly via Timer & Duration Settings nav) */}
        <div className="p-4 rounded-xl bg-navy-950/90 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                Configured Event Duration:
              </span>
              <span className="text-base font-mono font-bold text-cyan-300">
                {config.durationMinutes ? `${config.durationMinutes} Minutes (${Math.floor(config.durationMinutes / 60)}h ${config.durationMinutes % 60 ? `${config.durationMinutes % 60}m` : ""})` : "Stored in DB"}
              </span>
            </div>
            <p className="text-[11px] text-slate-400">
              Read-Only: Event &amp; question timers cannot be modified here. All duration rules are strictly managed via the dedicated <strong className="text-amber-400 font-mono">Timer &amp; Duration Settings</strong> navigation module.
            </p>
          </div>

          <Link
            href="/admin/timer-settings"
            className="shrink-0 px-4 py-2 rounded-lg bg-amber-500/10 border border-amber-500/40 text-amber-300 hover:bg-amber-500/20 text-xs font-cinzel font-bold tracking-wider flex items-center gap-1.5 transition-all shadow-[0_0_15px_rgba(245,158,11,0.15)]"
          >
            <Clock className="w-3.5 h-3.5 text-amber-400" />
            <span>Open Timer Settings &rarr;</span>
          </Link>
        </div>

        {/* Start/End Time Indicators */}
        {config.examStartAt && config.examEndAt && (
          <div className="p-3 rounded-lg bg-navy-950/80 border border-slate-800 grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs font-mono text-slate-400">
            <div>
              <span className="text-slate-500">Official Start:</span>{" "}
              <span className="text-slate-200">{new Date(config.examStartAt).toLocaleTimeString()}</span>
            </div>
            <div>
              <span className="text-slate-500">Official Deadline:</span>{" "}
              <span className="text-cyan-300">{new Date(config.examEndAt).toLocaleTimeString()}</span>
            </div>
          </div>
        )}
      </div>

      {/* Primary Lifecycle Control Action Center */}
      <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-5 shadow-2xl">
        <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
          <Play className="w-4 h-4 text-cyan-400" /> Event Execution Controls
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <Button
            variant="cyan"
            size="md"
            disabled={config.status === "live"}
            onClick={() => handleAction("live", "START")}
            className="w-full justify-center"
          >
            <Play className="w-4 h-4 mr-1.5 fill-current" /> Start Event
          </Button>

          <Button
            variant="danger"
            size="md"
            disabled={config.status === "ended"}
            onClick={() => handleAction("ended", "END")}
            className="w-full justify-center"
          >
            <StopCircle className="w-4 h-4 mr-1.5" /> End Event
          </Button>

          <Button
            type="button"
            variant="outline"
            size="md"
            disabled={isUpdating}
            onClick={handleResetEvent}
            className="w-full justify-center text-amber-400 border-amber-500/50 hover:bg-amber-500/20 font-bold font-mono"
          >
            <RotateCcw className="w-4 h-4 mr-1.5" /> Reset Event
          </Button>
        </div>
      </div>
    </div>
  );
}
