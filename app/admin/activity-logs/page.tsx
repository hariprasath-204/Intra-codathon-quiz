"use client";

import React, { useEffect, useState } from "react";
import {
  History,
  Search,
  Filter,
  Download,
  Shield,
  Clock,
  Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { AuditLog } from "@/types";

export default function ActivityLogsPage() {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState<string>("");

  useEffect(() => {
    fetch("/api/admin/audit")
      .then((r) => r.json())
      .then((data) => {
        if (data.success && data.logs) {
          setLogs(data.logs);
        }
      })
      .finally(() => setIsLoading(false));
  }, []);

  const exportAuditCSV = () => {
    const headers = "Log ID,Timestamp,Admin ID,Admin Name,Module,Action,Reason\n";
    const rows = logs
      .map(
        (l) =>
          `"${l.id}","${new Date(l.timestamp).toISOString()}","${l.adminId}","${l.adminName}","${l.module}","${l.action}","${l.reason || ""}"`
      )
      .join("\n");
    const blob = new Blob([headers + rows], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `quiz_audit_logs_${Date.now()}.csv`;
    a.click();
  };

  const filteredLogs = logs.filter(
    (l) =>
      l.action.toLowerCase().includes(searchQuery.toLowerCase()) ||
      l.module.toLowerCase().includes(searchQuery.toLowerCase()) ||
      l.adminName.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <Loader2 className="w-8 h-8 animate-spin text-cyan-400" />
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-white">Administrative Activity Audit Logs</h1>
          <p className="text-xs text-slate-400">
            Immutable trace of all configuration updates, event lifecycle transitions, and security overrides.
          </p>
        </div>

        <Button variant="outline" size="sm" onClick={exportAuditCSV}>
          <Download className="w-3.5 h-3.5 mr-1" /> Export Audit CSV
        </Button>
      </div>

      {/* Search */}
      <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 flex items-center gap-3">
        <Search className="w-4 h-4 text-slate-500" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search audit trail by administrator, module, or action..."
          className="w-full bg-navy-950 px-3 py-1.5 rounded-lg border border-slate-700 text-xs text-white focus:outline-none focus:border-cyan-500"
        />
      </div>

      {/* Logs Table */}
      <div className="rounded-xl border border-slate-800 bg-slate-900 overflow-hidden shadow-xl">
        <table className="w-full text-left text-xs">
          <thead className="bg-navy-950 text-slate-400 uppercase tracking-wider font-semibold border-b border-slate-800">
            <tr>
              <th className="p-3.5">Timestamp</th>
              <th className="p-3.5">Administrator</th>
              <th className="p-3.5">Module</th>
              <th className="p-3.5">Action Executed</th>
              <th className="p-3.5">Context / Reason</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800 text-slate-200">
            {filteredLogs.length === 0 ? (
              <tr>
                <td colSpan={5} className="p-8 text-center text-slate-500">
                  No matching administrative activity logs recorded.
                </td>
              </tr>
            ) : (
              filteredLogs.map((log) => (
                <tr key={log.id} className="hover:bg-slate-800/40 transition-colors">
                  <td className="p-3.5 font-mono text-[11px] text-slate-400">
                    {new Date(log.timestamp).toLocaleTimeString()} • {new Date(log.timestamp).toLocaleDateString()}
                  </td>
                  <td className="p-3.5">
                    <span className="font-bold text-white block">{log.adminName}</span>
                    <span className="text-[10px] text-slate-500 font-mono">{log.adminId}</span>
                  </td>
                  <td className="p-3.5 font-mono text-cyan-400 font-semibold">
                    {log.module}
                  </td>
                  <td className="p-3.5 font-medium text-slate-100">
                    {log.action}
                  </td>
                  <td className="p-3.5 text-slate-400 text-[11px]">
                    {log.reason || "—"}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
