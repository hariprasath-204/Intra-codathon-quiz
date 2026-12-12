import { NextResponse } from "next/server";
import {
  getMasterConfigAsync,
  getTeamAsync,
  getTeamTabSwitchCount,
  getTeamCopyPasteCount,
} from "@/lib/db-store";
import { Announcement } from "@/types";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET(req: Request) {
  try {
    const config = await getMasterConfigAsync();
    const { searchParams } = new URL(req.url);
    const teamId = searchParams.get("teamId");

    const now = Date.now();
    const durationMinutes = Number(
      config.timerSettings?.totalEventMinutes ||
      config.event?.durationMinutes ||
      config.examination?.durationMinutes ||
      0
    );

    let examEndTimestamp = 0;
    if (config.event.examEndAt) {
      examEndTimestamp = new Date(config.event.examEndAt).getTime();
    } else if (config.event.eventStartAt) {
      examEndTimestamp = new Date(config.event.eventStartAt).getTime() + durationMinutes * 60 * 1000;
    }

    const remainingMs = examEndTimestamp > 0 ? Math.max(0, examEndTimestamp - now) : durationMinutes * 60 * 1000;
    const isExpired = examEndTimestamp > 0 && examEndTimestamp <= now;

    let teamExamStatus = null;
    let teamAnnouncements: Announcement[] = [];
    const allAnnouncements: Announcement[] = config.announcements || [];
    let questionRemainingSeconds: number | null = null;
    let activeQuestionStartedAt: number | null = null;

    if (teamId) {
      const team = await getTeamAsync(teamId);
      if (team) {
        teamExamStatus = team.examStatus;
        const tabSwitchCount = getTeamTabSwitchCount(teamId);
        const copyPasteCount = getTeamCopyPasteCount(teamId);

        // Compute Server-Authoritative Question Timer
        const perQMinutes = Number(config.timerSettings?.perQuestionMinutes || 0);
        if (perQMinutes > 0 && team.activeQuestionStartedAt) {
          const elapsed = Math.max(0, Math.floor((now - team.activeQuestionStartedAt) / 1000));
          questionRemainingSeconds = Math.max(0, perQMinutes * 60 - elapsed);
          activeQuestionStartedAt = team.activeQuestionStartedAt;
        }

        teamAnnouncements = allAnnouncements.filter((ann) => {
          if (ann.published === false) return false;
          if (ann.target === "all") return true;
          if (ann.target === "approved" && team.status === "approved") return true;
          if (ann.target === "active" && team.examStatus === "in_progress") return true;
          if (ann.target === "tab_switched" && tabSwitchCount > 0) return true;
          if (ann.target === "copy_paste" && copyPasteCount > 0) return true;
          if (ann.target === "specific" && ann.targetTeamId === teamId) return true;
          return false;
        });
      } else {
        teamAnnouncements = allAnnouncements.filter(
          (ann) => ann.published !== false && ann.target === "all"
        );
      }
    } else {
      teamAnnouncements = allAnnouncements.filter(
        (ann) => ann.published !== false && ann.target === "all"
      );
    }

    const notificationsAllowed = config.features?.participantNotifications !== false;
    const finalAnnouncements = notificationsAllowed ? teamAnnouncements : [];

    // Calculate synchronized Grace Timer if event has been marked ended by admin
    let graceEndAt: string | null = null;
    let graceSecondsRemaining: number | null = null;
    if (config.event.status === "ended") {
      const graceEndMs = config.event.graceEndAt
        ? new Date(config.event.graceEndAt).getTime()
        : (config.event.eventEndAt ? new Date(config.event.eventEndAt).getTime() + 60000 : now + 60000);
      graceEndAt = new Date(graceEndMs).toISOString();
      graceSecondsRemaining = Math.max(0, Math.floor((graceEndMs - now) / 1000));
    }

    return NextResponse.json({
      success: true,
      serverNow: now,
      serverTime: now,
      eventStatus: config.event.status,
      isLive: config.event.status === "live",
      isPaused: config.event.status === "paused",
      isEnded: config.event.status === "ended",
      isExamGateOpen: config.features?.examination !== false,
      features: config.features,
      durationMinutes,
      timerSettings: config.timerSettings || null,
      perQuestionMinutes: Number(config.timerSettings?.perQuestionMinutes || 0),
      examStartAt: config.event.examStartAt,
      examEndAt: config.event.examEndAt,
      graceEndAt,
      graceSecondsRemaining,
      deadlineAt: examEndTimestamp,
      remainingMs,
      remainingSeconds: Math.floor(remainingMs / 1000),
      isExpired,
      teamExamStatus,
      questionRemainingSeconds,
      activeQuestionStartedAt,
      announcements: finalAnnouncements,
    });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err.message || "Failed to fetch event status." },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  return GET(req);
}
