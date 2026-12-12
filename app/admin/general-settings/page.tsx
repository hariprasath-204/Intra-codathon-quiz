"use client";

import React, { useEffect, useState } from "react";
import {
  Save,
  CheckCircle2,
  Loader2,
  Plus,
  Trash2,
  ShieldCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { modalAlert } from "@/components/ui/modal-popup";
import { GeneralSettings, RuleSectionItem } from "@/types";
import { DEFAULT_RULE_SECTIONS } from "@/lib/db-store";

const defaultGeneralSettings: GeneralSettings = {
  eventName: "ONE DAY INTRACODATHON 2k26",
  institutionName: "Ayya Nadar Janaki Ammal College (Autonomous)",
  departmentName: "Department of Computer Applications (MCA)",
  location: "Sivakasi - 626124, Tamil Nadu, India",
  contactEmail: "mca.quiz@anjac.ac.in",
  contactPhone: "+91 98421 55678",
  convenorName: "Dr. P. Murugesan, Head & Associate Professor",
  footerText: "© 2026 Department of Computer Applications, ANJAC. All rights reserved.",
  timezone: "Asia/Kolkata (IST)",
  rulesSections: DEFAULT_RULE_SECTIONS,
};

export default function GeneralSettingsPage() {
  const [settings, setSettings] = useState<GeneralSettings>(defaultGeneralSettings);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [saveSuccess, setSaveSuccess] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/config")
      .then((r) => r.json())
      .then((data) => {
        if (data.success && data.config?.general) {
          setSettings({
            ...defaultGeneralSettings,
            ...data.config.general,
            rulesSections:
              data.config.general.rulesSections && data.config.general.rulesSections.length > 0
                ? data.config.general.rulesSections
                : DEFAULT_RULE_SECTIONS,
          });
        }
      })
      .catch((e) => console.error("Failed to load general settings:", e))
      .finally(() => setIsLoading(false));
  }, []);

  const handleSave = async () => {
    setIsSaving(true);
    setSaveSuccess(null);
    try {
      const res = await fetch("/api/config", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          section: "general",
          data: settings,
          reason: "Administrator updated contest rules and examination protocols",
        }),
      });
      const data = await res.json();
      if (data.success) {
        setSaveSuccess("Official Contest Rules & Protocols successfully saved and broadcast live to participants!");
        setTimeout(() => setSaveSuccess(null), 4000);
      } else {
        modalAlert(data.error || "Failed to update configuration.", "Save Failed", "error");
      }
    } catch (e: any) {
      modalAlert(e.message || "Network error saving settings.", "Error", "error");
    } finally {
      setIsSaving(false);
    }
  };

  const updateSectionTitle = (secIdx: number, val: string) => {
    const list = [...(settings.rulesSections || DEFAULT_RULE_SECTIONS)];
    if (list[secIdx]) {
      list[secIdx] = { ...list[secIdx], title: val };
      setSettings({ ...settings, rulesSections: list });
    }
  };

  const updateSectionPoint = (secIdx: number, pIdx: number, val: string) => {
    const list = [...(settings.rulesSections || DEFAULT_RULE_SECTIONS)];
    if (list[secIdx]) {
      const points = [...list[secIdx].points];
      points[pIdx] = val;
      list[secIdx] = { ...list[secIdx], points };
      setSettings({ ...settings, rulesSections: list });
    }
  };

  const addSectionPoint = (secIdx: number) => {
    const list = [...(settings.rulesSections || DEFAULT_RULE_SECTIONS)];
    if (list[secIdx]) {
      const points = [...list[secIdx].points, "New rule specification point."];
      list[secIdx] = { ...list[secIdx], points };
      setSettings({ ...settings, rulesSections: list });
    }
  };

  const removeSectionPoint = (secIdx: number, pIdx: number) => {
    const list = [...(settings.rulesSections || DEFAULT_RULE_SECTIONS)];
    if (list[secIdx]) {
      const points = list[secIdx].points.filter((_, idx) => idx !== pIdx);
      list[secIdx] = { ...list[secIdx], points };
      setSettings({ ...settings, rulesSections: list });
    }
  };

  const addSection = () => {
    const list = [...(settings.rulesSections || DEFAULT_RULE_SECTIONS)];
    const newId = list.length + 1;
    list.push({
      id: newId,
      title: `${newId}. New Rule Category`,
      points: ["First rule specification point for this section."],
    });
    setSettings({ ...settings, rulesSections: list });
  };

  const removeSection = (secIdx: number) => {
    const list = [...(settings.rulesSections || DEFAULT_RULE_SECTIONS)].filter((_, idx) => idx !== secIdx);
    setSettings({ ...settings, rulesSections: list });
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <Loader2 className="w-8 h-8 animate-spin text-[#ffd700]" />
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-6xl mx-auto pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-[#c5a059]/30 pb-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#ffd700] font-cinzel tracking-wider flex items-center gap-2.5">
            <ShieldCheck className="w-6 h-6 text-[#ffd700]" />
            <span>Official Contest Rules &amp; Protocols</span>
          </h1>
          <p className="text-xs text-slate-300 font-sans mt-1">
            Configure dynamic rules and instructions stored in Firebase Firestore and displayed live to participants.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Button
            variant="cyan"
            size="sm"
            onClick={handleSave}
            disabled={isSaving}
            className="!bg-[#ffd700] hover:!bg-[#e6c200] !text-[#06070a] font-cinzel font-bold shadow-[0_0_20px_rgba(255,215,0,0.4)] px-5 py-2.5"
          >
            {isSaving ? (
              <Loader2 className="w-4 h-4 mr-1.5 animate-spin" />
            ) : (
              <Save className="w-4 h-4 mr-1.5" />
            )}
            <span>SAVE SETTINGS</span>
          </Button>
        </div>
      </div>

      {saveSuccess && (
        <div className="p-4 rounded-xl bg-emerald-950/70 border border-emerald-500/60 text-emerald-200 text-xs flex items-center gap-2.5 animate-fadeIn">
          <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
          <span className="font-sans font-medium">{saveSuccess}</span>
        </div>
      )}

      {/* Official Contest Rules (Dynamic Sections in Firebase Firestore) */}
      <div className="p-6 rounded-2xl bg-[#0c0e15] border border-[#c5a059]/40 space-y-6 shadow-xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#c5a059]/30">
          <div>
            <h2 className="text-sm sm:text-base font-cinzel font-bold text-[#ffd700] uppercase tracking-wider flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#ffd700]" />
              <span>Official Contest Rules &amp; Protocols (Firebase Firestore)</span>
            </h2>
            <p className="text-[11px] text-slate-400 font-sans mt-0.5">
              Stored directly in Firebase Firestore (<code className="text-[#ffd700]">rules/contest_rules</code>). Dynamically displayed live on the participant rules &amp; instructions page (<code className="text-slate-300">/exam/instructions</code>).
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={addSection}
            className="text-xs !border-[#c5a059]/50 hover:!border-[#ffd700] self-start sm:self-auto font-cinzel font-bold text-[#ffd700]"
          >
            <Plus className="w-3.5 h-3.5 mr-1" /> Add Rule Section
          </Button>
        </div>

        <div className="space-y-4">
          {(settings.rulesSections || DEFAULT_RULE_SECTIONS).map((section, secIdx) => (
            <div
              key={section.id || secIdx}
              className="p-4 rounded-xl bg-[#06070a] border border-[#c5a059]/35 space-y-3 shadow-inner"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 flex-1">
                  <span className="px-2.5 py-1 rounded bg-[#ffd700]/10 border border-[#ffd700]/30 text-[#ffd700] font-cinzel font-bold text-xs shrink-0">
                    §{secIdx + 1}
                  </span>
                  <input
                    type="text"
                    value={section.title}
                    onChange={(e) => updateSectionTitle(secIdx, e.target.value)}
                    placeholder="Section Title (e.g. 1. Team Rules)"
                    className="flex-1 px-3 py-1.5 rounded-lg bg-[#0c0e15] border border-[#c5a059]/40 text-[#ffd700] font-cinzel font-bold text-xs focus:border-[#ffd700] focus:outline-none"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => removeSection(secIdx)}
                  title="Delete Entire Section"
                  className="p-1.5 rounded-lg text-rose-400 hover:bg-rose-950/40 hover:text-rose-300 transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              {/* Points under this section */}
              <div className="space-y-2 pl-4 sm:pl-6 border-l-2 border-[#c5a059]/20 mt-2">
                {section.points.map((point, pIdx) => (
                  <div key={pIdx} className="flex items-start gap-2">
                    <span className="text-[#c5a059] text-xs mt-2 shrink-0 font-mono">
                      {secIdx + 1}.{pIdx + 1}
                    </span>
                    <textarea
                      rows={2}
                      value={point}
                      onChange={(e) => updateSectionPoint(secIdx, pIdx, e.target.value)}
                      className="flex-1 px-3 py-1.5 rounded-lg bg-[#0c0e15] border border-[#c5a059]/30 text-slate-200 font-sans text-xs focus:border-[#ffd700] focus:outline-none leading-relaxed"
                      placeholder="Specific rule requirement..."
                    />
                    <button
                      type="button"
                      onClick={() => removeSectionPoint(secIdx, pIdx)}
                      title="Remove Point"
                      className="p-1.5 mt-1 rounded-lg text-rose-400 hover:bg-rose-950/40 hover:text-rose-300 transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}

                <div className="pt-1">
                  <button
                    type="button"
                    onClick={() => addSectionPoint(secIdx)}
                    className="inline-flex items-center gap-1.5 text-xs text-[#c5a059] hover:text-[#ffd700] font-cinzel transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Point to {section.title.split(".")[1]?.trim() || `Section ${secIdx + 1}`}
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Bottom Save Button */}
        <div className="pt-4 border-t border-[#c5a059]/30 flex justify-end">
          <Button
            variant="cyan"
            size="md"
            onClick={handleSave}
            disabled={isSaving}
            className="!bg-[#ffd700] hover:!bg-[#e6c200] !text-[#06070a] font-cinzel font-bold shadow-[0_0_20px_rgba(255,215,0,0.4)] px-6 py-2.5"
          >
            {isSaving ? (
              <Loader2 className="w-4 h-4 mr-1.5 animate-spin" />
            ) : (
              <Save className="w-4 h-4 mr-1.5" />
            )}
            <span>SAVE SETTINGS</span>
          </Button>
        </div>
      </div>
    </div>
  );
}
