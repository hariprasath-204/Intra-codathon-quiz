// Quiz Auth Bridge
// Reads active authentication session from the existing codathon authentication system.
// Adjust this function if the authentication source or storage keys change.

import { QuizUser } from "./quiz-types";

export function getCurrentUser(): QuizUser | null {
  if (typeof window === "undefined") {
    return null;
  }

  try {
    // 1. Check if user is logged in as an Administrator
    const adminAuth = sessionStorage.getItem("quiz_admin_auth");
    const adminUserStr = sessionStorage.getItem("quiz_admin_user");

    if (adminAuth === "true" && adminUserStr) {
      const parsed = JSON.parse(adminUserStr);
      return {
        id: parsed.id || parsed.email || "admin",
        name: parsed.name || "Administrator",
        teamName: parsed.name || "Staff Admin",
        role: "admin",
        email: parsed.email || "",
        sessionToken: "admin-session-token",
      };
    }

    // 2. Check if user is logged in as a Contest Team/Candidate
    let teamId = sessionStorage.getItem("quiz_team_id");

    if (!teamId && typeof document !== "undefined") {
      const match = document.cookie.match(/(?:^|;\s*)quiz_team_id=([^;]*)/);
      if (match) {
        teamId = decodeURIComponent(match[1]);
      }
    }

    const sessionToken = sessionStorage.getItem("quiz_session_token");

    if (teamId) {
      let teamName = teamId;
      let college = "";

      const teamDataStr = sessionStorage.getItem("quiz_team_data");

      if (teamDataStr) {
        try {
          const parsed = JSON.parse(teamDataStr);
          teamName = parsed.teamName || teamId;
          college = parsed.collegeName || "";
        } catch (e) {
          // fallback to teamId
        }
      }

      return {
        id: teamId,
        name: teamName,
        teamName: teamName,
        role: "candidate",
        college,
        sessionToken: sessionToken || undefined,
      };
    }

    // 3. Fallback to generic quiz user if stored
    const genericUserStr = sessionStorage.getItem("quiz_user");

    if (genericUserStr) {
      const parsed = JSON.parse(genericUserStr);
      return {
        id: parsed.id || "user-1",
        name: parsed.name || parsed.teamName || "Contestant",
        teamName: parsed.teamName || parsed.name || "Contestant",
        role: parsed.role || "candidate",
        college: parsed.college || "",
        sessionToken: parsed.sessionToken,
      };
    }
  } catch (err) {
    console.error("Error reading getCurrentUser:", err);
  }

  return null;
}
