"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Clock,
  Timer,
  Save,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  Layers,
  ShieldCheck,
  Sparkles,
  Zap,
  HelpCircle,
  ExternalLink,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { modalAlert } from "@/components/ui/modal-popup";
import { quizConfig } from "@/config/quiz-config";
import { loadQuizData, saveQuizData } from "@/lib/quiz-store";
import { QuizRound } from "@/lib/quiz-types";

export default function TimerSettingsPage() {
  const [rounds, setRounds] = useState<QuizRound[]>([]);
  const [totalEventMinutes, setTotalEventMinutes] = useState<number>(60);
  const [autoAdvanceOnTimeout, setAutoAdvanceOnTimeout] = useState<boolean>(true);
  const [strictFullscreen, setStrictFullscreen] = useState<boolean>(true);

  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [saveSuccess, setSaveSuccess] = useState<string | null>(null);

  useEffect(() => {
    // 1. Load Quiz rounds from quiz store
    const store = loadQuizData();
    setRounds(store.rounds);

    // 2. Load global event timer from /api/config if present
    fetch("/api/config")
      .then((res) => res.json())
      .then((data) => {
        if (data.success && data.config) {
          const totalMins =
            data.config.timerSettings?.totalEventMinutes ||
            data.config.event?.durationMinutes ||
            60;
          setTotalEventMinutes(Number(totalMins));
        }
      })
      .catch((e) => console.warn("Failed to load /api/config:", e))
      .finally(() => setIsLoading(false));
  }, []);

  const handleUpdateRoundSeconds = (roundId: string, seconds: number) => {
    setRounds((prev) =>
      prev.map((r) =>
        r.id === roundId
          ? { ...r, secondsPerQuestion: Math.max(5, seconds || 60) }
          : r
      )
    );
  };

  const handleSaveAll = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setIsSaving(true);

    try {
      // 1. Save rounds with their updated timers to Quiz Store & Firebase
      await saveQuizData({ rounds });

      // 2. Also persist total event timer to /api/config
      await fetch("/api/config", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          section: "timerSettings",
          data: {
            totalEventMinutes: Number(totalEventMinutes || 60),
            enablePerQuestionTimer: true,
            autoSubmitOnQuestionExpiry: true,
            strictRoundLocking: true,
            strictQuestionLocking: true,
          },
          reason: `Admin updated round timers and event duration`,
        }),
      }).catch((err) => console.warn("Config sync notice:", err));

      setSaveSuccess("Timers & round durations successfully updated and synchronized!");
      setTimeout(() => setSaveSuccess(null), 4000);
    } catch (err: any) {
      modalAlert(err.message || "Failed to save timer settings.", "Error", "error");
    } finally {
      setIsSaving(false);
    }
  };

  const secondPresets = [30, 45, 60, 90, 120, 180];
  const totalPresets = [30, 45, 60, 90, 120, 180];

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh] text-amber-300 font-cinzel text-sm">
        <Loader2 className="w-8 h-8 animate-spin text-[#ffd700] mr-3" />
        <span>Loading Timer &amp; Duration Policies...</span>
      </div>
    );
  }

  return (
    <div className="space-y-8 max-w-5xl mx-auto font-sans text-slate-200 select-none pb-12">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-[#c5a059]/30">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-cinzel text-amber-300 uppercase tracking-widest px-2 py-0.5 rounded bg-amber-500/10 border border-amber-500/30">
              Authority Center
            </span>
            <span className="text-xs text-slate-400 font-cinzel">
              {quizConfig.eventName}
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#ffd700] font-cinzel tracking-wider flex items-center gap-2.5 mt-1">
            <Timer className="w-7 h-7 text-[#ffd700]" />
            <span>Timer &amp; Duration Settings</span>
          </h1>
          <p className="text-xs text-[#e7ca7a]/80 font-sans mt-0.5">
            Configure countdown timers for all 4 quiz rounds and the overall tournament duration.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link
            href="/admin/rounds"
            className="py-2.5 px-4 rounded-xl font-cinzel text-xs uppercase tracking-wider border border-[#c5a059]/40 bg-[#131722] text-slate-300 hover:text-[#ffd700] hover:border-[#ffd700] transition-all flex items-center gap-1.5"
          >
            <Layers className="w-3.5 h-3.5 text-amber-400" />
            <span>Round Setting</span>
          </Link>

          <Button
            variant="cyan"
            size="sm"
            loading={isSaving}
            onClick={() => handleSaveAll()}
            className="py-2.5 px-6 rounded-xl font-cinzel font-bold text-xs uppercase tracking-wider bg-gradient-to-r from-[#ffd700] to-[#c5a059] text-black hover:opacity-90 transition-all flex items-center gap-2 cursor-pointer shadow-[0_0_20px_rgba(255,215,0,0.25)]"
          >
            <Save className="w-4 h-4" />
            <span>Save Timer Settings</span>
          </Button>
        </div>
      </div>

      {saveSuccess && (
        <div className="p-4 rounded-xl bg-emerald-950/80 border border-emerald-500/70 text-emerald-200 text-xs sm:text-sm flex items-center gap-2.5 animate-fadeIn shadow-[0_0_20px_rgba(16,185,129,0.25)]">
          <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
          <span className="font-semibold">{saveSuccess}</span>
        </div>
      )}

      {/* SECTION 1: PER-ROUND QUESTION TIMERS */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-[#ffd700] font-cinzel font-bold text-base tracking-wide uppercase">
            <Clock className="w-5 h-5 text-[#ffd700]" />
            <span>1. Per-Round Question Timers</span>
          </div>
          <span className="text-[11px] text-amber-300/80 font-mono">
            Applied individually to each problem in candidate view
          </span>
        </div>

        <p className="text-xs text-slate-400 leading-relaxed font-sans">
          Each question runs on an independent countdown timer based on its round type. When the countdown reaches zero, the answer is auto-saved and the candidate advances automatically.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6 pt-1">
          {rounds.filter((rnd) => rnd.enabled).map((rnd) => {
            const mins = Math.floor((rnd.secondsPerQuestion || 60) / 60);
            const secs = (rnd.secondsPerQuestion || 60) % 60;
            const formattedTime =
              mins > 0
                ? `${mins}m ${secs > 0 ? `${secs}s` : ""}`
                : `${secs}s`;

            return (
              <div
                key={rnd.id}
                className={`p-6 rounded-2xl border transition-all ${
                  rnd.enabled
                    ? "bg-[#0c0e15] border-[#c5a059]/40 shadow-xl"
                    : "bg-[#08090e] border-slate-800 opacity-60"
                }`}
              >
                {/* Round Header */}
                <div className="flex items-center justify-between pb-3 border-b border-[#c5a059]/20">
                  <div className="flex items-center gap-2.5">
                    <span className="w-8 h-8 rounded-xl bg-amber-500/10 border border-amber-500/30 text-[#ffd700] font-cinzel font-bold text-sm flex items-center justify-center">
                      #{rnd.roundNumber}
                    </span>
                    <div>
                      <h3 className="text-sm font-cinzel font-bold text-white">
                        {rnd.title}
                      </h3>
                      <div className="text-[10px] font-mono text-[#ffd700] uppercase">
                        Type: {rnd.type}
                      </div>
                    </div>
                  </div>

                  <span
                    className={`text-[10px] font-cinzel font-bold px-2 py-0.5 rounded-full uppercase border ${
                      rnd.enabled
                        ? "bg-emerald-500/10 border-emerald-500/40 text-emerald-300"
                        : "bg-slate-800 border-slate-700 text-slate-400"
                    }`}
                  >
                    {rnd.enabled ? "Active Round" : "Disabled"}
                  </span>
                </div>

                {/* Timer Input and Presets */}
                <div className="pt-4 space-y-4">
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="text-[11px] font-cinzel text-amber-300 uppercase tracking-wider font-semibold">
                        Countdown Per Question
                      </label>
                      <span className="text-xs font-mono font-bold text-[#ffd700]">
                        {formattedTime} per question
                      </span>
                    </div>

                    <div className="relative">
                      <input
                        type="number"
                        min={10}
                        max={600}
                        step={5}
                        value={rnd.secondsPerQuestion || 60}
                        onChange={(e) =>
                          handleUpdateRoundSeconds(
                            rnd.id,
                            parseInt(e.target.value) || 60
                          )
                        }
                        className="w-full text-base font-mono font-bold py-2.5 px-3.5 pr-24 rounded-xl bg-[#06070a] border border-[#c5a059]/40 text-[#ffd700] focus:border-[#ffd700] focus:outline-none"
                      />
                      <span className="absolute right-3.5 top-3 text-xs font-cinzel text-slate-400 pointer-events-none">
                        SECONDS
                      </span>
                    </div>
                  </div>

                  {/* Quick Preset Buttons */}
                  <div>
                    <label className="block text-[10px] font-cinzel text-slate-400 uppercase tracking-wider mb-1.5">
                      Quick Presets
                    </label>
                    <div className="flex flex-wrap gap-1.5">
                      {secondPresets.map((sec) => (
                        <button
                          key={sec}
                          type="button"
                          onClick={() => handleUpdateRoundSeconds(rnd.id, sec)}
                          className={`px-2.5 py-1 rounded-lg text-xs font-mono font-semibold transition-all cursor-pointer ${
                            rnd.secondsPerQuestion === sec
                              ? "bg-gradient-to-r from-[#9e7832] via-[#c5a059] to-[#ffd700] text-black font-bold shadow-md shadow-[#ffd700]/20"
                              : "bg-[#131722] text-slate-300 border border-[#c5a059]/30 hover:border-[#ffd700] hover:text-[#ffd700]"
                          }`}
                        >
                          {sec}s
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* SECTION 2: TOTAL COMPETITION / EVENT DURATION */}
      <div className="p-6 sm:p-7 rounded-2xl bg-[#0c0e15] border border-[#c5a059]/40 shadow-xl space-y-5">
        <div className="flex items-center gap-2.5 text-[#ffd700] font-cinzel font-bold text-sm tracking-wider uppercase border-b border-[#c5a059]/30 pb-3">
          <Zap className="w-5 h-5 text-[#ffd700]" />
          <span>2. Total Event Competition Duration</span>
        </div>
        <p className="text-xs text-slate-300 leading-relaxed font-sans">
          The global tournament cap. When this overarching time limit is reached, all participant sessions are finalized automatically.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-1">
          <div>
            <label className="block text-xs font-bold text-[#e7ca7a] font-cinzel mb-2 uppercase tracking-wider">
              Total Event Time (Minutes)
            </label>
            <div className="flex items-center gap-3">
              <input
                type="number"
                min={10}
                max={480}
                value={totalEventMinutes}
                onChange={(e) =>
                  setTotalEventMinutes(Math.max(5, parseInt(e.target.value) || 60))
                }
                className="w-36 px-3.5 py-2.5 rounded-xl bg-[#06070a] border border-[#c5a059]/40 text-[#ffd700] font-mono font-bold text-base focus:border-[#ffd700] focus:ring-1 focus:ring-[#ffd700]/30 focus:outline-none transition-all shadow-inner"
              />
              <span className="text-xs text-slate-400 font-cinzel font-bold">
                Minutes
              </span>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#e7ca7a] font-cinzel mb-2 uppercase tracking-wider">
              Quick Presets
            </label>
            <div className="flex flex-wrap gap-2">
              {totalPresets.map((mins) => (
                <button
                  key={mins}
                  type="button"
                  onClick={() => setTotalEventMinutes(mins)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-mono font-bold transition-all cursor-pointer ${
                    totalEventMinutes === mins
                      ? "bg-gradient-to-r from-[#9e7832] via-[#c5a059] to-[#ffd700] text-[#06070a] shadow-md shadow-[#ffd700]/25 border border-[#ffe89e]"
                      : "bg-[#06070a] text-slate-300 border border-[#c5a059]/40 hover:border-[#ffd700] hover:text-[#ffd700]"
                  }`}
                >
                  {mins}m
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* SECTION 3: AUTOMATION & INTEGRITY POLICIES */}
      <div className="p-6 sm:p-7 rounded-2xl bg-[#0c0e15] border border-[#c5a059]/40 shadow-xl space-y-5">
        <div className="flex items-center gap-2.5 text-[#ffd700] font-cinzel font-bold text-sm tracking-wider uppercase border-b border-[#c5a059]/30 pb-3">
          <ShieldCheck className="w-5 h-5 text-[#ffd700]" />
          <span>3. Timer Execution &amp; Integrity Policies</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-4 rounded-xl bg-[#06070a] border border-[#c5a059]/30 space-y-2">
            <div className="flex items-center gap-2 text-xs font-bold font-cinzel text-[#ffd700]">
              <Sparkles className="w-4 h-4 text-amber-400" />
              <span>Auto-Save on Timer Expiry</span>
            </div>
            <p className="text-[11px] text-slate-400 font-sans leading-relaxed">
              When a question countdown runs to 0:00, whatever choice or text has been made is automatically committed and the exam immediately advances to the next question.
            </p>
          </div>

          <div className="p-4 rounded-xl bg-[#06070a] border border-[#c5a059]/30 space-y-2">
            <div className="flex items-center gap-2 text-xs font-bold font-cinzel text-[#ffd700]">
              <ShieldCheck className="w-4 h-4 text-amber-400" />
              <span>Fullscreen Integrity Lock</span>
            </div>
            <p className="text-[11px] text-slate-400 font-sans leading-relaxed">
              Candidates are required to remain in fullscreen mode throughout the examination. Exiting triggers an immediate proctor shield overlay until resumed.
            </p>
          </div>
        </div>
      </div>

      {/* Save Button */}
      <div className="flex justify-end pt-2">
        <Button
          type="button"
          variant="cyan"
          size="lg"
          loading={isSaving}
          onClick={() => handleSaveAll()}
          className="px-8 shadow-xl shadow-[#ffd700]/30 font-cinzel font-bold uppercase tracking-wider text-sm cursor-pointer"
        >
          <Save className="w-4 h-4 mr-2" /> Save Timer &amp; Duration Settings
        </Button>
      </div>
    </div>
  );
}
