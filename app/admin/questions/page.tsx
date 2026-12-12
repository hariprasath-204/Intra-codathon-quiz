"use client";

import React, { useState, useEffect, useMemo, useRef } from "react";
import Image from "next/image";
import { quizConfig } from "@/config/quiz-config";
import {
  loadQuizData,
  fetchQuizDataFromDB,
  saveQuizData,
  resetToSampleData,
  uploadImageToCloudinary,
} from "@/lib/quiz-store";
import {
  QuizRound,
  QuizQuestion,
  QuizRoundType,
  MatchPair,
} from "@/lib/quiz-types";
import {
  HelpCircle,
  Plus,
  Trash2,
  Edit3,
  Download,
  Upload,
  RotateCcw,
  CheckCircle2,
  CheckCircle,
  AlertTriangle,
  X,
  Image as ImageIcon,
  Loader2,
  Database,
  Filter,
  Sparkles,
  Check,
  Layers,
  Grid,
  Key,
  ArrowRight,
  Shuffle,
  UploadCloud,
  FileQuestion,
  ListOrdered,
} from "lucide-react";

export default function QuestionsSettingPage() {
  const [rounds, setRounds] = useState<QuizRound[]>([]);
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Filters & Modal
  const [selectedRoundFilter, setSelectedRoundFilter] = useState<string>("all");
  const [questionModalOpen, setQuestionModalOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [confirmResetModal, setConfirmResetModal] = useState(false);

  // Form State
  const [formId, setFormId] = useState<string>("");
  const [formRoundId, setFormRoundId] = useState<string>("round-1");
  const [formQuestionText, setFormQuestionText] = useState<string>("");

  // MCQ
  const [formMcqOptions, setFormMcqOptions] = useState<string[]>(["", "", "", ""]);
  const [formMcqCorrect, setFormMcqCorrect] = useState<number>(0);

  // Letter Hunt
  const [formLhAnswer, setFormLhAnswer] = useState<string>("");
  const [formLhExtra, setFormLhExtra] = useState<string>("");

  // Picture Link
  const [formPlImages, setFormPlImages] = useState<string[]>([]);
  const [formPlUrlInput, setFormPlUrlInput] = useState<string>("");
  const [formPlAnswer, setFormPlAnswer] = useState<string>("");
  const [formPlAlternates, setFormPlAlternates] = useState<string>("");
  const [isUploadingImage, setIsUploadingImage] = useState(false);

  // Match the Order
  const [formMatchInstruction, setFormMatchInstruction] = useState<string>("");
  const [formMatchPairs, setFormMatchPairs] = useState<MatchPair[]>([
    { id: "p1", question: "", answer: "" },
    { id: "p2", question: "", answer: "" },
    { id: "p3", question: "", answer: "" },
    { id: "p4", question: "", answer: "" },
  ]);

  const [formError, setFormError] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [showImportModal, setShowImportModal] = useState<boolean>(false);

  const importFileRef = useRef<HTMLInputElement>(null);

  const showToast = (type: "success" | "error", text: string) => {
    setToastMessage({ type, text });
    setTimeout(() => setToastMessage(null), 4000);
  };

  useEffect(() => {
    const data = loadQuizData();
    setRounds(data.rounds);
    setQuestions(data.questions);
    setIsLoading(false);

    // Fetch directly from DB and refresh
    fetchQuizDataFromDB().then((dbData) => {
      if (dbData && dbData.questions) {
        setRounds(dbData.rounds);
        setQuestions(dbData.questions);
      }
    });
  }, []);

  const currentFormRoundType = useMemo<QuizRoundType>(() => {
    const r = rounds.find((rnd) => rnd.id === formRoundId);
    return r ? r.type : "mcq";
  }, [rounds, formRoundId]);

  // Modal Openers
  const openAddModal = () => {
    setIsEditing(false);
    setFormId(`q-${Date.now()}`);
    setFormRoundId(selectedRoundFilter !== "all" ? selectedRoundFilter : "round-1");
    setFormQuestionText("");
    setFormMcqOptions(["", "", "", ""]);
    setFormMcqCorrect(0);
    setFormLhAnswer("");
    setFormLhExtra("");
    setFormPlImages([]);
    setFormPlUrlInput("");
    setFormPlAnswer("");
    setFormPlAlternates("");
    setFormMatchInstruction("Match the items on the left to their corresponding answers on the right.");
    setFormMatchPairs([
      { id: "p1", question: "", answer: "" },
      { id: "p2", question: "", answer: "" },
      { id: "p3", question: "", answer: "" },
      { id: "p4", question: "", answer: "" },
    ]);
    setFormError(null);
    setQuestionModalOpen(true);
  };

  const openEditModal = (q: QuizQuestion) => {
    setIsEditing(true);
    setFormId(q.id);
    setFormRoundId(q.roundId);
    setFormQuestionText(q.question);

    if (q.type === "mcq") {
      setFormMcqOptions(q.options && q.options.length === 4 ? [...q.options] : ["", "", "", ""]);
      setFormMcqCorrect(q.correctOption ?? 0);
    } else if (q.type === "letter-hunt") {
      setFormLhAnswer(q.answer || "");
      setFormLhExtra(q.extraLetters || "");
    } else if (q.type === "picture-link") {
      setFormPlImages(q.images ? [...q.images] : []);
      setFormPlUrlInput("");
      setFormPlAnswer(q.answer || "");
      setFormPlAlternates((q.alternateAnswers || []).join(", "));
    } else if (q.type === "match-order") {
      setFormMatchInstruction(q.instruction || "");
      setFormMatchPairs(
        q.pairs && q.pairs.length === 4
          ? q.pairs.map((p) => ({ ...p }))
          : [
              { id: "p1", question: "", answer: "" },
              { id: "p2", question: "", answer: "" },
              { id: "p3", question: "", answer: "" },
              { id: "p4", question: "", answer: "" },
            ]
      );
    }
    setFormError(null);
    setQuestionModalOpen(true);
  };

  // Picture Link Image Handling (Custom number of images supported)
  const handleImageFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    if (formPlImages.length >= 10) {
      setFormError("Maximum 10 images allowed for Picture Link.");
      return;
    }

    setIsUploadingImage(true);
    setFormError(null);

    try {
      const file = files[0];
      const uploadedUrl = await uploadImageToCloudinary(file);
      setFormPlImages((prev) => [...prev, uploadedUrl]);
    } catch (err: any) {
      setFormError(err.message || "Failed to upload image.");
    } finally {
      setIsUploadingImage(false);
      if (e.target) e.target.value = "";
    }
  };

  const handleAddImageUrl = () => {
    const url = formPlUrlInput.trim();
    if (!url) return;
    if (formPlImages.length >= 10) {
      setFormError("Maximum 10 images allowed for Picture Link.");
      return;
    }
    setFormPlImages((prev) => [...prev, url]);
    setFormPlUrlInput("");
    setFormError(null);
  };

  const handleRemoveImage = (index: number) => {
    setFormPlImages((prev) => prev.filter((_, idx) => idx !== index));
  };

  // Save Question
  const handleSaveQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!formQuestionText.trim()) {
      setFormError("Question text is required.");
      return;
    }

    const round = rounds.find((r) => r.id === formRoundId);
    const qType = round?.type || "mcq";

    let newQ: QuizQuestion = {
      id: formId || `q-${Date.now()}`,
      roundId: formRoundId,
      type: qType,
      question: formQuestionText.trim(),
    };

    if (qType === "mcq") {
      if (formMcqOptions.some((opt) => !opt.trim())) {
        setFormError("All 4 MCQ options must be entered.");
        return;
      }
      newQ.options = formMcqOptions.map((o) => o.trim());
      newQ.correctOption = formMcqCorrect;
    } else if (qType === "letter-hunt") {
      const cleanAns = formLhAnswer.trim().toUpperCase();
      if (!cleanAns) {
        setFormError("Answer is required.");
        return;
      }
      if (!/^[A-Z]+$/.test(cleanAns)) {
        setFormError("Answer must contain uppercase letters only (A-Z).");
        return;
      }
      const cleanExtra = formLhExtra.trim().toUpperCase();
      if (!cleanExtra) {
        setFormError("Extra noise letters are required.");
        return;
      }
      newQ.answer = cleanAns;
      newQ.extraLetters = cleanExtra;
    } else if (qType === "picture-link") {
      if (formPlImages.length < 1) {
        setFormError("Picture Link requires at least 1 image.");
        return;
      }
      const cleanAns = formPlAnswer.trim().toUpperCase();
      if (!cleanAns) {
        setFormError("Primary connecting answer is required.");
        return;
      }
      const alternates = formPlAlternates
        .split(",")
        .map((s) => s.trim().toUpperCase())
        .filter((s) => s.length > 0);

      newQ.images = formPlImages;
      newQ.answer = cleanAns;
      newQ.alternateAnswers = alternates;
    } else if (qType === "match-order") {
      const emptyPair = formMatchPairs.some(
        (p) => !p.question.trim() || !p.answer.trim()
      );
      if (emptyPair) {
        setFormError("All 4 question-answer pairs must be filled.");
        return;
      }
      newQ.instruction = formMatchInstruction.trim();
      newQ.pairs = formMatchPairs.map((p) => ({
        id: p.id,
        question: p.question.trim(),
        answer: p.answer.trim(),
      }));
    }

    let updated: QuizQuestion[];
    if (isEditing) {
      updated = questions.map((q) => (q.id === newQ.id ? newQ : q));
    } else {
      updated = [...questions, newQ];
    }

    setQuestions(updated);
    await saveQuizData({ questions: updated });
    setQuestionModalOpen(false);
    showToast(
      "success",
      isEditing ? "Question updated successfully." : "Question added successfully."
    );
  };

  const handleDelete = async (qId: string) => {
    const updated = questions.filter((q) => q.id !== qId);
    setQuestions(updated);
    await saveQuizData({ questions: updated });
    setConfirmDeleteId(null);
    showToast("success", "Question deleted.");
  };

  // Data Bank Export / Import (Active Rounds Only)
  const handleExportJSON = () => {
    const enabledRounds = rounds.filter((r) => r.enabled);
    const targetRounds =
      selectedRoundFilter === "all"
        ? enabledRounds
        : enabledRounds.filter((r) => r.id === selectedRoundFilter);
    const targetIds = new Set(targetRounds.map((r) => r.id));
    const activeQuestions = questions.filter((q) => targetIds.has(q.roundId));

    const exportData = {
      eventName: quizConfig.eventName,
      concept: quizConfig.concept,
      exportedAt: new Date().toISOString(),
      rounds: targetRounds,
      questions: activeQuestions,
    };
    const jsonStr = JSON.stringify(exportData, null, 2);
    const blob = new Blob([jsonStr], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `quiz_active_questions_${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast("success", `Exported ${activeQuestions.length} active round question(s) as JSON.`);
  };

  const handleDownloadTemplate = () => {
    const enabledRounds = rounds.filter((r) => r.enabled);
    const targetRounds =
      selectedRoundFilter === "all"
        ? enabledRounds
        : enabledRounds.filter((r) => r.id === selectedRoundFilter);
    const sampleByType: Record<string, any> = {
      mcq: {
        id: "sample-mcq-1",
        roundId: "round-1",
        type: "mcq",
        question: "Sample MCQ: What does HTML stand for?",
        options: [
          "Hyper Text Markup Language",
          "High Tech Modern Language",
          "Hyperlink Text Mode",
          "Home Tool Markup Language",
        ],
        correctOption: 0,
      },
      "letter-hunt": {
        id: "sample-lh-1",
        roundId: "round-2",
        type: "letter-hunt",
        question: "Sample Letter Hunt: Popular library for building React UIs?",
        answer: "REACT",
        extraLetters: "XYZPQ",
      },
      "picture-link": {
        id: "sample-pl-1",
        roundId: "round-3",
        type: "picture-link",
        question: "Sample Picture Link: Identify the technology connecting these clues:",
        images: ["https://example.com/clue1.jpg", "https://example.com/clue2.jpg"],
        answer: "CLOUD",
        alternateAnswers: ["CLOUD COMPUTING"],
      },
      "match-order": {
        id: "sample-match-1",
        roundId: "round-4",
        type: "match-order",
        question: "Sample Match the Order: Pair each language with its creator:",
        pairs: [
          { id: "p1", question: "Python", answer: "Guido van Rossum" },
          { id: "p2", question: "Java", answer: "James Gosling" },
        ],
      },
    };

    const templateQuestions = targetRounds.map((rd) => {
      const base = sampleByType[rd.type] || sampleByType.mcq;
      return { ...base, roundId: rd.id };
    });

    const templateData = {
      questions: templateQuestions,
    };

    const jsonStr = JSON.stringify(templateData, null, 2);
    const blob = new Blob([jsonStr], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "quiz_questions_template.json";
    a.click();
    URL.revokeObjectURL(url);
    showToast("success", "Question import template downloaded.");
  };

  const handleImportJSON = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const file = files[0];
    const reader = new FileReader();
    reader.onload = async (evt) => {
      try {
        const parsed = JSON.parse(evt.target?.result as string);
        if (!parsed.questions || !Array.isArray(parsed.questions)) {
          throw new Error("Invalid format: questions array is required.");
        }
        const enabledIds = new Set(rounds.filter((r) => r.enabled).map((r) => r.id));
        const activeImported = parsed.questions.filter((q: any) => enabledIds.has(q.roundId));
        if (activeImported.length === 0) {
          throw new Error("No questions matched currently active rounds.");
        }
        const preservedInactive = questions.filter((q) => !enabledIds.has(q.roundId));
        const mergedQuestions = [...preservedInactive, ...activeImported];
        setQuestions(mergedQuestions);
        await saveQuizData({ questions: mergedQuestions });
        setShowImportModal(false);
        const skipped = parsed.questions.length - activeImported.length;
        showToast(
          "success",
          skipped > 0
            ? `Imported ${activeImported.length} active-round questions (${skipped} inactive-round skipped).`
            : `Successfully imported ${activeImported.length} active-round questions.`
        );
      } catch (err: any) {
        showToast("error", `Import failed: ${err.message}`);
      }
    };
    reader.readAsText(file);
    if (e.target) e.target.value = "";
  };

  const handleResetSample = async () => {
    await resetToSampleData();
    const data = loadQuizData();
    setQuestions(data.questions);
    setConfirmResetModal(false);
    showToast("success", "Question bank reset to verified sample data.");
  };

  const activeRounds = useMemo(() => rounds.filter((r) => r.enabled), [rounds]);

  const activeRoundQuestionsCount = useMemo(() => {
    const activeIds = new Set(activeRounds.map((r) => r.id));
    return questions.filter((q) => activeIds.has(q.roundId)).length;
  }, [questions, activeRounds]);

  const filteredQuestions = useMemo(() => {
    const activeIds = new Set(activeRounds.map((r) => r.id));
    if (selectedRoundFilter === "all") {
      return questions.filter((q) => activeIds.has(q.roundId));
    }
    return questions.filter((q) => q.roundId === selectedRoundFilter && activeIds.has(q.roundId));
  }, [questions, selectedRoundFilter, activeRounds]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-12 text-amber-200 font-cinzel text-sm">
        Loading Question Setting...
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-6xl mx-auto font-sans select-none">
      {/* Toast */}
      {toastMessage && (
        <div
          className={`fixed bottom-6 right-6 z-50 p-4 rounded-xl border flex items-center gap-3 text-xs sm:text-sm font-sans shadow-2xl animate-slideUp ${
            toastMessage.type === "success"
              ? "bg-emerald-950/90 border-emerald-500 text-emerald-200"
              : "bg-rose-950/90 border-rose-500 text-rose-200"
          }`}
        >
          {toastMessage.type === "success" ? (
            <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
          ) : (
            <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0" />
          )}
          <span>{toastMessage.text}</span>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-[#c5a059]/30">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-cinzel text-amber-300 uppercase tracking-widest px-2 py-0.5 rounded bg-amber-500/10 border border-amber-500/30">
              Quiz Setup
            </span>
            <span className="text-xs text-slate-400 font-cinzel">
              {quizConfig.eventName}
            </span>
          </div>
          <h1 className="text-2xl font-cinzel font-black text-[#ffd700] tracking-wide mt-1">
            Question Setting
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Add, edit, filter, and manage questions across all 4 competition rounds.
          </p>
        </div>

        {/* Quick Actions */}
        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            onClick={handleExportJSON}
            className="py-2 px-3 rounded-xl border border-[#c5a059]/40 bg-[#131722] text-[#ffd700] hover:border-[#ffd700] text-xs font-cinzel font-semibold flex items-center gap-1.5 cursor-pointer"
            title="Export Active Round Questions JSON"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export</span>
          </button>

          <input
            type="file"
            accept=".json,application/json"
            ref={importFileRef}
            onChange={handleImportJSON}
            className="hidden"
          />
          <button
            onClick={() => setShowImportModal(true)}
            className="py-2 px-3 rounded-xl border border-emerald-500/40 bg-[#131722] text-emerald-300 hover:border-emerald-500 text-xs font-cinzel font-semibold flex items-center gap-1.5 cursor-pointer"
            title="Import Question Bank or Download Template"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Import</span>
          </button>

          <button
            onClick={() => setConfirmResetModal(true)}
            className="py-2 px-3 rounded-xl border border-rose-800 bg-rose-950/40 text-rose-300 hover:bg-rose-900/60 text-xs font-cinzel font-semibold flex items-center gap-1.5 cursor-pointer"
            title="Reset to Sample Questions"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>

          <button
            onClick={openAddModal}
            className="py-2 px-4 rounded-xl font-cinzel font-bold text-xs uppercase tracking-wider bg-gradient-to-r from-[#ffd700] to-[#c5a059] text-black hover:opacity-90 transition-all flex items-center gap-1.5 cursor-pointer shadow-md"
          >
            <Plus className="w-4 h-4" />
            <span>Add Question</span>
          </button>
        </div>
      </div>

      {/* Round Filter Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        <button
          onClick={() => setSelectedRoundFilter("all")}
          className={`px-3.5 py-1.5 rounded-xl text-xs font-cinzel font-bold tracking-wider uppercase transition-all cursor-pointer whitespace-nowrap ${
            selectedRoundFilter === "all"
              ? "bg-[#ffd700] text-black shadow-md"
              : "bg-[#0c0e15] border border-[#c5a059]/30 text-slate-300 hover:text-white"
          }`}
        >
          All Rounds ({activeRoundQuestionsCount})
        </button>
        {activeRounds.map((r) => {
          const count = questions.filter((q) => q.roundId === r.id).length;
          return (
            <button
              key={r.id}
              onClick={() => setSelectedRoundFilter(r.id)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-cinzel font-bold tracking-wider uppercase transition-all cursor-pointer whitespace-nowrap ${
                selectedRoundFilter === r.id
                  ? "bg-[#ffd700] text-black shadow-md"
                  : "bg-[#0c0e15] border border-[#c5a059]/30 text-slate-300 hover:text-white"
              }`}
            >
              {r.title} ({count})
            </button>
          );
        })}
      </div>

      {/* Questions List */}
      {filteredQuestions.length === 0 ? (
        <div className="p-12 text-center rounded-2xl bg-[#0c0e15] border border-[#c5a059]/20 space-y-2">
          <HelpCircle className="w-10 h-10 text-slate-500 mx-auto" />
          <p className="text-slate-400 text-sm">No questions in this round yet.</p>
          <button
            onClick={openAddModal}
            className="py-1.5 px-4 rounded-lg bg-[#ffd700] text-black text-xs font-cinzel font-bold cursor-pointer"
          >
            Add the First Question
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3">
          {filteredQuestions.map((q) => {
            const roundObj = rounds.find((r) => r.id === q.roundId);
            return (
              <div
                key={q.id}
                className="p-5 rounded-2xl bg-[#0c0e15] border border-[#c5a059]/30 flex items-start justify-between gap-4 hover:border-[#c5a059]/60 transition-all shadow-lg"
              >
                <div className="space-y-2 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-[10px] font-mono px-2.5 py-0.5 rounded-full bg-amber-500/10 text-amber-300 border border-amber-500/30 uppercase font-semibold">
                      {roundObj?.title || q.roundId}
                    </span>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-300 uppercase">
                      {q.type}
                    </span>
                  </div>

                  <h3 className="text-sm sm:text-base font-medium text-white leading-relaxed">
                    {q.question}
                  </h3>

                  {/* Previews per type */}
                  {q.type === "mcq" && (
                    <div className="text-xs text-slate-400 font-sans">
                      Correct:{" "}
                      <span className="text-emerald-300 font-bold">
                        Option {String.fromCharCode(65 + (q.correctOption ?? 0))}
                      </span>{" "}
                      ({q.options?.[q.correctOption ?? 0]})
                    </div>
                  )}

                  {q.type === "letter-hunt" && (
                    <div className="text-xs text-slate-400 font-mono">
                      Answer: <strong className="text-[#ffd700]">{q.answer}</strong>{" "}
                      <span className="text-slate-500">|</span> Extra letters: {q.extraLetters}
                    </div>
                  )}

                  {q.type === "picture-link" && (
                    <div className="text-xs text-slate-400 font-sans flex items-center gap-2">
                      <span className="text-amber-200">{q.images?.length || 0} images</span>
                      <span>•</span>
                      <span>
                        Answer: <strong className="text-[#ffd700]">{q.answer}</strong>
                      </span>
                    </div>
                  )}

                  {q.type === "match-order" && (
                    <div className="text-xs text-slate-400 font-sans">
                      4 Question-Answer pairs configured
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={() => openEditModal(q)}
                    className="p-2.5 rounded-xl bg-[#131722] border border-[#c5a059]/30 text-amber-200 hover:text-[#ffd700] hover:border-[#ffd700] transition-all cursor-pointer"
                    title="Edit Question"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => setConfirmDeleteId(q.id)}
                    className="p-2.5 rounded-xl bg-rose-950/40 border border-rose-800 text-rose-300 hover:bg-rose-900/60 transition-all cursor-pointer"
                    title="Delete Question"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* QUESTION MODAL (ADD / UPDATE) */}
      {questionModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
          <div className="max-w-4xl w-full bg-[#0a0d14] border border-[#ffd700]/30 rounded-2xl shadow-[0_0_60px_rgba(0,0,0,0.95)] overflow-hidden my-auto flex flex-col max-h-[92vh]">
            {/* Modal Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#c5a059]/30 bg-gradient-to-r from-[#121622] via-[#0c101a] to-[#121622] shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#ffd700]/20 to-[#c5a059]/10 border border-[#ffd700]/40 flex items-center justify-center text-[#ffd700] shadow-[0_0_15px_rgba(255,215,0,0.15)]">
                  {isEditing ? <Edit3 className="w-5 h-5" /> : <Plus className="w-5 h-5" />}
                </div>
                <div>
                  <h3 className="font-cinzel text-base sm:text-lg font-bold text-[#ffd700] tracking-wide flex items-center gap-2">
                    {isEditing ? "Update Question Configuration" : "Add New Question"}
                    <span className="text-[10px] font-sans font-semibold px-2 py-0.5 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-300 uppercase">
                      {currentFormRoundType.replace("-", " ")}
                    </span>
                  </h3>
                  <p className="text-[11px] text-slate-400 font-sans">
                    {isEditing
                      ? "Refine challenge prompt, assets, or target answer keys"
                      : "Configure question prompt, format options, and correct answers"}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setQuestionModalOpen(false)}
                className="w-8 h-8 rounded-lg bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white flex items-center justify-center transition-colors cursor-pointer border border-white/5"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Error Notification */}
            {formError && (
              <div className="mx-6 mt-4 p-3 rounded-xl bg-rose-950/80 border border-rose-700/80 text-rose-300 text-xs flex items-center gap-2 shadow-lg shrink-0">
                <AlertTriangle className="w-4 h-4 shrink-0 text-rose-400" />
                <span className="font-medium">{formError}</span>
              </div>
            )}

            {/* Scrollable Form Body */}
            <form onSubmit={handleSaveQuestion} className="flex-1 overflow-y-auto px-6 py-5 space-y-6 text-xs font-sans">
              {/* TARGET ROUND SELECTOR CARDS */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-[11px] font-cinzel text-amber-300 uppercase tracking-wider font-bold flex items-center gap-1.5">
                    <Layers className="w-3.5 h-3.5 text-[#ffd700]" />
                    <span>Target Examination Round</span>
                  </label>
                  {isEditing && (
                    <span className="text-[10px] text-slate-400 italic">
                      Round locked during edit mode
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {activeRounds.map((r, idx) => {
                    const isSelected = formRoundId === r.id;
                    const typeIcons: Record<string, any> = {
                      mcq: FileQuestion,
                      "letter-hunt": Key,
                      "picture-link": ImageIcon,
                      "match-order": ListOrdered,
                    };
                    const IconComp = typeIcons[r.type] || HelpCircle;

                    return (
                      <button
                        key={r.id}
                        type="button"
                        disabled={isEditing}
                        onClick={() => {
                          if (!isEditing) setFormRoundId(r.id);
                        }}
                        className={`text-left p-3 rounded-xl border transition-all cursor-pointer relative overflow-hidden ${
                          isSelected
                            ? "bg-gradient-to-br from-[#ffd700]/15 via-[#181d2c] to-[#0c101a] border-[#ffd700] ring-1 ring-[#ffd700]/40 shadow-[0_0_20px_rgba(255,215,0,0.12)]"
                            : isEditing
                            ? "opacity-40 cursor-not-allowed bg-[#0d111a] border-slate-800"
                            : "bg-[#0f1422] border-slate-800 hover:border-[#c5a059]/40 hover:bg-[#141a2b]"
                        }`}
                      >
                        <div className="flex items-center justify-between mb-1.5">
                          <span
                            className={`text-[10px] font-cinzel font-bold px-1.5 py-0.5 rounded ${
                              isSelected ? "bg-[#ffd700] text-black" : "bg-slate-800 text-slate-300"
                            }`}
                          >
                            ROUND 0{idx + 1}
                          </span>
                          <IconComp
                            className={`w-4 h-4 ${isSelected ? "text-[#ffd700]" : "text-slate-500"}`}
                          />
                        </div>
                        <div
                          className={`font-cinzel text-xs font-bold leading-tight ${
                            isSelected ? "text-[#ffd700]" : "text-slate-200"
                          }`}
                        >
                          {r.title}
                        </div>
                        <div className="text-[10px] text-slate-400 uppercase tracking-wider mt-0.5">
                          {r.type === "mcq" && "4 Options MCQ"}
                          {r.type === "letter-hunt" && "Letter Scramble"}
                          {r.type === "picture-link" && "Clue Gallery"}
                          {r.type === "match-order" && "Order Pairs"}
                        </div>
                        {isSelected && (
                          <div className="absolute top-0 right-0 w-2 h-2 bg-[#ffd700] rounded-bl-sm" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* QUESTION TEXT / PROMPT */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-[11px] font-cinzel text-amber-300 uppercase tracking-wider font-bold">
                    Question Prompt / Challenge Description
                  </label>
                  <span className="text-[10px] text-slate-400">
                    Supports plain text & question narrative
                  </span>
                </div>
                <textarea
                  rows={3}
                  value={formQuestionText}
                  onChange={(e) => setFormQuestionText(e.target.value)}
                  placeholder="Enter the primary question text clearly displayed to all squads..."
                  className="w-full py-2.5 px-3.5 rounded-xl bg-[#0f1422] border border-[#c5a059]/40 text-slate-100 placeholder:text-slate-500 text-xs focus:outline-none focus:border-[#ffd700] focus:ring-1 focus:ring-[#ffd700]/30 transition-all shadow-inner leading-relaxed"
                />
              </div>

              {/* ROUND 1: MCQ */}
              {currentFormRoundType === "mcq" && (
                <div className="space-y-3 pt-1">
                  <div className="flex items-center justify-between pb-1 border-b border-slate-800">
                    <span className="text-[11px] font-cinzel text-amber-300 uppercase tracking-wider font-bold flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#ffd700]" />
                      <span>Multiple Choice Options (Select 1 Correct Answer)</span>
                    </span>
                    <span className="text-[10px] text-emerald-400 font-sans font-medium">
                      ✓ Option {String.fromCharCode(65 + formMcqCorrect)} currently designated correct
                    </span>
                  </div>

                  <div className="grid grid-cols-1 gap-2.5">
                    {formMcqOptions.map((opt, idx) => {
                      const isCorrect = formMcqCorrect === idx;
                      const letter = String.fromCharCode(65 + idx);

                      return (
                        <div
                          key={idx}
                          className={`flex items-center gap-3 p-2.5 rounded-xl border transition-all ${
                            isCorrect
                              ? "bg-gradient-to-r from-emerald-950/40 via-[#0e1622] to-emerald-950/20 border-emerald-500/80 shadow-[0_0_20px_rgba(16,185,129,0.15)] ring-1 ring-emerald-500/40"
                              : "bg-[#0d111a] border-slate-800/80 hover:border-slate-700"
                          }`}
                        >
                          {/* Letter Badge */}
                          <div
                            className={`w-8 h-8 rounded-lg flex items-center justify-center font-cinzel font-bold text-xs shrink-0 transition-all ${
                              isCorrect
                                ? "bg-emerald-500 text-black shadow-[0_0_10px_rgba(16,185,129,0.5)]"
                                : "bg-[#181f30] text-amber-300 border border-[#c5a059]/30"
                            }`}
                          >
                            {letter}
                          </div>

                          {/* Option Input */}
                          <input
                            type="text"
                            value={opt}
                            onChange={(e) => {
                              const updated = [...formMcqOptions];
                              updated[idx] = e.target.value;
                              setFormMcqOptions(updated);
                            }}
                            placeholder={`Enter Option ${letter} answer text...`}
                            className="flex-1 py-2 px-3 rounded-lg bg-[#080a10] border border-slate-700/70 text-slate-100 text-xs placeholder:text-slate-600 focus:outline-none focus:border-[#ffd700] transition-colors"
                          />

                          {/* Correct Answer Toggle Button */}
                          <button
                            type="button"
                            onClick={() => setFormMcqCorrect(idx)}
                            className={`px-3 py-1.5 rounded-lg text-xs font-cinzel font-semibold flex items-center gap-1.5 transition-all cursor-pointer shrink-0 ${
                              isCorrect
                                ? "bg-emerald-500/20 border border-emerald-400 text-emerald-300 font-bold shadow-sm"
                                : "bg-slate-800/50 hover:bg-slate-700/60 border border-slate-700 text-slate-400 hover:text-slate-200"
                            }`}
                          >
                            {isCorrect ? (
                              <>
                                <CheckCircle className="w-3.5 h-3.5 text-emerald-400" />
                                <span>Correct Answer</span>
                              </>
                            ) : (
                              <>
                                <span className="w-2.5 h-2.5 rounded-full border border-slate-500" />
                                <span>Set as Correct</span>
                              </>
                            )}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* ROUND 2: LETTER HUNT */}
              {currentFormRoundType === "letter-hunt" && (
                <div className="space-y-4 pt-1">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-[11px] font-cinzel text-amber-300 uppercase tracking-wider font-bold flex items-center gap-1.5">
                        <Key className="w-3.5 h-3.5 text-[#ffd700]" />
                        <span>Target Solution Word (Letters Only)</span>
                      </label>
                      <input
                        type="text"
                        value={formLhAnswer}
                        onChange={(e) => setFormLhAnswer(e.target.value.toUpperCase())}
                        placeholder="e.g. REACT"
                        className="w-full py-2.5 px-3 rounded-xl bg-[#0f1422] border border-[#c5a059]/40 text-slate-100 placeholder:text-slate-600 font-mono uppercase text-sm tracking-widest focus:outline-none focus:border-[#ffd700]"
                      />
                      <p className="text-[10px] text-slate-400">
                        Exact word candidates must assemble to score points.
                      </p>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-[11px] font-cinzel text-amber-300 uppercase tracking-wider font-bold flex items-center gap-1.5">
                        <Shuffle className="w-3.5 h-3.5 text-[#ffd700]" />
                        <span>Extra Distractor Letters (Noise)</span>
                      </label>
                      <input
                        type="text"
                        value={formLhExtra}
                        onChange={(e) => setFormLhExtra(e.target.value.toUpperCase())}
                        placeholder="e.g. PYTHNZ"
                        className="w-full py-2.5 px-3 rounded-xl bg-[#0f1422] border border-[#c5a059]/40 text-slate-100 placeholder:text-slate-600 font-mono uppercase text-sm tracking-widest focus:outline-none focus:border-[#ffd700]"
                      />
                      <p className="text-[10px] text-slate-400">
                        Additional letters mixed into the pool to challenge participants.
                      </p>
                    </div>
                  </div>

                  {/* Visualizer: Live Tile Preview for Round 2 */}
                  <div className="p-4 rounded-xl bg-[#080b12] border border-amber-500/20 space-y-3">
                    <div className="flex items-center justify-between text-[11px] font-cinzel text-amber-300 font-bold uppercase tracking-wider">
                      <span className="flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5 text-[#ffd700]" />
                        Candidate Terminal Live Tile Preview
                      </span>
                      <span className="text-slate-400 font-mono text-[10px]">
                        Word: {formLhAnswer.length} letters | Distractors: {formLhExtra.length} letters
                      </span>
                    </div>

                    {formLhAnswer ? (
                      <div className="space-y-2.5">
                        <div>
                          <div className="text-[10px] text-slate-400 mb-1 font-mono uppercase tracking-wider">
                            Target Solution Word Slots:
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            {formLhAnswer.split("").map((ch, i) => (
                              <div
                                key={i}
                                className="w-9 h-9 rounded-lg bg-gradient-to-b from-[#ffd700]/20 to-[#c5a059]/10 border-2 border-[#ffd700] text-[#ffd700] font-cinzel font-black text-sm flex items-center justify-center shadow-[0_0_10px_rgba(255,215,0,0.2)]"
                              >
                                {ch}
                              </div>
                            ))}
                          </div>
                        </div>

                        <div>
                          <div className="text-[10px] text-slate-400 mb-1 font-mono uppercase tracking-wider">
                            Complete Scrambled Pool Preview:
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            {(formLhAnswer + formLhExtra).split("").map((ch, i) => (
                              <div
                                key={i}
                                className="w-7 h-7 rounded-md bg-[#161d2d] border border-slate-700 text-slate-300 font-mono font-bold text-xs flex items-center justify-center"
                              >
                                {ch}
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="text-slate-500 italic text-xs py-2 text-center">
                        Type a target answer word above to see real-time 3D tile preview
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* ROUND 3: PICTURE LINK */}
              {currentFormRoundType === "picture-link" && (
                <div className="space-y-4 pt-1">
                  <div className="flex items-center justify-between pb-1 border-b border-slate-800">
                    <span className="text-[11px] font-cinzel text-amber-300 uppercase tracking-wider font-bold flex items-center gap-1.5">
                      <ImageIcon className="w-3.5 h-3.5 text-[#ffd700]" />
                      <span>Configured Clue Images ({formPlImages.length} Attached)</span>
                    </span>
                    <span className="text-[10px] text-amber-300/80 font-mono">
                      Add any custom count (recommended: 2 to 4)
                    </span>
                  </div>

                  {/* Clue Gallery & Upload Zone */}
                  <div className="space-y-3">
                    <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-3">
                      {formPlImages.map((imgUrl, idx) => (
                        <div
                          key={idx}
                          className="relative aspect-[4/3] rounded-xl overflow-hidden border-2 border-[#c5a059]/50 group bg-[#111520] shadow-md"
                        >
                          <Image
                            src={imgUrl}
                            alt={`Clue ${idx + 1}`}
                            fill
                            unoptimized
                            className="object-cover group-hover:scale-105 transition-transform duration-200"
                          />
                          <span className="absolute bottom-1.5 left-1.5 px-1.5 py-0.5 rounded bg-black/85 text-[9px] font-cinzel text-[#ffd700] border border-[#ffd700]/30 font-bold">
                            CLUE 0{idx + 1}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleRemoveImage(idx)}
                            className="absolute top-1.5 right-1.5 p-1 bg-black/80 hover:bg-rose-600 rounded-full text-rose-300 hover:text-white transition-all cursor-pointer shadow-md"
                            title="Remove image"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}

                      {/* Upload Card Dropzone */}
                      <label className="aspect-[4/3] rounded-xl border-2 border-dashed border-[#c5a059]/50 hover:border-[#ffd700] bg-[#0e1320] hover:bg-[#141b2c] flex flex-col items-center justify-center gap-1.5 cursor-pointer transition-all group">
                        {isUploadingImage ? (
                          <div className="flex flex-col items-center gap-1 text-center p-2">
                            <Loader2 className="w-5 h-5 text-[#ffd700] animate-spin" />
                            <span className="text-[10px] text-amber-300 font-cinzel">Uploading...</span>
                          </div>
                        ) : (
                          <>
                            <div className="w-8 h-8 rounded-lg bg-amber-500/10 group-hover:bg-amber-500/20 border border-amber-500/30 flex items-center justify-center text-[#ffd700] transition-colors">
                              <UploadCloud className="w-4 h-4" />
                            </div>
                            <span className="text-[11px] text-amber-200 font-cinzel font-bold">
                              + Upload Image
                            </span>
                            <span className="text-[9px] text-slate-500">PNG, JPG, WebP</span>
                          </>
                        )}
                        <input
                          type="file"
                          accept="image/*"
                          disabled={isUploadingImage}
                          onChange={handleImageFileChange}
                          className="hidden"
                        />
                      </label>
                    </div>

                    {/* Direct Image URL input row */}
                    <div className="p-3 rounded-xl bg-[#0e1320] border border-slate-800 space-y-1.5">
                      <label className="block text-[10px] font-cinzel text-slate-300 uppercase tracking-wider">
                        Or Add Clue via Direct Web URL or Asset Path:
                      </label>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={formPlUrlInput}
                          onChange={(e) => setFormPlUrlInput(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault();
                              handleAddImageUrl();
                            }
                          }}
                          placeholder="e.g. https://images.unsplash.com/... or /hp-assets/clue-docker.png"
                          className="flex-1 py-2 px-3 rounded-lg bg-[#080a10] border border-[#c5a059]/40 text-xs text-white placeholder:text-slate-600 focus:outline-none focus:border-[#ffd700]"
                        />
                        <button
                          type="button"
                          onClick={handleAddImageUrl}
                          className="px-4 py-2 rounded-lg bg-gradient-to-r from-amber-500/20 to-amber-600/20 hover:from-amber-500/30 hover:to-amber-600/30 border border-[#ffd700]/50 text-[#ffd700] text-xs font-cinzel font-bold flex items-center gap-1.5 cursor-pointer transition-all"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Add URL</span>
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Answers */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                    <div className="space-y-1.5">
                      <label className="text-[11px] font-cinzel text-amber-300 uppercase tracking-wider font-bold flex items-center gap-1.5">
                        <Key className="w-3.5 h-3.5 text-[#ffd700]" />
                        <span>Primary Connecting Word</span>
                      </label>
                      <input
                        type="text"
                        value={formPlAnswer}
                        onChange={(e) => setFormPlAnswer(e.target.value.toUpperCase())}
                        placeholder="e.g. DOCKER"
                        className="w-full py-2.5 px-3 rounded-xl bg-[#0f1422] border border-[#c5a059]/40 text-slate-100 placeholder:text-slate-600 font-mono uppercase text-sm tracking-wider focus:outline-none focus:border-[#ffd700]"
                      />
                      <p className="text-[10px] text-slate-400">
                        The core concept or technology linking all clue images together.
                      </p>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-[11px] font-cinzel text-amber-300 uppercase tracking-wider font-bold flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5 text-[#ffd700]" />
                        <span>Accepted Synonyms & Alternates</span>
                      </label>
                      <input
                        type="text"
                        value={formPlAlternates}
                        onChange={(e) => setFormPlAlternates(e.target.value.toUpperCase())}
                        placeholder="e.g. CONTAINER, DOCKER CONTAINER, CONTAINERS"
                        className="w-full py-2.5 px-3 rounded-xl bg-[#0f1422] border border-[#c5a059]/40 text-slate-100 placeholder:text-slate-600 font-mono uppercase text-xs focus:outline-none focus:border-[#ffd700]"
                      />
                      <p className="text-[10px] text-slate-400">
                        Comma-separated. Any match grants full points to the squad.
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* ROUND 4: MATCH THE ORDER */}
              {currentFormRoundType === "match-order" && (
                <div className="space-y-4 pt-1">
                  <div className="space-y-1.5">
                    <label className="text-[11px] font-cinzel text-amber-300 uppercase tracking-wider font-bold">
                      Round 4 Matching Instructions / Directive
                    </label>
                    <input
                      type="text"
                      value={formMatchInstruction}
                      onChange={(e) => setFormMatchInstruction(e.target.value)}
                      placeholder="e.g. Match each programming language with its original creator:"
                      className="w-full py-2.5 px-3.5 rounded-xl bg-[#0f1422] border border-[#c5a059]/40 text-slate-100 placeholder:text-slate-600 text-xs focus:outline-none focus:border-[#ffd700]"
                    />
                  </div>

                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between pb-1 border-b border-slate-800">
                      <span className="text-[11px] font-cinzel text-amber-300 uppercase tracking-wider font-bold flex items-center gap-1.5">
                        <ListOrdered className="w-3.5 h-3.5 text-[#ffd700]" />
                        <span>4 Relational Pairs (Question Item ➔ Correct Target Answer)</span>
                      </span>
                      <span className="text-[10px] text-slate-400">
                        Candidates will see shuffled choices to match
                      </span>
                    </div>

                    {formMatchPairs.map((pair, idx) => (
                      <div
                        key={pair.id}
                        className="p-3 rounded-xl bg-[#0d111a] border border-slate-800 flex flex-col sm:flex-row items-center gap-2.5"
                      >
                        {/* Sub-question */}
                        <div className="flex-1 w-full flex items-center gap-2">
                          <span className="w-6 h-6 rounded-md bg-amber-500/10 border border-amber-500/30 text-amber-300 font-cinzel font-bold text-xs flex items-center justify-center shrink-0">
                            {idx + 1}
                          </span>
                          <input
                            type="text"
                            value={pair.question}
                            onChange={(e) => {
                              const updated = [...formMatchPairs];
                              updated[idx].question = e.target.value;
                              setFormMatchPairs(updated);
                            }}
                            placeholder={`Sub-question #${idx + 1} (e.g. Python)`}
                            className="flex-1 py-2 px-3 rounded-lg bg-[#080a10] border border-slate-700 text-slate-100 text-xs placeholder:text-slate-600 focus:outline-none focus:border-[#ffd700]"
                          />
                        </div>

                        {/* Connector Arrow */}
                        <div className="hidden sm:flex items-center justify-center text-slate-500 shrink-0 px-1">
                          <ArrowRight className="w-4 h-4 text-[#ffd700]/70" />
                        </div>

                        {/* Matching Answer */}
                        <div className="flex-1 w-full flex items-center gap-2">
                          <span className="w-6 h-6 rounded-md bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 font-cinzel font-bold text-xs flex items-center justify-center shrink-0">
                            {String.fromCharCode(65 + idx)}
                          </span>
                          <input
                            type="text"
                            value={pair.answer}
                            onChange={(e) => {
                              const updated = [...formMatchPairs];
                              updated[idx].answer = e.target.value;
                              setFormMatchPairs(updated);
                            }}
                            placeholder={`Target Answer #${idx + 1} (e.g. Guido van Rossum)`}
                            className="flex-1 py-2 px-3 rounded-lg bg-[#080a10] border border-slate-700 text-slate-100 text-xs placeholder:text-slate-600 focus:outline-none focus:border-emerald-400"
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* STICKY FOOTER ACTIONS */}
              <div className="pt-4 border-t border-[#c5a059]/20 flex items-center justify-between">
                <span className="text-[11px] text-slate-400 font-sans hidden sm:inline">
                  All updates reflect instantaneously in candidate terminals upon saving.
                </span>
                <div className="flex items-center gap-3 ml-auto">
                  <button
                    type="button"
                    onClick={() => setQuestionModalOpen(false)}
                    className="py-2.5 px-5 rounded-xl border border-slate-700 hover:border-slate-500 text-slate-300 hover:text-white hover:bg-white/5 transition-all cursor-pointer font-medium text-xs"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="py-2.5 px-6 rounded-xl font-cinzel font-bold text-xs uppercase tracking-wider bg-gradient-to-r from-[#ffd700] via-[#f7ce46] to-[#c5a059] text-black hover:opacity-95 hover:scale-[1.01] active:scale-[0.99] transition-all cursor-pointer shadow-[0_0_20px_rgba(255,215,0,0.3)] flex items-center gap-2"
                  >
                    {isEditing ? (
                      <>
                        <CheckCircle className="w-4 h-4" />
                        <span>Update Question</span>
                      </>
                    ) : (
                      <>
                        <Plus className="w-4 h-4" />
                        <span>Add Question</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CONFIRM DELETE MODAL */}
      {confirmDeleteId && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="max-w-md w-full bg-[#0c0e15] border border-rose-500/50 rounded-2xl p-6 text-center space-y-4 shadow-2xl">
            <AlertTriangle className="w-10 h-10 text-rose-400 mx-auto" />
            <h3 className="font-cinzel text-base font-bold text-white">
              Confirm Delete Question?
            </h3>
            <p className="text-xs text-slate-400">
              Are you sure you want to delete this question? This cannot be undone.
            </p>
            <div className="flex items-center justify-center gap-3 pt-2">
              <button
                onClick={() => setConfirmDeleteId(null)}
                className="py-2 px-4 rounded-xl border border-slate-700 text-slate-300 hover:bg-white/5 cursor-pointer text-xs"
              >
                Cancel
              </button>
              <button
                onClick={() => handleDelete(confirmDeleteId)}
                className="py-2 px-5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-cinzel font-bold text-xs uppercase cursor-pointer"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* IMPORT & TEMPLATE MODAL */}
      {showImportModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="max-w-md w-full bg-[#0c0e15] border border-emerald-500/40 rounded-2xl p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <Upload className="w-5 h-5 text-emerald-400" />
                <h3 className="font-cinzel text-base font-bold text-[#ffd700]">
                  Import Question Bank
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowImportModal(false)}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed">
              Download the JSON template pre-filled with your currently active rounds, fill in your questions, and upload the JSON file below.
            </p>

            <div className="flex flex-col gap-2.5 pt-1">
              <button
                type="button"
                onClick={handleDownloadTemplate}
                className="w-full py-2.5 px-4 rounded-xl border border-[#c5a059]/50 bg-[#131722] text-[#ffd700] hover:border-[#ffd700] text-xs font-cinzel font-bold uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>Download Template (.JSON)</span>
              </button>

              <button
                type="button"
                onClick={() => importFileRef.current?.click()}
                className="w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-cinzel font-bold uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer"
              >
                <Upload className="w-4 h-4" />
                <span>Select JSON File to Import</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CONFIRM RESET MODAL */}
      {confirmResetModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="max-w-md w-full bg-[#0c0e15] border border-rose-500/50 rounded-2xl p-6 text-center space-y-4 shadow-2xl">
            <RotateCcw className="w-10 h-10 text-rose-400 mx-auto" />
            <h3 className="font-cinzel text-base font-bold text-white">
              Reset Question Bank?
            </h3>
            <p className="text-xs text-slate-400">
              This will restore all verified sample questions. Candidate scores will remain intact.
            </p>
            <div className="flex items-center justify-center gap-3 pt-2">
              <button
                onClick={() => setConfirmResetModal(false)}
                className="py-2 px-4 rounded-xl border border-slate-700 text-slate-300 hover:bg-white/5 cursor-pointer text-xs"
              >
                Cancel
              </button>
              <button
                onClick={handleResetSample}
                className="py-2 px-5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-cinzel font-bold text-xs uppercase cursor-pointer"
              >
                Confirm Reset
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
