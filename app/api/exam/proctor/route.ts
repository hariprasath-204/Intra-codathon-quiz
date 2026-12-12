import { NextResponse } from "next/server";
import { getTeamAsync, recordCopyPasteLog, recordTabSwitchLog } from "@/lib/db-store";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { type, teamId, token, pastedText, linesCount, charCount, eventType, durationAwaySeconds } = body;

    if (!teamId) {
      return NextResponse.json({ success: false, error: "Team ID is required." }, { status: 400 });
    }

    const team = await getTeamAsync(teamId);
    const teamName = team ? team.teamName : "Unknown Squad";
    const collegeName = team ? team.collegeName : undefined;

    if (type === "paste") {
      const text = pastedText || "";
      const lines = linesCount || text.split("\n").length;
      const chars = charCount || text.length;

      const log = recordCopyPasteLog({
        teamId,
        teamName,
        collegeName,
        pastedText: text,
        linesCount: lines,
        charCount: chars,
        timestamp: Date.now(),
      });

      return NextResponse.json({
        success: true,
        message: "Copy-paste proctoring incident logged.",
        logId: log.id,
      });
    }

    if (type === "tab_switch") {
      const evt = eventType || "tab_blur";
      const log = recordTabSwitchLog({
        teamId,
        teamName,
        collegeName,
        eventType: evt,
        durationAwaySeconds: Number(durationAwaySeconds) || 0,
        timestamp: Date.now(),
      });

      return NextResponse.json({
        success: true,
        message: "Tab switch proctoring incident logged.",
        logId: log.id,
      });
    }

    return NextResponse.json({ success: false, error: "Invalid proctoring event type." }, { status: 400 });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err.message || "Failed to log proctoring event." },
      { status: 500 }
    );
  }
}
