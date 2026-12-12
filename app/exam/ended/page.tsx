"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { StopCircle, Home } from "lucide-react";

export default function ExamEndedPage() {
  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    if (typeof document !== "undefined" && document.fullscreenElement) {
      try {
        document.exitFullscreen().catch(() => {});
      } catch (_) {}
    }
    const nav = typeof navigator !== "undefined" ? (navigator as any) : null;
    if (nav?.keyboard && typeof nav.keyboard.unlock === "function") {
      try {
        nav.keyboard.unlock();
      } catch (_) {}
    }

    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, []);

  return (
    <div className="fixed inset-0 w-screen h-screen overflow-hidden bg-[#06070a] text-slate-200 flex flex-col justify-center items-center px-4 sm:px-6 select-none">
      {/* Ambient background gold aura */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-96 h-96 bg-[#ffd700]/5 rounded-full blur-3xl pointer-events-none" />

      <div className="max-w-2xl mx-auto w-full relative z-10">
        <div className="ww-card p-6 sm:p-8 text-center space-y-5 border-2 border-[#c5a059]/40 shadow-[0_0_40px_rgba(255,215,0,0.12)] rounded-2xl bg-[#0b0e17]/85 backdrop-blur-sm">
          {/* Stop Icon */}
          <div className="w-16 h-16 rounded-full bg-slate-800/80 border-2 border-slate-600 text-slate-300 flex items-center justify-center mx-auto shadow-[0_0_25px_rgba(148,163,184,0.2)]">
            <StopCircle className="w-8 h-8 text-slate-300" />
          </div>

          {/* Heading */}
          <div className="space-y-2">
            <div className="ww-category-badge">✦ TOURNAMENT OFFICIALLY CONCLUDED ✦</div>
            <h1 className="text-2xl sm:text-4xl font-cinzel font-extrabold text-[#ffd700] tracking-wider uppercase drop-shadow-[0_2px_10px_rgba(0,0,0,0.8)]">
              EVENT ENDED
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 font-sans max-w-lg mx-auto leading-relaxed">
              ONE DAY INTRACODATHON 2k26 has concluded. All submissions are archived &amp; sealed, and security restrictions are released.
            </p>
          </div>

          {/* 3-Column Metrics Bar */}
          <div className="p-4 rounded-xl bg-[#0c0e15] border border-[#c5a059]/30 grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs font-mono">
            <div className="space-y-1">
              <span className="text-slate-400 block text-[10px] font-sans uppercase tracking-wider">
                ARENA STATE
              </span>
              <span className="text-rose-400 font-bold uppercase">CONCLUDED</span>
            </div>
            <div className="space-y-1 sm:border-x sm:border-slate-800 sm:px-3">
              <span className="text-slate-400 block text-[10px] font-sans uppercase tracking-wider">
                SUBMISSIONS
              </span>
              <span className="text-emerald-400 font-bold uppercase">
                ARCHIVED &amp; SEALED
              </span>
            </div>
            <div className="space-y-1">
              <span className="text-slate-400 block text-[10px] font-sans uppercase tracking-wider">
                SECURITY
              </span>
              <span className="text-[#ffd700] font-bold uppercase">RELEASED</span>
            </div>
          </div>

          {/* Action Button */}
          <div className="pt-1 flex items-center justify-center">
            <Link href="/">
              <button
                type="button"
                className="btn-ww-primary !py-3 !px-8 rounded-lg text-xs font-cinzel font-bold tracking-wider uppercase inline-flex items-center gap-2 cursor-pointer"
              >
                <Home className="w-4 h-4" />
                <span>RETURN TO HOME</span>
              </button>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
