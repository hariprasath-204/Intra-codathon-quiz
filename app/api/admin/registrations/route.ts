import { NextResponse } from "next/server";
import {
  getAllTeamsAsync,
  getTeamAsync,
  saveTeamAsync,
  deleteTeamAsync,
  getMasterConfigAsync,
  recordAuditLog,
} from "@/lib/db-store";
import { Team, Participant } from "@/types";
import { generateTeamId } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const teamId = searchParams.get("teamId");
    const summary = searchParams.get("summary");

    // 1. Fetch single team by teamId on-demand (lazy fetch)
    if (teamId) {
      const cleanId = teamId.trim().toUpperCase();
      const team = await getTeamAsync(cleanId);
      if (!team) {
        return NextResponse.json(
          { success: false, error: `Team ${cleanId} not found in registry.` },
          { status: 404 }
        );
      }
      return NextResponse.json({
        success: true,
        team,
      });
    }

    // 2. Fetch lightweight summary list (only IDs and metadata for the selector dropdown)
    const teams = await getAllTeamsAsync();

    if (summary === "true") {
      const summaries = teams.map((t) => ({
        id: t.id,
        teamName: t.teamName,
        collegeName: t.collegeName,
        department: t.department,
        status: t.status,
        leaderRegisterNumber: t.leaderRegisterNumber,
        leaderEmail: t.leaderEmail,
        memberCount: Array.isArray(t.members) ? t.members.length : 0,
        createdAt: t.createdAt,
      }));

      return NextResponse.json({
        success: true,
        teams: summaries,
        totalCount: teams.length,
      });
    }

    // Default: return lightweight team list
    return NextResponse.json({
      success: true,
      teams,
      totalCount: teams.length,
    });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err.message || "Failed to fetch registrations." },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { action } = body;

    // 1. ACTION: CREATE NEW PARTICIPANT TEAM BY ADMIN
    if (action === "create") {
      const {
        teamName,
        collegeName,
        department,
        members,
        customTeamId,
      } = body;

      if (!collegeName?.trim() || !department?.trim()) {
        return NextResponse.json(
          { success: false, error: "College / Institution Name and Department are required." },
          { status: 400 }
        );
      }

      if (!Array.isArray(members) || members.length < 1) {
        return NextResponse.json(
          { success: false, error: "At least one team member detail is required." },
          { status: 400 }
        );
      }

      const existingTeams = await getAllTeamsAsync();

      // Determine Team ID
      let assignedTeamId = customTeamId?.trim().toUpperCase();
      if (!assignedTeamId) {
        let seq = existingTeams.length + 1;
        assignedTeamId = generateTeamId(seq);
        while (existingTeams.some((t) => t.id === assignedTeamId)) {
          seq += 1;
          assignedTeamId = generateTeamId(seq);
        }
      } else {
        if (existingTeams.some((t) => t.id === assignedTeamId)) {
          return NextResponse.json(
            { success: false, error: `Team ID ${assignedTeamId} already exists. Choose another.` },
            { status: 409 }
          );
        }
      }

      // Build member array (Member 0 is designated Leader)
      const sanitizedMembers: Participant[] = members.map((m: any, idx: number) => ({
        id: `mem-${Date.now()}-${idx + 1}`,
        name: (m.name || "").trim(),
        registerNumber: (m.registerNumber || "").trim().toUpperCase(),
        email: (m.email || "").trim().toLowerCase(),
        mobile: (m.mobile || "").trim(),
        photoUrl:
          m.photoUrl?.trim() ||
          `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(
            (m.name || `Member${idx + 1}`).trim()
          )}&backgroundColor=121624&textColor=ffd700`,
        isLeader: idx === 0,
        verified: true,
      }));

      // Validate member fields
      for (let i = 0; i < sanitizedMembers.length; i++) {
        const mem = sanitizedMembers[i];
        if (!mem.name || !mem.registerNumber) {
          return NextResponse.json(
            {
              success: false,
              error: `Member ${i + 1} requires Name and Roll No / Register Number.`,
            },
            { status: 400 }
          );
        }
      }

      const leader = sanitizedMembers[0];

      const resolvedTeamName =
        teamName?.trim() ||
        sanitizedMembers.map((m) => m.name).filter(Boolean).join(" & ") ||
        assignedTeamId;

      const newTeam: Team = {
        id: assignedTeamId,
        teamName: resolvedTeamName,
        collegeName: collegeName.trim(),
        department: department.trim(),
        leaderEmail: leader.email,
        leaderRegisterNumber: leader.registerNumber,
        members: sanitizedMembers,
        status: "approved", // Admin-added teams are approved immediately
        createdAt: Date.now(),
        updatedAt: Date.now(),
        approvedAt: Date.now(),
        approvedBy: "Admin",
        examStatus: "not_started",
      };

      await saveTeamAsync(newTeam);

      recordAuditLog({
        adminId: "super-admin",
        adminName: "Administrator",
        action: `Create Team ${newTeam.id}`,
        module: "registrations",
        newValue: JSON.stringify({ id: newTeam.id, name: newTeam.teamName }),
        reason: "Administrator added new team in Control Center",
      });

      return NextResponse.json({
        success: true,
        message: `Team ${newTeam.id} (${newTeam.teamName}) successfully registered and approved!`,
        team: newTeam,
      });
    }

    // 1.1 ACTION: BULK IMPORT PARTICIPANT TEAMS VIA CSV / EXCEL
    if (action === "bulk_create") {
      const { teams } = body;
      if (!Array.isArray(teams) || teams.length === 0) {
        return NextResponse.json(
          { success: false, error: "An array of teams is required for bulk import." },
          { status: 400 }
        );
      }

      const existingTeams = await getAllTeamsAsync();
      const existingIds = new Set(existingTeams.map((t) => t.id));
      let currentSeq = existingTeams.length + 1;

      const createdTeams: Team[] = [];

      for (let tIdx = 0; tIdx < teams.length; tIdx++) {
        const item = teams[tIdx];
        if (!item.collegeName?.trim()) {
          continue; // Skip invalid or blank rows
        }

        // Generate unique Team ID
        let autoId = `COD26-T${String(currentSeq).padStart(2, "0")}`;
        while (existingIds.has(autoId)) {
          currentSeq += 1;
          autoId = `COD26-T${String(currentSeq).padStart(2, "0")}`;
        }
        existingIds.add(autoId);
        currentSeq += 1;

        const rawMembers = Array.isArray(item.members) ? item.members : [];
        const sanitizedMembers: Participant[] = rawMembers.map((m: any, mIdx: number) => ({
          id: `mem-${Date.now()}-${tIdx}-${mIdx + 1}`,
          name: (m.name || `Member ${mIdx + 1}`).trim(),
          registerNumber: (m.registerNumber || `REG-${mIdx + 1}`).trim().toUpperCase(),
          email: (m.email || "").trim().toLowerCase(),
          mobile: (m.mobile || "").trim(),
          photoUrl: `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(
            (m.name || `Member${mIdx + 1}`).trim()
          )}&backgroundColor=121624&textColor=ffd700`,
          isLeader: mIdx === 0,
          verified: true,
        }));

        const leader = sanitizedMembers[0] || {
          email: "",
          registerNumber: "",
        };

        const resolvedBulkTeamName =
          item.teamName?.trim() ||
          sanitizedMembers.map((m) => m.name).filter(Boolean).join(" & ") ||
          autoId;

        const newTeam: Team = {
          id: autoId,
          teamName: resolvedBulkTeamName,
          collegeName: item.collegeName.trim(),
          department: (item.department || "Department of Computer Applications (UG and PG)").trim(),
          leaderEmail: leader.email,
          leaderRegisterNumber: leader.registerNumber,
          members: sanitizedMembers,
          status: "approved",
          createdAt: Date.now() + tIdx,
          updatedAt: Date.now() + tIdx,
          approvedAt: Date.now(),
          approvedBy: "Admin Bulk Import",
          examStatus: "not_started",
        };

        await saveTeamAsync(newTeam);
        createdTeams.push(newTeam);
      }

      recordAuditLog({
        adminId: "super-admin",
        adminName: "Administrator",
        action: `Bulk Import ${createdTeams.length} Teams`,
        module: "registrations",
        newValue: JSON.stringify({ count: createdTeams.length, teamIds: createdTeams.map((t) => t.id) }),
        reason: "Administrator bulk imported teams via CSV/Excel spreadsheet",
      });

      return NextResponse.json({
        success: true,
        message: `Successfully imported and registered ${createdTeams.length} teams via spreadsheet!`,
        count: createdTeams.length,
        teams: createdTeams,
      });
    }

    // 2. ACTION: DELETE TEAM
    if (action === "delete") {
      const { teamId } = body;
      if (!teamId) {
        return NextResponse.json({ success: false, error: "Team ID is required to delete." }, { status: 400 });
      }
      await deleteTeamAsync(teamId.trim().toUpperCase());
      return NextResponse.json({
        success: true,
        message: `Team ${teamId} has been deleted successfully.`,
      });
    }

    // 3. ACTION: APPROVE / REJECT
    const { teamId, rejectionReason } = body;
    if (!teamId || !action) {
      return NextResponse.json(
        { success: false, error: "Team ID and Action (approve/reject/create/delete) are required." },
        { status: 400 }
      );
    }

    const team = await getTeamAsync(teamId.trim().toUpperCase());
    if (!team) {
      return NextResponse.json(
        { success: false, error: `Team ${teamId} not found.` },
        { status: 404 }
      );
    }

    if (action === "approve") {
      team.status = "approved";
      team.approvedAt = Date.now();
      team.approvedBy = "Admin";
      team.rejectionReason = undefined;
    } else if (action === "reject") {
      team.status = "rejected";
      team.rejectionReason = rejectionReason || "Does not meet event eligibility criteria.";
    }

    team.updatedAt = Date.now();
    await saveTeamAsync(team);

    return NextResponse.json({
      success: true,
      message: `Team ${team.id} has been ${team.status}.`,
      team,
    });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err.message || "Failed to process team request." },
      { status: 500 }
    );
  }
}
