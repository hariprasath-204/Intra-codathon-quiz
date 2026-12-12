import { NextResponse } from "next/server";
import { getTeamAsync, saveTeamAsync, getMasterConfigAsync } from "@/lib/db-store";
import { acquireOrResumeSessionAsync } from "@/lib/session-lock";

export async function POST(req: Request) {
  try {
    const config = await getMasterConfigAsync();

    // Check if team login is disabled by administrator
    if (config.features?.teamLogin === false) {
      return NextResponse.json(
        {
          success: false,
          code: "LOGIN_DISABLED",
          error: "Candidate team login is currently paused by event administrators. Please wait for announcement.",
        },
        { status: 403 }
      );
    }

    const body = await req.json();
    const { teamId, leaderIdentifier, deviceId } = body;

    if (!teamId || !leaderIdentifier) {
      return NextResponse.json(
        { success: false, error: "Team ID and Leader Email or Register Number are required." },
        { status: 400 }
      );
    }

    const cleanTeamId = teamId.trim().toUpperCase();
    const cleanId = leaderIdentifier.trim().toLowerCase();
    const team = await getTeamAsync(cleanTeamId);

    if (!team) {
      return NextResponse.json(
        { success: false, error: "Team not found. Please check your Team ID." },
        { status: 404 }
      );
    }

    // Verify leader identifier
    const matchesLeader =
      team.leaderEmail.toLowerCase() === cleanId ||
      team.leaderRegisterNumber.toLowerCase() === cleanId;

    if (!matchesLeader) {
      return NextResponse.json(
        {
          success: false,
          error: "Invalid credentials. Please enter the registered Leader Email or Register Number.",
        },
        { status: 401 }
      );
    }

    // Status check
    if (team.status === "pending") {
      return NextResponse.json(
        {
          success: false,
          error:
            "Your registration is currently PENDING approval from the Event Administrator. Please check back shortly.",
        },
        { status: 403 }
      );
    }

    if (team.status === "rejected") {
      return NextResponse.json(
        {
          success: false,
          error: `Registration was not approved. ${team.rejectionReason || "Contact event coordinator."}`,
        },
        { status: 403 }
      );
    }

    // Device session lock check
    const forwarded = req.headers.get("x-forwarded-for");
    const ip = forwarded ? forwarded.split(/, /)[0] : "127.0.0.1";
    const userAgent = req.headers.get("user-agent") || "unknown";

    const lockResult = await acquireOrResumeSessionAsync(
      team.id,
      deviceId || "browser-client",
      body.sessionToken || body.token || undefined,
      ip,
      userAgent
    );

    if (!lockResult.allowed) {
      return NextResponse.json(
        {
          success: false,
          code: "ALREADY_LOGGED_IN",
          error: lockResult.message,
        },
        { status: 409 }
      );
    }

    const session = lockResult.session!;

    // Auto-verify team members directly upon login
    if (team.members) {
      let needsSave = false;
      team.members.forEach((m) => {
        if (!m.verified) {
          m.verified = true;
          m.verificationTimestamp = Date.now();
          needsSave = true;
        }
      });
      if (needsSave) {
        await saveTeamAsync(team);
      }
    }

    const response = NextResponse.json({
      success: true,
      message: "Login successful.",
      faceRecognitionEnabled: false,
      team: {
        id: team.id,
        teamName: team.teamName,
        collegeName: team.collegeName,
        department: team.department,
        status: team.status,
        examStatus: team.examStatus,
        members: team.members,
        sessionToken: session.token,
      },
    });

    // Set secure cookie
    response.cookies.set("quiz_team_id", team.id, {
      httpOnly: false,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 4 * 60 * 60,
    });

    response.cookies.set("quiz_session_token", session.token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 4 * 60 * 60,
    });

    return response;
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err.message || "Login failed." },
      { status: 500 }
    );
  }
}
