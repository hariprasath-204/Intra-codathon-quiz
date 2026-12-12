"use client";

import React, { useEffect, useState, useMemo } from "react";
import Image from "next/image";
import {
  FileCheck2,
  CheckCircle2,
  XCircle,
  Clock,
  Layers,
  Search,
  RefreshCw,
  Trophy,
  AlertTriangle,
  Users,
  EyeOff,
  Sparkles,
  Download,
  Award,
  ChevronRight,
  ExternalLink,
  HelpCircle,
  FileSpreadsheet,
} from "lucide-react";
import { quizConfig } from "@/config/quiz-config";
import {
  fetchResultsFromDB,
  subscribeRealtimeResults,
  loadQuizData,
  fetchQuizDataFromDB,
} from "@/lib/quiz-store";
import {
  QuizResult,
  QuizQuestion,
  QuizRound,
  CandidateAnswerItem,
} from "@/lib/quiz-types";

interface RegisteredTeamSummary {
  id: string;
  teamName: string;
  collegeName?: string;
  department?: string;
}

export default function AdminAnswerSubmissionsPage() {
  const [results, setResults] = useState<QuizResult[]>([]);
  const [registeredTeams, setRegisteredTeams] = useState<RegisteredTeamSummary[]>([]);
  const [allQuestions, setAllQuestions] = useState<QuizQuestion[]>([]);
  const [allRounds, setAllRounds] = useState<QuizRound[]>([]);
  const [selectedTeamKey, setSelectedTeamKey] = useState<string>("");
  const [selectedRoundFilter, setSelectedRoundFilter] = useState<string>("all");
  const [teamSearchQuery, setTeamSearchQuery] = useState<string>("");
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<{
    type: "success" | "error" | "warning";
    text: string;
  } | null>(null);

  const showToast = (type: "success" | "error" | "warning", text: string) => {
    setToastMessage({ type, text });
    setTimeout(() => setToastMessage(null), 3500);
  };

  // 1. Initial Load of Questions, Rounds, Registered Teams, and Submissions
  const loadData = async (isManual = false) => {
    if (isManual) setIsRefreshing(true);
    try {
      // Load store bank
      const store = loadQuizData();
      setAllRounds(store.rounds);
      setAllQuestions(store.questions);

      // Async fetch fresh questions from DB
      fetchQuizDataFromDB()
        .then((dbStore) => {
          if (dbStore.rounds.length > 0) setAllRounds(dbStore.rounds);
          if (dbStore.questions.length > 0) setAllQuestions(dbStore.questions);
        })
        .catch(() => {});

      // Fetch registered teams from registry
      fetch("/api/admin/registrations?summary=true")
        .then((res) => res.json())
        .then((json) => {
          if (json.success && Array.isArray(json.teams)) {
            setRegisteredTeams(json.teams);
          }
        })
        .catch(() => {});

      // Fetch live candidate results from Firestore
      const liveResults = await fetchResultsFromDB();
      setResults(liveResults);

      if (isManual) {
        showToast("success", `Updated submissions: ${liveResults.length} candidates loaded.`);
      }
    } catch (err: any) {
      if (isManual) showToast("error", "Failed to refresh submissions.");
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    loadData();

    // Subscribe to realtime result changes from Firestore
    const unsubscribe = subscribeRealtimeResults((realtimeList) => {
      setResults(realtimeList);
      setIsLoading(false);
    });

    return () => {
      unsubscribe();
    };
  }, []);

  // Merge registered teams and actual submitters into a unified list
  const unifiedTeamOptions = useMemo(() => {
    const map = new Map<string, {
      key: string;
      userId: string;
      teamName: string;
      college: string;
      hasSubmitted: boolean;
      result?: QuizResult;
    }>();

    // First add all teams from results
    results.forEach((r) => {
      const key = (r.userId || r.team).toLowerCase().trim();
      map.set(key, {
        key,
        userId: r.userId,
        teamName: r.team,
        college: r.college || "",
        hasSubmitted: true,
        result: r,
      });
    });

    // Then add registered teams that haven't submitted yet
    registeredTeams.forEach((t) => {
      const key = (t.id || t.teamName).toLowerCase().trim();
      if (!map.has(key)) {
        // Also check if any result matches by teamName
        const matchingResult = results.find(
          (r) =>
            r.userId?.toLowerCase() === t.id.toLowerCase() ||
            r.team?.toLowerCase() === t.teamName.toLowerCase()
        );
        map.set(key, {
          key,
          userId: t.id,
          teamName: t.teamName,
          college: t.collegeName || "",
          hasSubmitted: !!matchingResult,
          result: matchingResult,
        });
      }
    });

    const list = Array.from(map.values());
    // Sort: Submitted first, then alphabetical by team name
    return list.sort((a, b) => {
      if (a.hasSubmitted !== b.hasSubmitted) {
        return a.hasSubmitted ? -1 : 1;
      }
      return a.teamName.localeCompare(b.teamName);
    });
  }, [results, registeredTeams]);

  // Set default selected team if none is selected
  useEffect(() => {
    if (!selectedTeamKey && unifiedTeamOptions.length > 0) {
      // Pick first submitted team, or first team
      const firstSubmitted = unifiedTeamOptions.find((t) => t.hasSubmitted);
      if (firstSubmitted) {
        setSelectedTeamKey(firstSubmitted.key);
      } else {
        setSelectedTeamKey(unifiedTeamOptions[0].key);
      }
    }
  }, [unifiedTeamOptions, selectedTeamKey]);

  // The currently selected team object and their exam result
  const selectedTeamItem = useMemo(() => {
    if (!selectedTeamKey) return null;
    return (
      unifiedTeamOptions.find((t) => t.key === selectedTeamKey) ||
      unifiedTeamOptions.find(
        (t) =>
          t.userId.toLowerCase() === selectedTeamKey.toLowerCase() ||
          t.teamName.toLowerCase() === selectedTeamKey.toLowerCase()
      ) ||
      null
    );
  }, [selectedTeamKey, unifiedTeamOptions]);

  const selectedResult = selectedTeamItem?.result;

  const activeRounds = useMemo(
    () => allRounds.filter((r) => r.enabled),
    [allRounds]
  );

  // Question answers for the selected team (filtered to active rounds only)
  const submittedAnswers: CandidateAnswerItem[] = useMemo(() => {
    if (!selectedResult || !Array.isArray(selectedResult.submittedAnswers)) {
      return [];
    }
    if (activeRounds.length === 0) return selectedResult.submittedAnswers;
    const activeIds = new Set(activeRounds.map((r) => r.id));
    return selectedResult.submittedAnswers.filter(
      (a) => !a.roundId || activeIds.has(a.roundId)
    );
  }, [selectedResult, activeRounds]);

  // Filtered answers based on round selector
  const filteredAnswers = useMemo(() => {
    if (selectedRoundFilter === "all") return submittedAnswers;
    return submittedAnswers.filter((a) => a.roundId === selectedRoundFilter);
  }, [submittedAnswers, selectedRoundFilter]);

  // Calculate statistics for the selected team
  const teamStats = useMemo(() => {
    if (!selectedResult) return null;
    const totalAns = submittedAnswers.length;
    const correctCount = submittedAnswers.filter((a) => a.isCorrect).some(
      (a) => a.isCorrect
    )
      ? submittedAnswers.filter((a) => a.isCorrect).length
      : 0;
    const incorrectCount = totalAns - correctCount;
    const accuracy = totalAns > 0 ? Math.round((correctCount / totalAns) * 100) : 0;

    return {
      totalAns,
      correctCount,
      incorrectCount,
      accuracy,
    };
  }, [selectedResult, submittedAnswers]);

  // Export selected team submission to CSV
  const handleExportTeamCSV = () => {
    if (!selectedTeamItem || !selectedResult) {
      showToast("warning", "No submission data to export for this team.");
      return;
    }

    const headers = [
      "Question #",
      "Round ID",
      "Round Title",
      "Question Text",
      "Candidate Answer",
      "Correct Answer",
      "Is Correct",
      "Marks Earned",
      "Marks Possible",
      "Answered At",
    ];

    const rows = (submittedAnswers || []).map((ans, idx) => [
      idx + 1,
      `"${ans.roundId || ""}"`,
      `"${ans.roundTitle || ""}"`,
      `"${(ans.questionText || "").replace(/"/g, '""')}"`,
      `"${(ans.candidateAnswer || "").replace(/"/g, '""')}"`,
      `"${(ans.correctAnswer || "").replace(/"/g, '""')}"`,
      ans.isCorrect ? "YES" : "NO",
      ans.marksEarned,
      ans.marksPossible,
      `"${ans.answeredAt || ""}"`,
    ]);

    const csvContent = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `Submission_${selectedTeamItem.teamName.replace(/\s+/g, "_")}_${Date.now()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast("success", "Candidate answer audit CSV downloaded.");
  };

  // Filtered dropdown teams by search query
  const filteredDropdownTeams = useMemo(() => {
    if (!teamSearchQuery.trim()) return unifiedTeamOptions;
    const q = teamSearchQuery.toLowerCase();
    return unifiedTeamOptions.filter(
      (t) =>
        t.teamName.toLowerCase().includes(q) ||
        (t.college && t.college.toLowerCase().includes(q)) ||
        t.userId.toLowerCase().includes(q)
    );
  }, [unifiedTeamOptions, teamSearchQuery]);

  return (
    <div className="space-y-6 pb-20">
      {/* Toast Notification */}
      {toastMessage && (
        <div
          className={`fixed bottom-6 right-6 z-50 p-4 rounded-xl border flex items-center gap-3 text-xs sm:text-sm font-sans shadow-2xl animate-slideUp ${
            toastMessage.type === "success"
              ? "bg-emerald-950/90 border-emerald-500 text-emerald-200"
              : toastMessage.type === "warning"
              ? "bg-amber-950/90 border-amber-500 text-amber-200"
              : "bg-rose-950/90 border-rose-500 text-rose-200"
          }`}
        >
          {toastMessage.type === "success" ? (
            <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
          ) : toastMessage.type === "warning" ? (
            <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0" />
          ) : (
            <XCircle className="w-5 h-5 text-rose-400 shrink-0" />
          )}
          <span>{toastMessage.text}</span>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-[#c5a059]/30">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-cinzel text-amber-300 uppercase tracking-widest px-2 py-0.5 rounded bg-amber-500/10 border border-amber-500/30">
              Examination & Evaluation
            </span>
            <div className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/40 text-emerald-400 text-[10px] font-mono font-bold tracking-wider uppercase">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping inline-block" />
              <span>Real-Time Audit Live</span>
            </div>
            <span className="text-xs text-slate-400 font-cinzel">
              {quizConfig.eventName}
            </span>
          </div>
          <h1 className="text-2xl font-cinzel font-black text-[#ffd700] tracking-wide mt-1 flex items-center gap-2.5">
            <FileCheck2 className="w-6 h-6 text-[#ffd700]" />
            <span>Answer Submissions Audit</span>
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Inspect question-by-question candidate submitted answers, correct solution comparison, and score awards.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => loadData(true)}
            className="p-2.5 rounded-xl border border-[#c5a059]/30 bg-[#131722] text-[#ffd700] hover:border-[#ffd700] transition-all cursor-pointer"
            title="Refresh Submissions"
          >
            <RefreshCw className={`w-4 h-4 ${isRefreshing ? "animate-spin" : ""}`} />
          </button>

          <button
            type="button"
            onClick={handleExportTeamCSV}
            disabled={!selectedResult || submittedAnswers.length === 0}
            className="py-2.5 px-4 rounded-xl font-cinzel font-bold text-xs uppercase tracking-wider bg-emerald-950/80 border border-emerald-600 text-emerald-200 hover:bg-emerald-900 transition-all flex items-center gap-2 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-400" />
            <span>Export Team Answers</span>
          </button>
        </div>
      </div>

      {/* Team Selection Section */}
      <div className="p-5 rounded-2xl border border-[#c5a059]/30 bg-[#0c0e15]/90 backdrop-blur-md shadow-xl space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-[#ffd700]" />
            <label
              htmlFor="team-selector"
              className="text-xs font-cinzel font-bold text-[#ffd700] uppercase tracking-wider"
            >
              Select Team to Inspect Submissions:
            </label>
            <span className="text-[11px] text-slate-400 font-mono">
              ({results.length} / {unifiedTeamOptions.length} Teams Submitted)
            </span>
          </div>

          {/* Quick Team Search Filter */}
          <div className="relative max-w-xs w-full">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search team or college..."
              value={teamSearchQuery}
              onChange={(e) => setTeamSearchQuery(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 rounded-lg text-xs bg-[#131722] border border-[#c5a059]/30 text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-[#ffd700]"
            />
          </div>
        </div>

        {/* The Main Dropdown */}
        <div className="relative">
          <select
            id="team-selector"
            value={selectedTeamKey}
            onChange={(e) => setSelectedTeamKey(e.target.value)}
            className="w-full py-3 px-4 rounded-xl bg-[#131722] border-2 border-[#c5a059]/40 text-[#ffd700] text-sm font-semibold tracking-wide focus:outline-none focus:border-[#ffd700] transition-all cursor-pointer shadow-inner"
          >
            <option value="" disabled>
              -- Choose a Team from the list --
            </option>
            {filteredDropdownTeams.map((t) => (
              <option key={t.key} value={t.key} className="bg-[#0c0e15] text-slate-200 py-1">
                {t.hasSubmitted
                  ? t.result?.isFinalSubmitted === false
                    ? `⚡ [R${t.result?.completedRoundsCount || 1} SAVED - ${t.result?.totalScore ?? 0} pts] ${t.teamName} ${
                        t.college ? `(${t.college})` : ""
                      }`
                    : `✓ [SUBMITTED - Score: ${t.result?.totalScore ?? 0} pts] ${t.teamName} ${
                        t.college ? `(${t.college})` : ""
                      }`
                  : `⏳ [NOT SUBMITTED] ${t.teamName} ${t.college ? `(${t.college})` : ""}`}
              </option>
            ))}
          </select>
        </div>

        {/* Quick Quick-Select Badges */}
        <div className="flex flex-wrap items-center gap-1.5 pt-1">
          <span className="text-[10px] font-mono text-slate-400 uppercase tracking-wider mr-1">
            Quick Select:
          </span>
          {unifiedTeamOptions.slice(0, 10).map((t) => {
            const isSelected = selectedTeamKey === t.key;
            return (
              <button
                key={t.key}
                type="button"
                onClick={() => setSelectedTeamKey(t.key)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition-all flex items-center gap-1.5 cursor-pointer ${
                  isSelected
                    ? "bg-[#ffd700] text-black font-bold shadow-md shadow-[#ffd700]/20"
                    : t.hasSubmitted
                    ? "bg-[#131722] border border-emerald-500/40 text-emerald-300 hover:border-emerald-400"
                    : "bg-[#131722] border border-slate-700 text-slate-400 hover:border-slate-500"
                }`}
              >
                <span>{t.teamName}</span>
                {t.hasSubmitted && (
                  <span
                    className={`text-[9px] px-1 py-0.2 rounded ${
                      isSelected
                        ? "bg-black/20 text-black font-bold"
                        : "bg-emerald-500/20 text-emerald-400 font-mono"
                    }`}
                  >
                    {t.result?.totalScore ?? 0}pts
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Selected Team Overview Card */}
      {selectedTeamItem && (
        <div className="p-6 rounded-2xl border border-[#c5a059]/40 bg-gradient-to-br from-[#121624] via-[#0c0e15] to-[#121624] shadow-2xl space-y-5">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-[#c5a059]/20">
            <div>
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-cinzel font-bold uppercase tracking-wider bg-amber-500/15 border border-amber-500/40 text-amber-300">
                  Team Candidate
                </span>
                {selectedTeamItem.hasSubmitted ? (
                  selectedResult?.isFinalSubmitted === false ? (
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase tracking-wider bg-blue-500/15 border border-blue-500/40 text-blue-300 flex items-center gap-1">
                      <Clock className="w-3 h-3 text-blue-400" />
                      <span>Round {selectedResult?.completedRoundsCount || 1} Saved (In-Progress)</span>
                    </span>
                  ) : (
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase tracking-wider bg-emerald-500/15 border border-emerald-500/40 text-emerald-400 flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3" />
                      <span>Completed &amp; Submitted</span>
                    </span>
                  )
                ) : (
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase tracking-wider bg-amber-500/15 border border-amber-500/40 text-amber-400 flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    <span>Pending Submission</span>
                  </span>
                )}
              </div>

              <h2 className="text-2xl font-cinzel font-black text-white mt-1">
                {selectedTeamItem.teamName}
              </h2>
              {selectedTeamItem.college && (
                <p className="text-xs text-slate-300 mt-0.5 font-sans">
                  {selectedTeamItem.college}
                </p>
              )}
            </div>

            {/* Quick Metrics Bar */}
            {selectedResult && (
              <div className="flex flex-wrap items-center gap-3">
                {/* Total Score */}
                <div className="px-4 py-2.5 rounded-xl border border-[#ffd700]/40 bg-[#131722] text-center min-w-[100px]">
                  <div className="text-[10px] font-cinzel text-slate-400 uppercase tracking-widest">
                    Total Score
                  </div>
                  <div className="text-xl font-cinzel font-black text-[#ffd700]">
                    {selectedResult.totalScore}
                    <span className="text-xs text-amber-400 font-normal ml-0.5">pts</span>
                  </div>
                </div>

                {/* Duration / Time Taken */}
                <div className="px-4 py-2.5 rounded-xl border border-blue-500/40 bg-[#131722] text-center min-w-[100px]">
                  <div className="text-[10px] font-cinzel text-slate-400 uppercase tracking-widest">
                    Time Taken
                  </div>
                  <div className="text-sm font-mono font-bold text-blue-300">
                    {selectedResult.timeTakenFormatted ||
                      (selectedResult.durationSeconds !== undefined
                        ? `${Math.floor(selectedResult.durationSeconds / 60)}m ${(
                            selectedResult.durationSeconds % 60
                          )
                            .toString()
                            .padStart(2, "0")}s`
                        : "-")}
                  </div>
                </div>

                {/* Tab Switches */}
                <div className="px-4 py-2.5 rounded-xl border border-amber-500/40 bg-[#131722] text-center min-w-[100px]">
                  <div className="text-[10px] font-cinzel text-slate-400 uppercase tracking-widest flex items-center justify-center gap-1">
                    <EyeOff className="w-3 h-3 text-amber-400" />
                    <span>Tab Switches</span>
                  </div>
                  <div
                    className={`text-sm font-mono font-bold ${
                      (selectedResult.tabSwitchCount || 0) > 0
                        ? "text-rose-400"
                        : "text-emerald-400"
                    }`}
                  >
                    {selectedResult.tabSwitchCount ?? 0}
                  </div>
                </div>

                {/* Accuracy */}
                {teamStats && teamStats.totalAns > 0 && (
                  <div className="px-4 py-2.5 rounded-xl border border-purple-500/40 bg-[#131722] text-center min-w-[100px]">
                    <div className="text-[10px] font-cinzel text-slate-400 uppercase tracking-widest">
                      Accuracy
                    </div>
                    <div className="text-sm font-mono font-bold text-purple-300">
                      {teamStats.accuracy}%
                      <span className="text-[10px] text-slate-400 block font-normal">
                        ({teamStats.correctCount}/{teamStats.totalAns} correct)
                      </span>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Per-Round Score Summary Badges (Active Rounds Only) */}
          {selectedResult && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {activeRounds.map((rd) => {
                const colorMap: Record<string, string> = {
                  mcq: "border-blue-500/40 bg-blue-950/20 text-blue-300",
                  "letter-hunt": "border-purple-500/40 bg-purple-950/20 text-purple-300",
                  "picture-link": "border-cyan-500/40 bg-cyan-950/20 text-cyan-300",
                  "match-order": "border-amber-500/40 bg-amber-950/20 text-amber-300",
                };
                const color = colorMap[rd.type] || "border-amber-500/40 bg-amber-950/20 text-amber-300";
                const score = selectedResult.perRoundScores?.[rd.id] ?? 0;
                return (
                  <div
                    key={rd.id}
                    className={`p-3 rounded-xl border ${color} flex items-center justify-between`}
                  >
                    <div>
                      <div className="text-[10px] font-cinzel uppercase tracking-wider text-slate-400">
                        {rd.title}
                      </div>
                      <div className="text-base font-cinzel font-bold text-white mt-0.5">
                        {score} <span className="text-xs text-slate-400">marks</span>
                      </div>
                    </div>
                    <Layers className="w-4 h-4 opacity-40 shrink-0" />
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Round Filter Tabs */}
      {selectedResult && submittedAnswers.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 border-b border-[#c5a059]/20 pb-3">
          <button
            type="button"
            onClick={() => setSelectedRoundFilter("all")}
            className={`px-4 py-2 rounded-xl text-xs font-cinzel font-bold uppercase tracking-wider transition-all cursor-pointer ${
              selectedRoundFilter === "all"
                ? "bg-[#ffd700] text-black shadow-lg shadow-[#ffd700]/20"
                : "bg-[#131722] border border-[#c5a059]/30 text-slate-300 hover:border-[#ffd700]"
            }`}
          >
            All Rounds ({submittedAnswers.length})
          </button>

          {activeRounds.map((rd) => {
            const count = submittedAnswers.filter((a) => a.roundId === rd.id).length;
            const isTabActive = selectedRoundFilter === rd.id;
            return (
              <button
                key={rd.id}
                type="button"
                onClick={() => setSelectedRoundFilter(rd.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-cinzel font-bold uppercase tracking-wider transition-all cursor-pointer ${
                  isTabActive
                    ? "bg-[#ffd700] text-black shadow-lg shadow-[#ffd700]/20"
                    : "bg-[#131722] border border-[#c5a059]/30 text-slate-300 hover:border-[#ffd700]"
                }`}
              >
                {rd.title} ({count})
              </button>
            );
          })}
        </div>
      )}

      {/* Question By Question Breakdown */}
      {selectedTeamItem && !selectedTeamItem.hasSubmitted && (
        <div className="p-12 text-center rounded-2xl border border-dashed border-[#c5a059]/40 bg-[#0c0e15]/60 space-y-3">
          <Clock className="w-12 h-12 text-amber-400/60 mx-auto" />
          <h3 className="text-lg font-cinzel font-bold text-amber-300">
            Submission Pending
          </h3>
          <p className="text-xs text-slate-400 max-w-md mx-auto">
            Team <span className="text-white font-semibold">{selectedTeamItem.teamName}</span> has not submitted their exam yet. Once the team completes their test, their answers will appear here automatically.
          </p>
        </div>
      )}

      {selectedTeamItem && selectedTeamItem.hasSubmitted && submittedAnswers.length === 0 && (
        <div className="p-10 text-center rounded-2xl border border-[#c5a059]/40 bg-[#0c0e15]/80 space-y-3">
          <Layers className="w-10 h-10 text-[#ffd700]/60 mx-auto" />
          <h3 className="text-base font-cinzel font-bold text-[#ffd700]">
            Aggregate Result Recorded
          </h3>
          <p className="text-xs text-slate-400 max-w-lg mx-auto">
            This team completed their exam with a score of{" "}
            <span className="text-[#ffd700] font-bold">{selectedResult?.totalScore} pts</span>.
            Per-question individual string logs were added in this update and will be visible for all active and upcoming submissions.
          </p>
        </div>
      )}

      {selectedTeamItem && selectedTeamItem.hasSubmitted && filteredAnswers.length > 0 && (
        <div className="space-y-4">
          <div className="flex items-center justify-between text-xs text-slate-400 px-1 font-cinzel">
            <span>
              Showing {filteredAnswers.length} of {submittedAnswers.length} answered questions
            </span>
            <span className="text-[#ffd700]">
              Candidate vs Key Comparison
            </span>
          </div>

          {filteredAnswers.map((item, idx) => {
            const isCorrect = item.isCorrect;
            const roundBadgeColor =
              item.roundType === "mcq"
                ? "bg-blue-500/15 border-blue-500/40 text-blue-300"
                : item.roundType === "letter-hunt"
                ? "bg-purple-500/15 border-purple-500/40 text-purple-300"
                : item.roundType === "picture-link"
                ? "bg-cyan-500/15 border-cyan-500/40 text-cyan-300"
                : "bg-amber-500/15 border-amber-500/40 text-amber-300";

            return (
              <div
                key={`${item.questionId}-${idx}`}
                className={`p-5 rounded-2xl border bg-[#0e111a]/95 transition-all shadow-lg ${
                  isCorrect
                    ? "border-emerald-500/35 hover:border-emerald-400/60"
                    : "border-rose-500/35 hover:border-rose-400/60"
                }`}
              >
                {/* Question Card Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-800">
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded-lg text-xs font-cinzel font-bold bg-[#171b26] border border-[#c5a059]/30 text-[#ffd700]">
                      Q{idx + 1}
                    </span>
                    <span
                      className={`px-2.5 py-0.5 rounded-lg text-[11px] font-cinzel font-bold uppercase tracking-wider border ${roundBadgeColor}`}
                    >
                      {item.roundTitle || item.roundType}
                    </span>
                    {item.answeredAt && (
                      <span className="text-[10px] text-slate-500 font-mono">
                        {new Date(item.answeredAt).toLocaleTimeString()}
                      </span>
                    )}
                  </div>

                  {/* Marks & Status Badge */}
                  <div className="flex items-center gap-2">
                    {isCorrect ? (
                      <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 text-xs font-mono font-bold">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                        <span>CORRECT</span>
                        <span className="text-[10px] bg-emerald-400/20 px-1.5 py-0.5 rounded ml-1">
                          +{item.marksEarned} pts
                        </span>
                      </div>
                    ) : (
                      <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-500/15 border border-rose-500/40 text-rose-300 text-xs font-mono font-bold">
                        <XCircle className="w-3.5 h-3.5 text-rose-400" />
                        <span>INCORRECT</span>
                        <span className="text-[10px] bg-rose-400/20 px-1.5 py-0.5 rounded ml-1">
                          0 / {item.marksPossible} pts
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Question Prompt */}
                <div className="py-3">
                  <div className="text-sm font-sans font-medium text-slate-200 leading-relaxed">
                    {item.questionText}
                  </div>
                </div>

                {/* Answers Comparison Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
                  {/* Candidate Submitted Answer */}
                  <div
                    className={`p-3.5 rounded-xl border ${
                      isCorrect
                        ? "bg-emerald-950/25 border-emerald-500/40"
                        : "bg-rose-950/25 border-rose-500/40"
                    }`}
                  >
                    <div className="flex items-center justify-between text-[11px] font-cinzel font-bold tracking-wider uppercase mb-1.5">
                      <span className={isCorrect ? "text-emerald-400" : "text-rose-400"}>
                        Candidate Submitted Answer:
                      </span>
                      {isCorrect ? (
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                      ) : (
                        <XCircle className="w-3.5 h-3.5 text-rose-400" />
                      )}
                    </div>
                    <div
                      className={`text-sm font-mono font-semibold break-words ${
                        isCorrect ? "text-emerald-200" : "text-rose-200"
                      }`}
                    >
                      {item.candidateAnswer || "(No Answer Selected)"}
                    </div>
                  </div>

                  {/* Official Key / Expected Answer */}
                  <div className="p-3.5 rounded-xl border bg-amber-950/20 border-amber-500/35">
                    <div className="flex items-center justify-between text-[11px] font-cinzel font-bold tracking-wider uppercase text-amber-300 mb-1.5">
                      <span className="flex items-center gap-1">
                        <Sparkles className="w-3 h-3 text-[#ffd700]" />
                        <span>Official Expected Solution:</span>
                      </span>
                      <Award className="w-3.5 h-3.5 text-amber-400" />
                    </div>
                    <div className="text-sm font-mono font-semibold text-amber-100 break-words">
                      {item.correctAnswer || "(None specified)"}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
