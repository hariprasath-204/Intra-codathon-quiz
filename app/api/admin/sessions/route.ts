import { NextResponse } from "next/server";
import { getAllActiveSessionsAsync, terminateSession } from "@/lib/session-lock";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET() {
  try {
    const activeSessions = await getAllActiveSessionsAsync();
    return NextResponse.json({
      success: true,
      sessions: activeSessions,
    });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err.message || "Failed to load active sessions." },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { teamId, action } = body;

    if (!teamId) {
      return NextResponse.json(
        { success: false, error: "Team ID is required." },
        { status: 400 }
      );
    }

    if (action === "reset_lock") {
      terminateSession(teamId);
      return NextResponse.json({
        success: true,
        message: `Device lock for team ${teamId} has been successfully cleared. The team can now log in from their designated PC.`,
      });
    }

    return NextResponse.json(
      { success: false, error: "Unsupported session action." },
      { status: 400 }
    );
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err.message || "Failed to manage session lock." },
      { status: 500 }
    );
  }
}
