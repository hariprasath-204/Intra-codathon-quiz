"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { siteConfig, quizConfig } from "@/config/site";
import { QUIZ_RULE_SECTIONS } from "@/config/quiz-rules";
import {
  Users,
  Layers,
  Trophy,
  Code2,
  Terminal,
  FileCheck2,
  ShieldAlert,
  ArrowRight,
  CheckSquare,
  Square,
  Sparkles,
  Maximize2,
  Clock,
  HelpCircle,
  Loader2,
} from "lucide-react";

interface RuleSection {
  id: number;
  title: string;
  icon?: React.ComponentType<{ className?: string }>;
  points: string[];
}

const RULE_ICONS: Record<number, React.ComponentType<{ className?: string }>> = {
  1: Layers,
  2: Clock,
  3: HelpCircle,
  4: Maximize2,
  5: ShieldAlert,
  6: FileCheck2,
  7: Sparkles,
  8: Trophy,
  9: Terminal,
  10: Users,
};

export default function InstructionsPage() {
  const router = useRouter();
  const [acknowledged, setAcknowledged] = useState(false);
  const [durationMinutes, setDurationMinutes] = useState<number>(0);
  const [isNavigating, setIsNavigating] = useState(false);
  const [isExamGateOpen, setIsExamGateOpen] = useState(true);
  const [rulesBadge, setRulesBadge] = useState("✦ CODE OF CONDUCT & PROTOCOLS ✦");
  const [rulesTitle, setRulesTitle] = useState("Rules & Protocols");
  const [eventName, setEventName] = useState(quizConfig.eventName);
  const [ruleSections, setRuleSections] = useState<RuleSection[]>(QUIZ_RULE_SECTIONS);
  const [isLoadingRules, setIsLoadingRules] = useState<boolean>(false);

  useEffect(() => {
    const teamId = sessionStorage.getItem("quiz_team_id");
    const token = sessionStorage.getItem("quiz_session_token");

    if (!teamId || !token) {
      router.push("/login");
      return;
    }

    // 1. Fetch live exam status
    fetch("/api/exam/status")
      .then((r) => r.json())
      .then((data) => {
        if (data.success) {
          if (data.durationMinutes) {
            setDurationMinutes(data.durationMinutes);
          }
          if (data.isExamGateOpen === false) {
            setIsExamGateOpen(false);
          }
        }
      })
      .catch(() => { });

    // 2. Fetch decree configuration from Firebase Firestore
    fetch("/api/config")
      .then((r) => r.json())
      .then((data) => {
        if (data.success && data.config?.general) {
          const g = data.config.general;
          if (g.rulesBadge) {
            const cleanBadge = g.rulesBadge.replace(/examination decrees & protocols/gi, "CODE OF CONDUCT & PROTOCOLS");
            setRulesBadge(cleanBadge.startsWith("✦") ? cleanBadge : `✦ ${cleanBadge} ✦`);
          }
          if (g.rulesTitle) {
            const cleanTitle = g.rulesTitle
              .replace(/championship/gi, "")
              .replace(/competition/gi, "")
              .trim();
            setRulesTitle(cleanTitle || "Rules & Protocols");
          }
          if (g.eventName) {
            const normalizedName = String(g.eventName)
              .replace(/\bNL\s*-\s*/gi, "ONE DAY INTRACODATHON ")
              .replace(/\bNL\s+/gi, "ONE DAY INTRACODATHON ")
              .replace(/\bNATIONAL\s+LEVEL\s+(?:DEBUGGING|CODATHON|CODATHAN|QUIZ)\b/gi, "ONE DAY INTRACODATHON");
            setEventName(normalizedName);
          }
        }
      })
      .catch(() => { });

    // 3. Filter local QUIZ_RULE_SECTIONS by active rounds (instant render, no slow DB rule fetch)
    fetch("/api/quiz/questions")
      .then((r) => r.json())
      .then((quizData) => {
        const allRounds: Array<{ id: string; roundNumber: number; type: string; title: string; enabled: boolean }> =
          Array.isArray(quizData?.rounds) ? quizData.rounds : [];
        const disabledRounds = allRounds.filter((rd) => rd.enabled === false);
        const activeCount = allRounds.length > 0 ? allRounds.length - disabledRounds.length : 0;

        if (disabledRounds.length === 0) return;

        const mentionsDisabledRound = (text: string): boolean => {
          const lower = text.toLowerCase();
          return disabledRounds.some((rd) => {
            if (new RegExp(`\\bround\\s*${rd.roundNumber}\\b`, "i").test(text)) return true;
            if (rd.title && lower.includes(rd.title.toLowerCase())) return true;
            const shortTitle = rd.title?.split(":")[1]?.trim().toLowerCase();
            if (shortTitle && lower.includes(shortTitle)) return true;
            if (rd.type === "mcq" && /\bmcq\b/i.test(text)) return true;
            if (rd.type === "letter-hunt" && /letter[\s-]*hunt/i.test(text)) return true;
            if (rd.type === "picture-link" && /picture[\s-]*link/i.test(text)) return true;
            if (rd.type === "match-order" && /match[\s-]*(?:the[\s-]*)?order/i.test(text)) return true;
            return false;
          });
        };

        const filtered = QUIZ_RULE_SECTIONS
          .filter((r) => !mentionsDisabledRound(r.title))
          .map((r) => ({
            ...r,
            points: r.points
              .filter((p) => !mentionsDisabledRound(p))
              .map((p) =>
                p.replace(
                  new RegExp(`\\b${allRounds.length}\\s+rounds\\b`, "gi"),
                  `${activeCount} ${activeCount === 1 ? "round" : "rounds"}`
                )
              ),
          }))
          .filter((r) => r.points.length > 0);
        setRuleSections(filtered);
      })
      .catch(() => {});
  }, [router]);

  const handleProceed = async () => {
    setIsNavigating(true);

    try {
      const res = await fetch("/api/exam/status");
      const data = await res.json();
      if (data.success) {
        if (data.isExamGateOpen === false) {
          setIsExamGateOpen(false);
          setIsNavigating(false);
          return;
        }
        if (data.isEnded) {
          router.push("/exam/ended");
          return;
        }
        if (!data.isLive && !data.isPaused) {
          router.push("/exam/waiting");
          return;
        }
      }
    } catch (e) { }
    router.push("/exam");
  };

  return (
    <div className="py-10 px-4 sm:px-6 lg:px-8 max-w-6xl mx-auto w-full space-y-8 bg-transparent text-slate-200">
      {/* Header */}
      <div className="text-center space-y-3 pt-2">
        <div className="ww-category-badge">
          <span>{rulesBadge}</span>
        </div>
        <h1 className="text-3xl sm:text-5xl font-cinzel font-extrabold text-[#ffd700] tracking-wide drop-shadow-[0_2px_10px_rgba(0,0,0,0.8)]">
          {rulesTitle.replace(/competition/gi, "").replace(/championship/gi, "").trim() || "Rules & Protocols"}
        </h1>
      </div>

      {/* Contest Rules Sections (Split into Left and Right Side Design) */}
      {isLoadingRules ? (
        <div className="p-12 text-center space-y-3 bg-[#0c0e15]/80 border border-[#c5a059]/30 rounded-2xl">
          <Loader2 className="w-8 h-8 animate-spin text-[#ffd700] mx-auto" />
          <p className="font-cinzel text-sm text-amber-200">
            Retrieving Official Rules &amp; Protocols from Firebase...
          </p>
        </div>
      ) : ruleSections.length === 0 ? (
        <div className="p-8 text-center bg-[#0c0e15]/80 border border-[#c5a059]/30 rounded-2xl text-slate-400 text-sm font-sans">
          No active rules configured in Firebase. Please proceed according to event guidelines.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-stretch">
          {ruleSections.map((section) => {
            const Icon = section.icon || RULE_ICONS[section.id] || Sparkles;
            return (
              <div
                key={section.id}
                className="p-6 ww-card space-y-4 border border-[#c5a059]/30 hover:border-[#ffd700]/70 transition-all shadow-lg flex flex-col justify-start"
              >
                {/* Section Header */}
                <div className="flex items-center gap-3 pb-3 border-b border-[#c5a059]/25">
                  <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#c5a059]/30 to-[#ffd700]/10 border border-[#ffd700]/60 text-[#ffd700] flex items-center justify-center shrink-0 shadow-[0_0_15px_rgba(255,215,0,0.25)]">
                    <Icon className="w-4 h-4 text-[#ffd700]" />
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-cinzel font-bold text-[#ffd700] text-sm tracking-wider">
                      {section.id}.
                    </span>
                    <h3 className="font-cinzel text-base sm:text-lg font-bold text-white tracking-wide">
                      {section.title.replace(/competition/gi, "").replace(/championship/gi, "").trim()}
                    </h3>
                  </div>
                </div>

                {/* Points */}
                <ul className="space-y-2.5 pl-1 sm:pl-2">
                  {section.points.map((point, pIdx) => (
                    <li
                      key={pIdx}
                      className="flex items-start gap-3 text-xs sm:text-sm text-slate-200 leading-relaxed font-sans"
                    >
                      <span className="text-[#ffd700] mt-1 shrink-0 text-xs">✦</span>
                      <span className="flex-1 font-medium">{point}</span>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      )}

      {/* Acknowledgment Agreement */}
      <div className="ww-card p-6 sm:p-8 space-y-5">
        <label
          onClick={() => setAcknowledged(!acknowledged)}
          className="flex items-start gap-3 cursor-pointer select-none"
        >
          <div className="mt-0.5 text-[#ffd700]">
            {acknowledged ? (
              <CheckSquare className="w-5 h-5 fill-[#ffd700]/20 text-[#ffd700]" />
            ) : (
              <Square className="w-5 h-5 text-slate-500" />
            )}
          </div>
          <span className="text-xs sm:text-sm text-slate-200 leading-relaxed font-sans">
            Both team members agree to follow all rules of <strong className="text-[#ffd700]">{eventName || "ONE DAY INTRACODATHON 2k26"}</strong>.
          </span>
        </label>

        <div className="flex items-center justify-end pt-4 border-t border-[#c5a059]/20">
          <button
            type="button"
            disabled={!acknowledged || isNavigating || !isExamGateOpen}
            onClick={handleProceed}
            className={`btn-ww-primary w-full sm:w-auto !py-3.5 !px-8 rounded-lg !text-xs font-cinzel tracking-wider disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 ${!isExamGateOpen ? "!bg-rose-950/60 !border-rose-500/50 !text-rose-300" : ""
              }`}
          >
            <span>
              {!isExamGateOpen
                ? "EXAMINATION ARENA LOCKED"
                : isNavigating
                  ? "VERIFYING HALL STATE..."
                  : "ENTER EXAMINATION HALL"}
            </span>
            <ArrowRight className="w-4 h-4 ml-1" />
          </button>
        </div>
      </div>
    </div>
  );
}
