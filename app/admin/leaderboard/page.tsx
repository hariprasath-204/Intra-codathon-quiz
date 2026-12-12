"use client";

import React, { useEffect, useState } from "react";
import {
  Trophy,
  Download,
  Trash2,
  AlertTriangle,
  CheckCircle2,
  RefreshCw,
  Search,
  FileSpreadsheet,
  FileText,
  Award,
  Clock,
} from "lucide-react";
import { quizConfig } from "@/config/quiz-config";
import { buildLeaderboardPdfBlob } from "@/lib/leaderboard-pdf";
import {
  getResults,
  clearResults,
  fetchResultsFromDB,
  subscribeRealtimeResults,
  loadQuizData,
  fetchQuizDataFromDB,
} from "@/lib/quiz-store";
import { QuizResult, QuizRound, QuizQuestion } from "@/lib/quiz-types";

export default function AdminLeaderboardPage() {
  const [results, setResults] = useState<QuizResult[]>([]);
  const [activeRounds, setActiveRounds] = useState<QuizRound[]>(() =>
    loadQuizData().rounds.filter((r) => r.enabled)
  );
  const [questions, setQuestions] = useState<QuizQuestion[]>(() =>
    loadQuizData().questions
  );
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [confirmClearModal, setConfirmClearModal] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const showToast = (type: "success" | "error", text: string) => {
    setToastMessage({ type, text });
    setTimeout(() => setToastMessage(null), 4000);
  };

  const loadData = async (isManual = false) => {
    if (isManual) setIsRefreshing(true);
    try {
      // 1. Initial cached/local load
      const cached = getResults();
      if (cached.length > 0 && !isManual) {
        setResults(cached);
      }

      // 2. Live fetch rounds & results from Firebase Firestore
      const [live, dbQuiz] = await Promise.all([
        fetchResultsFromDB(),
        fetchQuizDataFromDB().catch(() => null),
      ]);
      if (dbQuiz?.rounds?.length) {
        setActiveRounds(dbQuiz.rounds.filter((r) => r.enabled));
      }
      if (dbQuiz?.questions?.length) {
        setQuestions(dbQuiz.questions);
      }
      setResults(live);
      if (isManual) {
        showToast("success", `Leaderboard updated: ${live.length} candidates loaded.`);
      }
    } catch (err: any) {
      if (isManual) showToast("error", "Failed to load live leaderboard results.");
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    loadData();

    // Attach true real-time Firestore listener (Instantly updates as candidates submit)
    const unsubscribe = subscribeRealtimeResults((realtimeList) => {
      setResults(realtimeList);
      setIsLoading(false);
    });

    return () => {
      unsubscribe();
    };
  }, []);

  const maxPossibleScore = activeRounds.reduce((sum, rd) => {
    const qCount = questions.filter((q) => q.roundId === rd.id).length;
    return sum + qCount * (rd.marksPerQuestion || 1);
  }, 0);

  const computeFinalPoint10 = (score: number): string => {
    if (maxPossibleScore <= 0) return "0.00";
    const scaled = Math.min(10, (score / maxPossibleScore) * 10);
    return scaled.toFixed(2);
  };

  const handleDownloadCSV = () => {
    if (results.length === 0) {
      showToast("error", "No candidate results to download.");
      return;
    }

    const headers = [
      "Rank",
      "User / Team ID",
      "Team Name",
      "College",
      ...activeRounds.map((rd) => `Round ${rd.roundNumber}`),
      "Total Score",
      "Final Point (/10)",
      "Starting Time",
      "Finishing Time",
      "Time Taken",
      "Tab Switches",
    ];

    const rows = results.map((r, idx) => {
      const roundScores = activeRounds.map((rd) => r.perRoundScores?.[rd.id] ?? 0);
      const activeTotal = r.perRoundScores
        ? Math.round(roundScores.reduce((sum, sc) => sum + sc, 0) * 100) / 100
        : r.totalScore;
      const finalPoint10 = computeFinalPoint10(activeTotal);
      const startStr = r.startedAt ? new Date(r.startedAt).toLocaleString() : "-";
      const finishStr = new Date(r.submittedAt).toLocaleString();

      let timeTaken = r.timeTakenFormatted;
      if (!timeTaken) {
        if (r.durationSeconds !== undefined) {
          const m = Math.floor(r.durationSeconds / 60);
          const s = r.durationSeconds % 60;
          timeTaken = `${m}m ${s.toString().padStart(2, "0")}s`;
        } else if (r.startedAt) {
          const diff = Math.max(0, Math.round((new Date(r.submittedAt).getTime() - new Date(r.startedAt).getTime()) / 1000));
          const m = Math.floor(diff / 60);
          const s = diff % 60;
          timeTaken = `${m}m ${s.toString().padStart(2, "0")}s`;
        } else {
          timeTaken = "-";
        }
      }
      const tabSwitches = r.tabSwitchCount ?? 0;

      return [
        idx + 1,
        `"${r.userId}"`,
        `"${r.team}"`,
        `"${r.college || ""}"`,
        ...roundScores,
        activeTotal,
        finalPoint10,
        `"${startStr}"`,
        `"${finishStr}"`,
        `"${timeTaken}"`,
        tabSwitches,
      ].join(",");
    });

    const csvContent = [headers.join(","), ...rows].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `intracodathon_2k26_leaderboard_${Date.now()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast("success", "Leaderboard CSV exported successfully.");
  };

  const handleDownloadPDF = () => {
    if (results.length === 0) {
      showToast("error", "No candidate results to download.");
      return;
    }

    const roundLabels = activeRounds.map((rd) => `Round ${rd.roundNumber}`);
    const pdfRows = [...results]
      .map((r) => {
        const roundScores = activeRounds.map((rd) => r.perRoundScores?.[rd.id] ?? 0);
        const activeTotal = r.perRoundScores
          ? Math.round(roundScores.reduce((sum, sc) => sum + sc, 0) * 100) / 100
          : r.totalScore;
        return {
          teamId: r.userId,
          roundScores,
          activeTotal,
          durationSeconds: r.durationSeconds ?? 999999,
          finalScore10: computeFinalPoint10(activeTotal),
        };
      })
      .sort((a, b) => {
        if (b.activeTotal !== a.activeTotal) return b.activeTotal - a.activeTotal;
        return a.durationSeconds - b.durationSeconds;
      })
      .map(({ teamId, roundScores, finalScore10 }) => ({
        teamId,
        roundScores,
        finalScore10,
      }));

    const blob = buildLeaderboardPdfBlob(quizConfig.eventName, roundLabels, pdfRows);
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `intracodathon_2k26_leaderboard_${Date.now()}.pdf`;
    a.click();
    URL.revokeObjectURL(url);
    showToast("success", "Leaderboard PDF downloaded successfully.");
  };

  const handleClearResults = async () => {
    await clearResults();
    setResults([]);
    setConfirmClearModal(false);
    showToast("success", "All exam results cleared.");
  };

  const filteredResults = results.filter((r) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      r.team.toLowerCase().includes(q) ||
      r.userId.toLowerCase().includes(q) ||
      (r.college && r.college.toLowerCase().includes(q))
    );
  });

  return (
    <div className="space-y-6 max-w-6xl mx-auto font-sans select-none">
      {/* Toast */}
      {toastMessage && (
        <div
          className={`fixed bottom-6 right-6 z-50 p-4 rounded-xl border flex items-center gap-3 text-xs sm:text-sm font-sans shadow-2xl animate-slideUp ${toastMessage.type === "success"
            ? "bg-emerald-950/90 border-emerald-500 text-emerald-200"
            : "bg-rose-950/90 border-rose-500 text-rose-200"
            }`}
        >
          {toastMessage.type === "success" ? (
            <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
          ) : (
            <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0" />
          )}
          <span>{toastMessage.text}</span>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-[#c5a059]/30">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-cinzel text-amber-300 uppercase tracking-widest px-2 py-0.5 rounded bg-amber-500/10 border border-amber-500/30">
              Evaluation
            </span>
            <div className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/40 text-emerald-400 text-[10px] font-mono font-bold tracking-wider uppercase">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping inline-block" />
              <span>Real-Time Stream Active</span>
            </div>
            <span className="text-xs text-slate-400 font-cinzel">
              {quizConfig.eventName}
            </span>
          </div>
          <h1 className="text-2xl font-cinzel font-black text-[#ffd700] tracking-wide mt-1">
            Leaderboard Management
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Real-time candidate rankings, total scores, and per-round score breakdown.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => loadData(true)}
            className="p-2.5 rounded-xl border border-[#c5a059]/30 bg-[#131722] text-[#ffd700] hover:border-[#ffd700] transition-all cursor-pointer"
            title="Refresh Leaderboard"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? "animate-spin" : ""}`} />
          </button>

          <button
            onClick={handleDownloadPDF}
            disabled={results.length === 0}
            className="py-2.5 px-4 rounded-xl font-cinzel font-bold text-xs uppercase tracking-wider bg-amber-950/80 border border-[#ffd700]/60 text-[#ffd700] hover:bg-amber-900/60 transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50"
          >
            <FileText className="w-4 h-4 text-[#ffd700]" />
            <span>Download PDF</span>
          </button>

          <button
            onClick={handleDownloadCSV}
            disabled={results.length === 0}
            className="py-2.5 px-4 rounded-xl font-cinzel font-bold text-xs uppercase tracking-wider bg-emerald-950/80 border border-emerald-600 text-emerald-200 hover:bg-emerald-900 transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-400" />
            <span>Download CSV</span>
          </button>

          <button
            onClick={() => setConfirmClearModal(true)}
            disabled={results.length === 0}
            className="py-2.5 px-4 rounded-xl font-cinzel font-bold text-xs uppercase tracking-wider bg-rose-950/80 border border-rose-700 text-rose-200 hover:bg-rose-900 transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50"
          >
            <Trash2 className="w-4 h-4 text-rose-400" />
            <span>Clear Results</span>
          </button>
        </div>
      </div>

      {/* Search Input */}
      <div className="relative max-w-sm">
        <Search className="w-4 h-4 text-slate-500 absolute left-3 top-3" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Filter by team or ID..."
          className="w-full pl-9 pr-4 py-2 text-xs rounded-xl"
        />
      </div>

      {/* Results Table */}
      {filteredResults.length === 0 ? (
        <div className="p-12 text-center rounded-2xl bg-[#0c0e15] border border-[#c5a059]/20 space-y-2">
          <Trophy className="w-10 h-10 text-slate-600 mx-auto" />
          <p className="text-slate-400 text-sm">
            No candidate submissions recorded yet. Scores will appear here once candidates complete the quiz.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-[#c5a059]/30 bg-[#0c0e15] shadow-xl">
          <table className="w-full text-left text-xs font-sans">
            <thead className="bg-[#131722] text-[#ffd700] font-cinzel text-[11px] uppercase tracking-wider border-b border-[#c5a059]/30">
              <tr>
                <th className="py-3 px-4">Rank</th>
                <th className="py-3 px-4">Team</th>
                {activeRounds.map((rd) => (
                  <th key={rd.id} className="py-3 px-4 text-center">
                    Round {rd.roundNumber}
                  </th>
                ))}
                <th className="py-3 px-4 text-right">Total Score</th>
                <th className="py-3 px-4 text-center">Final Point (/10)</th>
                <th className="py-3 px-4 text-center">Time Taken</th>
                <th className="py-3 px-4 text-center">Tab Switches</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800 text-slate-300">
              {filteredResults.map((res, idx) => {
                const roundScores = activeRounds.map((rd) => res.perRoundScores?.[rd.id] ?? 0);
                const activeTotal = res.perRoundScores
                  ? Math.round(roundScores.reduce((sum, sc) => sum + sc, 0) * 100) / 100
                  : res.totalScore;
                const tabSwitches = res.tabSwitchCount ?? 0;

                let timeTaken = res.timeTakenFormatted;
                if (!timeTaken) {
                  if (res.durationSeconds !== undefined) {
                    const m = Math.floor(res.durationSeconds / 60);
                    const s = res.durationSeconds % 60;
                    timeTaken = `${m}m ${s.toString().padStart(2, "0")}s`;
                  } else if (res.startedAt) {
                    const diff = Math.max(0, Math.round((new Date(res.submittedAt).getTime() - new Date(res.startedAt).getTime()) / 1000));
                    const m = Math.floor(diff / 60);
                    const s = diff % 60;
                    timeTaken = `${m}m ${s.toString().padStart(2, "0")}s`;
                  } else {
                    timeTaken = new Date(res.submittedAt).toLocaleTimeString();
                  }
                }

                return (
                  <tr
                    key={res.id}
                    className="hover:bg-white/5 transition-colors"
                  >
                    <td className="py-3 px-4 font-bold font-cinzel text-amber-300">
                      #{idx + 1}
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-white flex items-center gap-1.5 flex-wrap">
                        <span>{res.team}</span>
                        {res.isFinalSubmitted === false && (
                          <span className="px-1.5 py-0.5 rounded text-[9px] font-mono bg-blue-500/20 text-blue-300 border border-blue-500/30">
                            R{res.completedRoundsCount || 1} Done
                          </span>
                        )}
                      </div>
                      <div className="text-[10px] text-slate-500 font-mono">
                        ID: {res.userId}
                      </div>
                    </td>
                    {roundScores.map((sc, sIdx) => (
                      <td key={activeRounds[sIdx]?.id || sIdx} className="py-3 px-4 text-center font-mono">
                        {sc}
                      </td>
                    ))}
                    <td className="py-3 px-4 text-right font-mono font-bold text-[#ffd700] text-sm">
                      {activeTotal}
                    </td>
                    <td className="py-3 px-4 text-center font-mono">
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 font-bold text-xs">
                        {computeFinalPoint10(activeTotal)} / 10
                      </span>
                    </td>
                    <td className="py-3 px-4 text-center font-mono">
                      <div className="font-bold text-[#ffd700] text-xs flex items-center justify-center gap-1">
                        <Clock className="w-3 h-3 text-[#c5a059]" />
                        <span>{timeTaken}</span>
                      </div>
                      <div className="text-[10px] text-slate-500 font-sans mt-0.5">
                        {res.startedAt
                          ? `${new Date(res.startedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" })} → ${new Date(res.submittedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" })}`
                          : `End: ${new Date(res.submittedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" })}`}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-center font-mono">
                      {tabSwitches > 0 ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-rose-500/20 text-rose-300 border border-rose-500/40 text-[11px] font-bold">
                          <AlertTriangle className="w-3 h-3 text-rose-400" />
                          <span>{tabSwitches}</span>
                        </span>
                      ) : (
                        <span className="text-slate-500 text-[11px]">0</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* CONFIRM CLEAR MODAL */}
      {confirmClearModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="max-w-md w-full bg-[#0c0e15] border border-rose-500/50 rounded-2xl p-6 text-center space-y-4 shadow-2xl">
            <Trash2 className="w-10 h-10 text-rose-400 mx-auto" />
            <h3 className="font-cinzel text-base font-bold text-white">
              Clear All Candidate Results?
            </h3>
            <p className="text-xs text-slate-400">
              This will permanently delete all {results.length} recorded exam submissions from local storage and Firebase.
            </p>
            <div className="flex items-center justify-center gap-3 pt-2">
              <button
                onClick={() => setConfirmClearModal(false)}
                className="py-2 px-4 rounded-xl border border-slate-700 text-slate-300 hover:bg-white/5 cursor-pointer text-xs"
              >
                Cancel
              </button>
              <button
                onClick={handleClearResults}
                className="py-2 px-5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-cinzel font-bold text-xs uppercase cursor-pointer"
              >
                Clear All
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
