import { NextResponse } from "next/server";
import {
  getCopyPasteLogsAsync,
  getTabSwitchLogsAsync,
  getAllTeamsAsync,
} from "@/lib/db-store";

export const dynamic = "force-dynamic";
export const revalidate = 0;

const proctorCache = new Map<string, { payload: any; ts: number }>();
const PROCTOR_CACHE_TTL_MS = 10000;

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const type = searchParams.get("type") || "all";
    const teamId = searchParams.get("teamId") || undefined;
    const cacheKey = `${type}:${teamId || "all"}`;
    const now = Date.now();
    const cached = proctorCache.get(cacheKey);
    if (cached && now - cached.ts < PROCTOR_CACHE_TTL_MS) {
      return NextResponse.json(cached.payload);
    }

    const [copyPasteLogs, tabSwitchLogs, teams] = await Promise.all([
      getCopyPasteLogsAsync(teamId),
      getTabSwitchLogsAsync(teamId),
      getAllTeamsAsync(),
    ]);

    // Summary statistics
    const totalPastes = copyPasteLogs.length;
    const totalLinesPasted = copyPasteLogs.reduce((sum, log) => sum + (log.linesCount || 0), 0);
    const totalTabSwitches = tabSwitchLogs.length;

    // Per-team aggregated metrics
    const teamStats = teams.map((t) => {
      const teamPastes = copyPasteLogs.filter((l) => l.teamId === t.id);
      const teamSwitches = tabSwitchLogs.filter((l) => l.teamId === t.id);
      return {
        teamId: t.id,
        teamName: t.teamName,
        collegeName: t.collegeName,
        pasteCount: teamPastes.length,
        linesPasted: teamPastes.reduce((s, p) => s + (p.linesCount || 0), 0),
        tabSwitchCount: teamSwitches.length,
        totalAwaySeconds: teamSwitches.reduce((s, sw) => s + (sw.durationAwaySeconds || 0), 0),
      };
    });

    const payload = {
      success: true,
      stats: {
        totalPastes,
        totalLinesPasted,
        totalTabSwitches,
      },
      teamStats,
      copyPasteLogs: type === "all" || type === "copy_paste" ? copyPasteLogs : [],
      tabSwitchLogs: type === "all" || type === "tab_switch" ? tabSwitchLogs : [],
    };
    proctorCache.set(cacheKey, { payload, ts: now });

    return NextResponse.json(payload);
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err.message || "Failed to fetch proctoring logs." },
      { status: 500 }
    );
  }
}
