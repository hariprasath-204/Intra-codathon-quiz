"use client";

import React, { useEffect, useState } from "react";
import * as XLSX from "xlsx";
import {
  Users,
  Search,
  CheckCircle2,
  XCircle,
  Download,
  AlertCircle,
  Crown,
  Eye,
  Loader2,
  Plus,
  Trash2,
  Sparkles,
  Shield,
  KeyRound,
  Mail,
  Phone,
  Building,
  GraduationCap,
  Copy,
  FileSpreadsheet,
  UploadCloud,
  FileUp,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { modalAlert, modalConfirm } from "@/components/ui/modal-popup";
import { Team, Participant } from "@/types";

interface TeamSummary {
  id: string;
  teamName: string;
  collegeName: string;
  department: string;
  status: string;
  leaderRegisterNumber: string;
  leaderEmail: string;
  memberCount: number;
  createdAt: number;
}

export default function RegistrationsManagementPage() {
  // Lightweight list of team summaries for the selector
  const [teamSummaries, setTeamSummaries] = useState<TeamSummary[]>([]);
  const [isLoadingSummaries, setIsLoadingSummaries] = useState<boolean>(true);
  const [totalCount, setTotalCount] = useState<number>(0);

  // Selected team data fetched on-demand (lazy fetch)
  const [selectedTeamId, setSelectedTeamId] = useState<string>("");
  const [selectedTeam, setSelectedTeam] = useState<Team | null>(null);
  const [isLoadingDetails, setIsLoadingDetails] = useState<boolean>(false);

  // Team config (required number of members)
  const [requiredMembersCount, setRequiredMembersCount] = useState<number>(2);

  // Modal: Add Participant Team
  const [isAddModalOpen, setIsAddModalOpen] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [addError, setAddError] = useState<string | null>(null);

  // Add form fields
  const [newTeamName, setNewTeamName] = useState("");
  const [newCollegeName, setNewCollegeName] = useState(
    "Ayya Nadar Janaki Ammal College (Autonomous)"
  );
  const [newDepartment, setNewDepartment] = useState(
    "Department of Computer Applications (UG and PG)"
  );
  const [autoTeamId, setAutoTeamId] = useState("");
  const [membersForm, setMembersForm] = useState<
    { name: string; registerNumber: string; email: string; mobile: string }[]
  >([]);

  // Modal: Import CSV / Excel
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [rawFileName, setRawFileName] = useState("");
  const [parsedTeamsPreview, setParsedTeamsPreview] = useState<
    {
      teamName: string;
      collegeName: string;
      department: string;
      members: { name: string; registerNumber: string; email: string; mobile: string }[];
    }[]
  >([]);
  const [importError, setImportError] = useState<string | null>(null);
  const [isImporting, setIsImporting] = useState(false);

  // 1. Fetch config and team summaries
  const loadInitialData = async () => {
    setIsLoadingSummaries(true);
    try {
      // Fetch required team size from config
      const cfgRes = await fetch("/api/config");
      const cfgData = await cfgRes.json();
      const reqCount = cfgData?.config?.team?.requiredMembers || 2;
      setRequiredMembersCount(reqCount);

      // Fetch lightweight team summaries
      const res = await fetch("/api/admin/registrations?summary=true");
      const json = await res.json();
      if (json.success) {
        setTeamSummaries(json.teams || []);
        setTotalCount(json.totalCount || json.teams?.length || 0);

        // Auto-select first team if available and none selected
        if (!selectedTeamId && json.teams?.length > 0) {
          fetchSelectedTeam(json.teams[0].id);
        }
      }
    } catch (e) {
      console.error("Failed to load initial teams data:", e);
    } finally {
      setIsLoadingSummaries(false);
    }
  };

  useEffect(() => {
    loadInitialData();
  }, []);

  // 2. Fetch on-demand details for selected team ID
  const fetchSelectedTeam = async (teamId: string) => {
    if (!teamId) {
      setSelectedTeamId("");
      setSelectedTeam(null);
      return;
    }
    setSelectedTeamId(teamId);
    setIsLoadingDetails(true);
    try {
      const res = await fetch(
        `/api/admin/registrations?teamId=${encodeURIComponent(teamId)}`
      );
      const json = await res.json();
      if (json.success && json.team) {
        setSelectedTeam(json.team);
      } else {
        modalAlert(json.error || "Team not found.", "Error", "error");
      }
    } catch (e: any) {
      modalAlert(e.message || "Failed to load team details.", "Error", "error");
    } finally {
      setIsLoadingDetails(false);
    }
  };

  // Open Add Participant Modal initialized with configured member count
  const handleOpenAddModal = () => {
    setNewTeamName("");
    setAddError(null);

    // Auto-calculate next sequential Team ID
    const existingIds = new Set(teamSummaries.map((t) => t.id));
    let seq = teamSummaries.length + 1;
    let nextId = `COD26-T${String(seq).padStart(2, "0")}`;
    while (existingIds.has(nextId)) {
      seq += 1;
      nextId = `COD26-T${String(seq).padStart(2, "0")}`;
    }
    setAutoTeamId(nextId);

    const initialMembers = Array.from({ length: requiredMembersCount }, () => ({
      name: "",
      registerNumber: "",
      email: "",
      mobile: "",
    }));
    setMembersForm(initialMembers);
    setIsAddModalOpen(true);
  };

  const updateMemberField = (
    index: number,
    field: "name" | "registerNumber" | "email" | "mobile",
    val: string
  ) => {
    setMembersForm((prev) => {
      const copy = [...prev];
      copy[index] = { ...copy[index], [field]: val };
      return copy;
    });
  };

  // Submit Add Team
  const handleCreateTeamSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddError(null);

    if (!newTeamName.trim() || !newCollegeName.trim() || !newDepartment.trim()) {
      setAddError("Please fill out Team Name, College, and Department.");
      return;
    }

    for (let i = 0; i < membersForm.length; i++) {
      const m = membersForm[i];
      if (!m.name.trim() || !m.registerNumber.trim()) {
        setAddError(`Member ${i + 1} requires Name and Roll Number / Register Number.`);
        return;
      }
    }

    setIsSubmitting(true);
    try {
      const res = await fetch("/api/admin/registrations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "create",
          teamName: newTeamName.trim(),
          collegeName: newCollegeName.trim(),
          department: newDepartment.trim(),
          customTeamId: autoTeamId || undefined,
          members: membersForm,
        }),
      });

      const json = await res.json();
      if (json.success && json.team) {
        setIsAddModalOpen(false);
        await loadInitialData();
        fetchSelectedTeam(json.team.id);
        modalAlert(
          `Team ${json.team.id} (${json.team.teamName}) registered successfully! Leader Roll Number "${json.team.leaderRegisterNumber}" is their password.`,
          "Team Registered",
          "info"
        );
      } else {
        setAddError(json.error || "Failed to create team.");
      }
    } catch (err: any) {
      setAddError(err.message || "Network error registering team.");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Download Sample CSV template
  const handleDownloadTemplate = () => {
    const csvContent =
      "Team Name,College / Institution Name,Department,Member 1 Name,Member 1 Roll No,Member 1 Email,Member 1 Mobile,Member 2 Name,Member 2 Roll No,Member 2 Email,Member 2 Mobile\n" +
      '"Phoenix Coders","Ayya Nadar Janaki Ammal College (Autonomous)","Department of Computer Applications (UG and PG)","John Doe","24MCA01","john@example.com","9876543210","Jane Smith","24MCA02","jane@example.com","9876543211"\n' +
      '"Byte Wizards","Ayya Nadar Janaki Ammal College (Autonomous)","Department of Computer Applications (UG and PG)","Alex Ray","24MCA03","alex@example.com","9876543212","Emma Watson","24MCA04","emma@example.com","9876543213"';

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "quiz_teams_template.csv";
    link.click();
    URL.revokeObjectURL(url);
  };

  // Parse CSV or Excel file
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setRawFileName(file.name);
    setImportError(null);

    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const buffer = evt.target?.result;
        const workbook = XLSX.read(buffer, { type: "array" });
        const sheetName = workbook.SheetNames[0];
        const sheet = workbook.Sheets[sheetName];
        const rawJson: any[] = XLSX.utils.sheet_to_json(sheet, { defval: "" });

        if (!rawJson || rawJson.length === 0) {
          setImportError("Uploaded spreadsheet contains no records.");
          return;
        }

        const parsed: {
          teamName: string;
          collegeName: string;
          department: string;
          members: { name: string; registerNumber: string; email: string; mobile: string }[];
        }[] = [];

        for (const row of rawJson) {
          const getVal = (...keys: string[]) => {
            const rowKeys = Object.keys(row);
            for (const k of keys) {
              const matched = rowKeys.find((rk) => rk.trim().toLowerCase() === k.toLowerCase());
              if (matched && String(row[matched]).trim()) return String(row[matched]).trim();
            }
            return "";
          };

          const teamName = getVal("team name", "team", "team_name", "squad name", "squad");
          const collegeName =
            getVal(
              "college / institution name",
              "college name",
              "college",
              "institution name",
              "institution"
            ) || "Ayya Nadar Janaki Ammal College (Autonomous)";
          const department =
            getVal("department name", "department", "dept") ||
            "Department of Computer Applications (UG and PG)";

          const members: { name: string; registerNumber: string; email: string; mobile: string }[] = [];
          for (let m = 1; m <= 4; m++) {
            const mName = getVal(
              `member ${m} name`,
              `member_${m}_name`,
              `member${m} name`,
              `member ${m}`,
              m === 1 ? "leader name" : ""
            );
            const mRoll = getVal(
              `member ${m} roll no`,
              `member ${m} rollno`,
              `member ${m} register number`,
              `member_${m}_rollno`,
              `member${m} roll`,
              `member ${m} roll`,
              m === 1 ? "leader roll no" : ""
            );
            const mEmail = getVal(
              `member ${m} email`,
              `member_${m}_email`,
              `member${m} email`,
              m === 1 ? "leader email" : ""
            );
            const mMobile = getVal(
              `member ${m} mobile`,
              `member_${m}_mobile`,
              `member${m} mobile`,
              m === 1 ? "leader mobile" : ""
            );

            if (mName || mRoll) {
              members.push({
                name: mName || `Member ${m}`,
                registerNumber: mRoll || `REG-${m}`,
                email: mEmail,
                mobile: mMobile,
              });
            }
          }

          if (teamName) {
            parsed.push({
              teamName,
              collegeName,
              department,
              members,
            });
          }
        }

        if (parsed.length === 0) {
          setImportError("No valid teams found. Please ensure your file has 'Team Name' and member columns.");
          return;
        }

        setParsedTeamsPreview(parsed);
      } catch (err: any) {
        setImportError(err.message || "Failed to parse spreadsheet file.");
      }
    };
    reader.readAsArrayBuffer(file);
  };

  // Submit bulk imported teams
  const handleConfirmBulkImport = async () => {
    if (parsedTeamsPreview.length === 0) return;
    setIsImporting(true);
    setImportError(null);

    try {
      const res = await fetch("/api/admin/registrations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "bulk_create",
          teams: parsedTeamsPreview,
        }),
      });

      const json = await res.json();
      if (json.success) {
        setIsImportModalOpen(false);
        setParsedTeamsPreview([]);
        setRawFileName("");
        await loadInitialData();
        if (json.teams?.[0]?.id) {
          fetchSelectedTeam(json.teams[0].id);
        }
        modalAlert(
          `Successfully registered ${json.count} teams! Each team's Leader Roll Number acts as their login password.`,
          "Bulk Import Successful",
          "info"
        );
      } else {
        setImportError(json.error || "Failed to import teams.");
      }
    } catch (err: any) {
      setImportError(err.message || "Network error during bulk import.");
    } finally {
      setIsImporting(false);
    }
  };

  // Status Change (Approve / Reject)
  const handleStatusChange = async (teamId: string, action: "approve" | "reject") => {
    let reason = "";
    if (action === "reject") {
      const input = prompt("Enter reason for rejecting this team registration:");
      if (!input) return;
      reason = input;
    }

    try {
      const res = await fetch("/api/admin/registrations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ teamId, action, rejectionReason: reason }),
      });
      const data = await res.json();
      if (data.success) {
        fetchSelectedTeam(teamId);
        loadInitialData();
      }
    } catch (e: any) {
      modalAlert(e.message || "Failed to update team status.", "Status Error", "error");
    }
  };

  // Delete Team
  const handleDeleteTeam = async (teamId: string) => {
    const ok = await modalConfirm(
      `Are you sure you want to completely delete team ${teamId}? This action cannot be undone.`,
      "Delete Team",
      "warning"
    );
    if (!ok) return;

    try {
      const res = await fetch("/api/admin/registrations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "delete", teamId }),
      });
      const data = await res.json();
      if (data.success) {
        setSelectedTeam(null);
        setSelectedTeamId("");
        loadInitialData();
        modalAlert(`Team ${teamId} has been deleted.`, "Team Deleted", "info");
      }
    } catch (e: any) {
      modalAlert(e.message || "Failed to delete team.", "Error", "error");
    }
  };

  // Export CSV
  const exportCSV = () => {
    const headers = "Team ID,Team Name,College,Department,Status,Leader RegNo,Leader Email\n";
    const rows = teamSummaries
      .map(
        (t) =>
          `"${t.id}","${t.teamName}","${t.collegeName}","${t.department}","${t.status}","${t.leaderRegisterNumber}","${t.leaderEmail}"`
      )
      .join("\n");
    const blob = new Blob([headers + rows], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `quiz_teams_export_${Date.now()}.csv`;
    a.click();
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12 text-slate-200">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-[#c5a059]/30 pb-4">
        <div>
          <div className="ww-category-badge">TEAMS &amp; IDENTITY CONTROL</div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#ffd700] font-cinzel tracking-wider flex items-center gap-2">
            <Users className="w-6 h-6 text-[#ffd700]" />
            <span>Participant &amp; Team Management</span>
          </h1>
          <p className="text-xs text-slate-300 font-sans mt-1">
            Add participant squads, select teams by Team ID to inspect credentials, and manage event competitors.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Button variant="outline" size="sm" onClick={exportCSV}>
            <Download className="w-3.5 h-3.5 mr-1.5" /> Export CSV
          </Button>
          <button
            type="button"
            onClick={() => {
              setImportError(null);
              setParsedTeamsPreview([]);
              setRawFileName("");
              setIsImportModalOpen(true);
            }}
            className="px-4 py-2.5 rounded-lg bg-[#161d2f] border border-[#c5a059]/50 text-[#ffd700] hover:bg-[#c5a059]/20 font-cinzel text-xs font-bold tracking-wider flex items-center gap-2 transition-all shadow-md"
          >
            <FileSpreadsheet className="w-4 h-4 text-[#ffd700]" />
            <span>IMPORT CSV / EXCEL</span>
          </button>
          <button
            onClick={handleOpenAddModal}
            className="btn-ww-primary !py-2.5 !px-4 text-xs font-cinzel font-bold tracking-wider rounded-lg flex items-center gap-2 shadow-[0_0_20px_rgba(255,215,0,0.35)]"
          >
            <Plus className="w-4 h-4 text-slate-900" />
            <span>ADD PARTICIPANT</span>
          </button>
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="p-4 rounded-xl bg-[#0c0e15] border border-[#c5a059]/30 space-y-1">
          <span className="font-cinzel text-xs text-[#e7ca7a] font-bold">Total Enrolled Teams</span>
          <div className="text-3xl font-extrabold text-[#ffd700] font-mono">{totalCount}</div>
          <span className="text-[11px] text-[#c5a059]">Active Registered Squads</span>
        </div>

        <div className="p-4 rounded-xl bg-[#0c0e15] border border-[#c5a059]/30 space-y-1">
          <span className="font-cinzel text-xs text-[#e7ca7a] font-bold">Approved Teams</span>
          <div className="text-3xl font-extrabold text-emerald-400 font-mono">
            {teamSummaries.filter((t) => t.status === "approved").length}
          </div>
          <span className="text-[11px] text-slate-400">Ready for Arena Hall</span>
        </div>

        <div className="p-4 rounded-xl bg-[#0c0e15] border border-[#c5a059]/30 space-y-1">
          <span className="font-cinzel text-xs text-[#e7ca7a] font-bold">Configured Team Size</span>
          <div className="text-3xl font-extrabold text-cyan-400 font-mono">
            {requiredMembersCount}
          </div>
          <span className="text-[11px] text-slate-400">Members per Squad</span>
        </div>

        <div className="p-4 rounded-xl bg-[#0c0e15] border border-[#c5a059]/30 space-y-1">
          <span className="font-cinzel text-xs text-[#e7ca7a] font-bold">Login Password Rule</span>
          <div className="text-sm font-extrabold text-amber-300 font-mono pt-1">
            LEADER REGISTRATION NO
          </div>
          <span className="text-[11px] text-slate-400">Candidate Auth Token</span>
        </div>
      </div>

      {/* TEAM ID SELECTOR BAR (Select team to fetch only its data) */}
      <div className="p-5 rounded-2xl bg-[#0c0e15] border border-[#ffd700]/50 shadow-xl space-y-3">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Shield className="w-5 h-5 text-[#ffd700]" />
            <label className="font-cinzel text-sm font-bold text-[#ffd700] tracking-wider uppercase">
              SELECT TEAM ID TO VIEW PARTICIPANT DETAILS
            </label>
          </div>
          <span className="text-[11px] text-slate-400 font-sans">
            (On-demand live fetch: loads only selected team details)
          </span>
        </div>

        <div className="flex flex-col sm:flex-row items-center gap-3">
          <div className="relative flex-1 w-full">
            <select
              value={selectedTeamId}
              onChange={(e) => fetchSelectedTeam(e.target.value)}
              className="w-full bg-[#06070a] border border-[#c5a059]/50 rounded-xl px-4 py-3 text-xs sm:text-sm text-[#ffd700] font-cinzel font-bold focus:outline-none focus:border-[#ffd700] focus:ring-1 focus:ring-[#ffd700]"
            >
              <option value="">-- Choose Team ID from Registry ({teamSummaries.length} Teams) --</option>
              {teamSummaries.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.id} — {t.teamName} [{t.collegeName}] • ({t.status.toUpperCase()})
                </option>
              ))}
            </select>
          </div>

          <button
            onClick={() => fetchSelectedTeam(selectedTeamId)}
            disabled={!selectedTeamId || isLoadingDetails}
            className="w-full sm:w-auto px-5 py-3 rounded-xl bg-[#121624] border border-[#c5a059]/50 text-[#ffd700] hover:bg-[#c5a059]/20 font-cinzel text-xs font-bold tracking-wider transition-colors shrink-0 flex items-center justify-center gap-2"
          >
            {isLoadingDetails ? (
              <Loader2 className="w-4 h-4 animate-spin text-[#ffd700]" />
            ) : (
              <Eye className="w-4 h-4 text-[#ffd700]" />
            )}
            <span>REFRESH DETAILS</span>
          </button>
        </div>
      </div>

      {/* SELECTED TEAM PARTICIPANTS VIEW */}
      {isLoadingDetails ? (
        <div className="p-12 rounded-2xl bg-[#0c0e15] border border-[#c5a059]/30 text-center space-y-3">
          <Loader2 className="w-8 h-8 animate-spin text-[#ffd700] mx-auto" />
          <p className="font-cinzel text-xs tracking-widest text-[#ffd700]">
            FETCHING PARTICIPANT DETAILS FOR {selectedTeamId}...
          </p>
        </div>
      ) : selectedTeam ? (
        <div className="p-6 rounded-2xl bg-[#0c0e15] border border-[#c5a059]/40 space-y-6 shadow-2xl">
          {/* Team Banner */}
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 border-b border-[#c5a059]/30 pb-5">
            <div className="space-y-1">
              <div className="flex items-center gap-3">
                <span className="text-xl sm:text-2xl font-cinzel font-extrabold text-[#ffd700]">
                  {selectedTeam.teamName}
                </span>
                <span className="font-mono text-sm px-2.5 py-0.5 rounded-lg bg-[#ffd700]/15 border border-[#ffd700]/40 text-[#ffd700] font-bold">
                  {selectedTeam.id}
                </span>
                <span
                  className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold border uppercase font-cinzel ${
                    selectedTeam.status === "approved"
                      ? "bg-emerald-500/15 text-emerald-400 border-emerald-500/40"
                      : selectedTeam.status === "rejected"
                      ? "bg-rose-500/15 text-rose-400 border-rose-500/40"
                      : "bg-amber-500/15 text-amber-400 border-amber-500/40"
                  }`}
                >
                  {selectedTeam.status}
                </span>
              </div>

              <div className="text-xs text-slate-300 font-sans flex flex-wrap items-center gap-3 pt-1">
                <span className="flex items-center gap-1.5 text-slate-200">
                  <Building className="w-3.5 h-3.5 text-[#c5a059]" />
                  {selectedTeam.collegeName}
                </span>
                <span className="text-slate-500">•</span>
                <span className="flex items-center gap-1.5 text-amber-200">
                  <GraduationCap className="w-3.5 h-3.5 text-[#c5a059]" />
                  {selectedTeam.department}
                </span>
              </div>
            </div>

            {/* Actions for this team */}
            <div className="flex flex-wrap items-center gap-2">
              {selectedTeam.status !== "approved" && (
                <button
                  onClick={() => handleStatusChange(selectedTeam.id, "approve")}
                  className="px-3.5 py-1.5 rounded-lg bg-emerald-600/20 text-emerald-400 border border-emerald-600/40 hover:bg-emerald-600/30 text-xs font-cinzel font-bold flex items-center gap-1.5"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" /> Approve
                </button>
              )}
              {selectedTeam.status !== "rejected" && (
                <button
                  onClick={() => handleStatusChange(selectedTeam.id, "reject")}
                  className="px-3.5 py-1.5 rounded-lg bg-rose-600/20 text-rose-400 border border-rose-600/40 hover:bg-rose-600/30 text-xs font-cinzel font-bold flex items-center gap-1.5"
                >
                  <XCircle className="w-3.5 h-3.5" /> Reject
                </button>
              )}
              <button
                onClick={() => handleDeleteTeam(selectedTeam.id)}
                className="px-3.5 py-1.5 rounded-lg bg-rose-950/40 text-rose-400 border border-rose-800/60 hover:bg-rose-900/40 text-xs font-cinzel font-bold flex items-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" /> Delete Team
              </button>
            </div>
          </div>

          {/* Members Credentials Breakdown */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-cinzel font-bold text-[#ffd700] tracking-wider uppercase flex items-center gap-2">
                <Users className="w-4 h-4 text-[#ffd700]" />
                Participant Credentials &amp; Member Roster ({selectedTeam.members?.length || 0} Members)
              </h3>
              <span className="text-[11px] text-amber-300 font-sans">
                ⭐ Team Leader Registration Number is the candidate login password.
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {selectedTeam.members?.map((member: Participant, idx: number) => {
                const isLeader = member.isLeader || idx === 0;
                return (
                  <div
                    key={member.id || idx}
                    className={`p-5 rounded-2xl bg-[#06070a] border relative overflow-hidden space-y-3 transition-all ${
                      isLeader
                        ? "border-[#ffd700]/70 shadow-[0_0_20px_rgba(255,215,0,0.15)]"
                        : "border-[#c5a059]/30"
                    }`}
                  >
                    {/* Header badge */}
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-cinzel font-bold text-[#c5a059]">
                        MEMBER #{idx + 1}
                      </span>
                      {isLeader && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/40 text-[10px] font-cinzel font-bold">
                          <Crown className="w-3 h-3 text-amber-400" />
                          TEAM LEADER
                        </span>
                      )}
                    </div>

                    {/* Member Details */}
                    <div className="space-y-2 pt-1">
                      <div>
                        <span className="text-[10px] font-cinzel text-slate-400 uppercase tracking-wider block">
                          Full Name
                        </span>
                        <span className="text-sm font-bold text-white block">
                          {member.name}
                        </span>
                      </div>

                      <div className="p-2.5 rounded-lg bg-[#0c0e15] border border-[#c5a059]/30 space-y-1">
                        <span className="text-[10px] font-cinzel text-[#ffd700] uppercase tracking-wider flex items-center gap-1 font-bold">
                          <KeyRound className="w-3 h-3 text-[#ffd700]" />
                          Roll No / Register Number {isLeader && "(Login Password)"}
                        </span>
                        <div className="font-mono text-sm font-bold text-amber-300 tracking-wider">
                          {member.registerNumber}
                        </div>
                      </div>

                      <div>
                        <span className="text-[10px] font-cinzel text-slate-400 uppercase tracking-wider block">
                          Email Address
                        </span>
                        <span className="text-xs text-slate-300 font-sans flex items-center gap-1.5 truncate">
                          <Mail className="w-3 h-3 text-[#c5a059] shrink-0" />
                          {member.email || "—"}
                        </span>
                      </div>

                      <div>
                        <span className="text-[10px] font-cinzel text-slate-400 uppercase tracking-wider block">
                          Mobile Number
                        </span>
                        <span className="text-xs text-slate-300 font-sans flex items-center gap-1.5">
                          <Phone className="w-3 h-3 text-[#c5a059] shrink-0" />
                          {member.mobile || "—"}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      ) : (
        <div className="p-12 rounded-2xl bg-[#0c0e15] border border-[#c5a059]/30 text-center space-y-3">
          <Users className="w-10 h-10 text-[#c5a059]/50 mx-auto" />
          <h3 className="font-cinzel text-base font-bold text-[#ffd700]">No Team Selected</h3>
          <p className="text-xs text-slate-400 font-sans max-w-md mx-auto">
            Choose a Team ID from the dropdown selector above to inspect candidate credentials, or click &quot;ADD PARTICIPANT&quot; to enroll a new squad.
          </p>
        </div>
      )}

      {/* ======================================================== */}
      {/* MODAL: ADD PARTICIPANT TEAM (ADMIN SIDE)                  */}
      {/* ======================================================== */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
          <div className="max-w-3xl w-full bg-[#0c0e15] border-2 border-[#ffd700]/60 rounded-2xl p-6 sm:p-8 shadow-[0_25px_60px_rgba(0,0,0,0.95)] space-y-6 my-8 max-h-[90vh] overflow-y-auto">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-[#c5a059]/30 pb-4">
              <div>
                <div className="ww-category-badge">ADMINISTRATIVE ENROLMENT</div>
                <h3 className="text-xl font-cinzel font-bold text-[#ffd700] flex items-center gap-2">
                  <Plus className="w-5 h-5 text-[#ffd700]" />
                  <span>Add Participant Squad</span>
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsAddModalOpen(false)}
                className="text-slate-400 hover:text-white p-1 rounded-lg text-lg"
              >
                ✕
              </button>
            </div>

            {addError && (
              <div className="p-3.5 rounded-xl bg-rose-950/80 border border-rose-800 text-rose-300 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{addError}</span>
              </div>
            )}

            <form onSubmit={handleCreateTeamSubmit} className="space-y-6">
              {/* Part 1: Team & Collegiate Information */}
              <div className="space-y-4 p-4 rounded-xl bg-[#06070a] border border-[#c5a059]/30">
                <h4 className="font-cinzel text-xs font-bold text-[#ffd700] uppercase tracking-wider flex items-center gap-2">
                  <Building className="w-4 h-4 text-[#ffd700]" />
                  1. Team &amp; Institution Details
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-cinzel font-semibold text-slate-300 mb-1">
                      Team Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={newTeamName}
                      onChange={(e) => setNewTeamName(e.target.value)}
                      placeholder="e.g. Code Wizards"
                      className="w-full px-3 py-2 rounded-lg bg-[#0c0e15] border border-[#c5a059]/40 text-[#ffd700] font-cinzel font-bold text-xs focus:outline-none focus:border-[#ffd700]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-cinzel font-semibold text-slate-300 mb-1 flex items-center justify-between">
                      <span>Team ID</span>
                      <span className="text-[10px] text-emerald-400 font-mono font-bold flex items-center gap-1">
                        <Sparkles className="w-3 h-3 text-[#ffd700]" /> AUTO-GENERATED
                      </span>
                    </label>
                    <input
                      type="text"
                      readOnly
                      disabled
                      value={autoTeamId}
                      className="w-full px-3 py-2 rounded-lg bg-[#06070a] border border-[#c5a059]/40 text-[#ffd700] font-mono text-xs font-bold uppercase cursor-not-allowed select-none shadow-inner tracking-wider"
                      title="Team ID is automatically assigned by the system"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-xs font-cinzel font-semibold text-slate-300 mb-1">
                      College / Institution Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={newCollegeName}
                      onChange={(e) => setNewCollegeName(e.target.value)}
                      placeholder="e.g. Ayya Nadar Janaki Ammal College (Autonomous)"
                      className="w-full px-3 py-2 rounded-lg bg-[#0c0e15] border border-[#c5a059]/40 text-slate-200 font-sans text-xs focus:outline-none focus:border-[#ffd700]"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-xs font-cinzel font-semibold text-slate-300 mb-1">
                      Department Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={newDepartment}
                      onChange={(e) => setNewDepartment(e.target.value)}
                      placeholder="e.g. Department of Computer Applications (UG and PG)"
                      className="w-full px-3 py-2 rounded-lg bg-[#0c0e15] border border-[#c5a059]/40 text-slate-200 font-sans text-xs focus:outline-none focus:border-[#ffd700]"
                    />
                  </div>
                </div>
              </div>

              {/* Part 2: Dynamic Member Forms (Fetched from Team Config) */}
              <div className="space-y-4 p-4 rounded-xl bg-[#06070a] border border-[#c5a059]/30">
                <div className="flex items-center justify-between">
                  <h4 className="font-cinzel text-xs font-bold text-[#ffd700] uppercase tracking-wider flex items-center gap-2">
                    <Users className="w-4 h-4 text-[#ffd700]" />
                    2. Member Roster ({membersForm.length} Members Required by Config)
                  </h4>
                  <span className="text-[11px] font-sans text-amber-300">
                    Leader Registration No will be the team password.
                  </span>
                </div>

                <div className="space-y-4">
                  {membersForm.map((member, idx) => {
                    const isLeader = idx === 0;
                    return (
                      <div
                        key={idx}
                        className={`p-4 rounded-xl bg-[#0c0e15] border space-y-3 ${
                          isLeader ? "border-[#ffd700]/60" : "border-[#c5a059]/30"
                        }`}
                      >
                        <div className="flex items-center justify-between border-b border-[#c5a059]/20 pb-2">
                          <span className="font-cinzel font-bold text-xs text-[#ffd700] flex items-center gap-2">
                            {isLeader && <Crown className="w-3.5 h-3.5 text-amber-400" />}
                            Member #{idx + 1} {isLeader && "(Designated Team Leader)"}
                          </span>
                          {isLeader && (
                            <span className="text-[10px] font-cinzel text-amber-400 bg-amber-400/10 px-2 py-0.5 rounded border border-amber-400/30">
                              PASSWORD HOLDER
                            </span>
                          )}
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label className="block text-[11px] font-cinzel text-slate-300 mb-1">
                              Student Name *
                            </label>
                            <input
                              type="text"
                              required
                              value={member.name}
                              onChange={(e) => updateMemberField(idx, "name", e.target.value)}
                              placeholder="e.g. John Doe"
                              className="w-full px-3 py-2 rounded-lg bg-[#06070a] border border-[#c5a059]/40 text-white font-sans text-xs focus:outline-none focus:border-[#ffd700]"
                            />
                          </div>

                          <div>
                            <label className="block text-[11px] font-cinzel text-[#ffd700] mb-1 font-bold">
                              Roll No / Register Number * {isLeader && "(LOGIN PASSWORD)"}
                            </label>
                            <input
                              type="text"
                              required
                              value={member.registerNumber}
                              onChange={(e) =>
                                updateMemberField(idx, "registerNumber", e.target.value.toUpperCase())
                              }
                              placeholder="e.g. 24MCA001"
                              className="w-full px-3 py-2 rounded-lg bg-[#06070a] border border-[#ffd700]/60 text-amber-300 font-mono text-xs uppercase focus:outline-none focus:ring-1 focus:ring-[#ffd700]"
                            />
                          </div>

                          <div>
                            <label className="block text-[11px] font-cinzel text-slate-300 mb-1">
                              Email Address
                            </label>
                            <input
                              type="email"
                              value={member.email}
                              onChange={(e) => updateMemberField(idx, "email", e.target.value)}
                              placeholder="student@college.edu"
                              className="w-full px-3 py-2 rounded-lg bg-[#06070a] border border-[#c5a059]/40 text-slate-200 font-sans text-xs focus:outline-none focus:border-[#ffd700]"
                            />
                          </div>

                          <div>
                            <label className="block text-[11px] font-cinzel text-slate-300 mb-1">
                              Mobile Number
                            </label>
                            <input
                              type="tel"
                              value={member.mobile}
                              onChange={(e) => updateMemberField(idx, "mobile", e.target.value)}
                              placeholder="+91 98765 43210"
                              className="w-full px-3 py-2 rounded-lg bg-[#06070a] border border-[#c5a059]/40 text-slate-200 font-sans text-xs focus:outline-none focus:border-[#ffd700]"
                            />
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Submit Buttons */}
              <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#c5a059]/30">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsAddModalOpen(false)}
                  disabled={isSubmitting}
                >
                  Cancel
                </Button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="btn-ww-primary !py-2.5 !px-6 text-xs font-cinzel font-bold tracking-wider rounded-lg flex items-center gap-2 shadow-[0_0_20px_rgba(255,215,0,0.4)]"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Saving Squad...</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-4 h-4" />
                      <span>SAVE &amp; REGISTER TEAM</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* MODAL 2: BULK IMPORT CSV / EXCEL */}
      {isImportModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-fadeIn">
          <div className="relative w-full max-w-3xl rounded-2xl bg-[#0c0e15] border border-[#ffd700]/50 shadow-[0_0_50px_rgba(255,215,0,0.25)] p-6 sm:p-7 space-y-6 max-h-[90vh] overflow-y-auto">
            {/* Header */}
            <div className="flex items-center justify-between border-b border-[#c5a059]/30 pb-3">
              <div className="flex items-center gap-2.5">
                <FileSpreadsheet className="w-5 h-5 text-[#ffd700]" />
                <h2 className="font-cinzel text-base sm:text-lg font-bold text-[#ffd700] tracking-wider uppercase">
                  Bulk Import Teams via CSV / Excel
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setIsImportModalOpen(false)}
                className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-white/10"
              >
                <XCircle className="w-5 h-5" />
              </button>
            </div>

            {/* Template Download & Instructions */}
            <div className="p-4 rounded-xl bg-[#121624] border border-[#c5a059]/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1">
                <p className="text-xs font-cinzel font-bold text-[#ffd700]">
                  Need the spreadsheet format?
                </p>
                <p className="text-[11px] text-slate-300 font-sans">
                  Download our pre-configured CSV template containing team details and member columns.
                </p>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleDownloadTemplate}
                className="shrink-0"
              >
                <Download className="w-3.5 h-3.5 mr-1.5" /> Download Template
              </Button>
            </div>

            {/* File Dropzone */}
            <div className="border-2 border-dashed border-[#c5a059]/50 hover:border-[#ffd700] rounded-xl p-6 text-center space-y-3 bg-[#06070a]/60 transition-colors">
              <UploadCloud className="w-10 h-10 text-[#ffd700] mx-auto animate-bounce" />
              <div className="space-y-1">
                <p className="text-xs font-cinzel font-bold text-slate-200">
                  Select CSV or Excel (.xlsx, .xls) file
                </p>
                <p className="text-[11px] text-slate-400">
                  Drag and drop or browse from your computer
                </p>
              </div>
              <label className="inline-block cursor-pointer px-4 py-2 rounded-lg bg-[#1a2035] border border-[#c5a059]/50 text-[#ffd700] hover:bg-[#c5a059]/20 font-cinzel text-xs font-bold tracking-wider transition-all">
                <span>Browse File</span>
                <input
                  type="file"
                  accept=".csv, application/vnd.openxmlformats-officedocument.spreadsheetml.sheet, application/vnd.ms-excel"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>
              {rawFileName && (
                <p className="text-xs font-mono text-emerald-400 font-bold pt-1">
                  Selected: {rawFileName}
                </p>
              )}
            </div>

            {/* Error Banner */}
            {importError && (
              <div className="p-3.5 rounded-lg bg-rose-950/70 border border-rose-500/60 text-rose-200 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
                <span>{importError}</span>
              </div>
            )}

            {/* Parsed Preview Table */}
            {parsedTeamsPreview.length > 0 && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-cinzel text-xs font-bold text-[#ffd700] uppercase tracking-wider">
                    Ready to Import: {parsedTeamsPreview.length} Squads Found
                  </span>
                  <span className="text-[10px] text-emerald-400 font-mono font-bold">
                    ✓ IDs Will Be Auto-Generated Sequentially
                  </span>
                </div>

                <div className="max-h-56 overflow-y-auto rounded-xl border border-[#c5a059]/30 bg-[#06070a]">
                  <table className="w-full text-left text-xs font-sans">
                    <thead className="bg-[#121624] text-[#ffd700] font-cinzel text-[11px] uppercase border-b border-[#c5a059]/30 sticky top-0">
                      <tr>
                        <th className="p-2.5">#</th>
                        <th className="p-2.5">Team Name</th>
                        <th className="p-2.5">College</th>
                        <th className="p-2.5">Members</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800 text-slate-300">
                      {parsedTeamsPreview.map((t, idx) => (
                        <tr key={idx} className="hover:bg-white/5 font-mono text-[11px]">
                          <td className="p-2.5 text-[#e7ca7a] font-bold">{idx + 1}</td>
                          <td className="p-2.5 text-white font-bold">{t.teamName}</td>
                          <td className="p-2.5 text-slate-400 truncate max-w-[200px]">{t.collegeName}</td>
                          <td className="p-2.5 text-emerald-300">
                            {t.members.length > 0
                              ? t.members.map((m) => `${m.name} (${m.registerNumber})`).join(", ")
                              : "No members parsed"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Modal Actions */}
            <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#c5a059]/30">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsImportModalOpen(false)}
                disabled={isImporting}
              >
                Cancel
              </Button>
              <button
                type="button"
                onClick={handleConfirmBulkImport}
                disabled={isImporting || parsedTeamsPreview.length === 0}
                className={`btn-ww-primary !py-2.5 !px-6 text-xs font-cinzel font-bold tracking-wider rounded-lg flex items-center gap-2 shadow-[0_0_20px_rgba(255,215,0,0.4)] ${
                  parsedTeamsPreview.length === 0 ? "opacity-50 cursor-not-allowed" : ""
                }`}
              >
                {isImporting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Importing Squads...</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-4 h-4" />
                    <span>CONFIRM &amp; IMPORT ({parsedTeamsPreview.length}) TEAMS</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
