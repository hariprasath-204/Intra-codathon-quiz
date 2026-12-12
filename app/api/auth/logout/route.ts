import { NextResponse } from "next/server";
import { terminateSession } from "@/lib/session-lock";

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));
    const teamId = body.teamId;

    if (teamId) {
      terminateSession(teamId);
    }

    const response = NextResponse.json({
      success: true,
      message: "Session ended successfully.",
    });

    response.cookies.delete("quiz_team_id");
    response.cookies.delete("quiz_session_token");

    return response;
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err.message || "Logout failed." },
      { status: 500 }
    );
  }
}
