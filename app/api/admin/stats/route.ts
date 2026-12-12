import { NextResponse } from "next/server";
import {
  getAllTeamsAsync,
  getAllQuestionsAsync,
  getAllRoundsAsync,
  getAllSubmissionsAsync,
  getTabSwitchLogsAsync,
  getCopyPasteLogsAsync,
  getMasterConfigAsync,
} from "@/lib/db-store";
import { getAllActiveSessionsAsync } from "@/lib/session-lock";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET() {
  try {
    const [
      teams,
      questions,
      rounds,
      submissions,
      tabSwitches,
      copyPastes,
      config,
    ] = await Promise.all([
      getAllTeamsAsync(),
      getAllQuestionsAsync(),
      getAllRoundsAsync(),
      getAllSubmissionsAsync(),
      getTabSwitchLogsAsync(),
      getCopyPasteLogsAsync(),
      getMasterConfigAsync(),
    ]);

    const activeSessions = await getAllActiveSessionsAsync();
    const queueMetrics = {
      totalRequests: submissions.length,
      queuedRequests: 0,
      activeExecutions: 0,
      completedExecutions: submissions.length,
      failedExecutions: 0,
      timedOutExecutions: 0,
      avgQueueWaitMs: 0,
      avgExecutionTimeMs: 0,
      providerStatus: "online" as const,
      rateLimitWarnings: 0,
    };

    const registeredTeams = teams.length;
    const approvedTeams = teams.filter((t) => t.status === "approved").length;
    const pendingTeams = teams.filter((t) => t.status === "pending").length;
    const rejectedTeams = teams.filter((t) => t.status === "rejected").length;

    const notStartedTeams = teams.filter(
      (t) => !t.examStatus || t.examStatus === "not_started"
    ).length;
    const codingTeams = teams.filter((t) => t.examStatus === "in_progress").length;
    const submittedTeams = teams.filter(
      (t) => t.examStatus === "submitted" || t.examStatus === "completed"
    ).length;

    const totalTestCases = questions.reduce(
      (acc, q) =>
        acc +
        (Array.isArray(q.sampleTestCases) ? q.sampleTestCases.length : 0) +
        (Array.isArray(q.hiddenTestCases) ? q.hiddenTestCases.length : 0),
      0
    );

    const stats = {
      totalTeams: registeredTeams,
      approvedTeams,
      pendingTeams,
      rejectedTeams,
      activeTeamsCount: activeSessions.length,
      lockedSessions: activeSessions.filter((s: any) => s.isLocked).length,
      notStartedTeams,
      codingTeams,
      submittedTeams,
      totalQuestions: questions.length,
      totalRounds: rounds.length,
      totalTestCases,
      totalSubmissions: submissions.length,
      tabSwitchesCount: tabSwitches.length,
      copyPasteCount: copyPastes.length,
      eventStatus: config.event?.status || "ready",
      durationMinutes: config.event?.durationMinutes || 120,
      targetTeams: config.general?.statTeamsCount || "34+",
      eventName: config.general?.eventName || "ONE DAY INTRACODATHON 2k26",
      institution:
        config.general?.institutionName ||
        "Ayya Nadar Janaki Ammal College (Autonomous)",
      queueMetrics,
      systemHealth: {
        firebaseStatus: "healthy",
        compilerStatus: queueMetrics.providerStatus || "online",
        apiEndpoint:
          process.env.ONLINECOMPILER_API_URL ||
          "https://api.onlinecompiler.io/api/v2/piston/execute",
        lastChecked: Date.now(),
      },
    };

    return NextResponse.json(
      {
        success: true,
        stats,
      },
      {
        headers: {
          "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
        },
      }
    );
  } catch (err: any) {
    console.error("Error generating admin stats:", err);
    return NextResponse.json(
      { success: false, error: err.message || "Failed to load admin stats." },
      { status: 500 }
    );
  }
}
