"use client";

import React from "react";
import Image from "next/image";
import { Sparkles } from "lucide-react";

export default function GlobalLoading() {
  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#06070a]/95 backdrop-blur-md text-slate-100 overflow-hidden">
      {/* Background ambient gold aura */}
      <div className="absolute w-[500px] h-[500px] rounded-full bg-gradient-to-r from-[#ffd700]/10 via-[#c5a059]/15 to-transparent blur-3xl pointer-events-none animate-pulse" />

      {/* Floating Sparkles & Embers */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <div className="ember-particle w-2 h-2 left-[20%] [animation:emberRise_6s_linear_infinite]" />
        <div className="ember-particle w-1.5 h-1.5 left-[45%] [animation:emberRise_8s_linear_infinite_1s]" />
        <div className="ember-particle w-2 h-2 left-[75%] [animation:emberRise_7s_linear_infinite_2s]" />
      </div>

      <div className="relative z-10 flex flex-col items-center text-center px-4 max-w-lg">
        {/* Animated Chibi Characters & Crest Trio */}
        <div className="flex items-center justify-center gap-2 sm:gap-6 mb-6">
          {/* Harry Chibi */}
          <div className="relative w-20 h-28 sm:w-24 sm:h-32 [animation:candleFloat_4s_ease-in-out_infinite]">
            <Image
              src="/hp-assets/harry-chibi.png"
              alt="Avatar"
              fill
              sizes="96px"
              priority
              className="object-contain drop-shadow-[0_0_15px_rgba(255,215,0,0.5)]"
            />
          </div>

          {/* Central Round Battle of Hogwarts Crest with Spinning Golden Rune Ring */}
          <div className="relative flex items-center justify-center">
            {/* Spinning decorative golden ring */}
            <div className="absolute -inset-3 rounded-full border-2 border-dashed border-[#ffd700]/60 animate-[spin_12s_linear_infinite]" />
            <div className="absolute -inset-1 rounded-full border border-[#c5a059]/40 animate-[spin_8s_linear_infinite_reverse]" />

            <div className="relative w-24 h-24 sm:w-28 sm:h-28 rounded-full overflow-hidden border-2 border-[#ffd700] shadow-[0_0_30px_rgba(255,215,0,0.45)]">
              <Image
                src="/hp-assets/battle-of-hogwarts-crest.jpg"
                alt="Battle of Hogwarts Crest"
                fill
                sizes="112px"
                priority
                className="object-cover"
              />
            </div>
          </div>

          {/* Hermione Chibi */}
          <div className="relative w-20 h-28 sm:w-24 sm:h-32 [animation:candleFloat_4s_ease-in-out_infinite_1.5s]">
            <Image
              src="/hp-assets/hermione-chibi.png"
              alt="Avatar"
              fill
              sizes="96px"
              priority
              className="object-contain drop-shadow-[0_0_15px_rgba(255,215,0,0.5)]"
            />
          </div>
        </div>

        {/* Loading Title & Lore */}
        <div className="space-y-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-[#ffd700]/30 bg-[#121624]/80 text-[#ffd700] text-xs font-cinzel font-bold tracking-[2px] uppercase">
            <Sparkles className="w-3.5 h-3.5 animate-spin" />
            <span>INCANTATION IN PROGRESS</span>
          </div>

          <h2 className="font-cinzel text-xl sm:text-2xl font-bold text-[#ffd700] tracking-wider drop-shadow-[0_0_15px_rgba(255,215,0,0.4)]">
            Summoning ONE DAY INTRACODATHON 2k26
          </h2>

          <p className="text-xs sm:text-sm text-slate-300 font-sans tracking-wide">
            Consulting the Marauder&apos;s Map &amp; Synchronizing the Server Arena...
          </p>
        </div>

        {/* Shimmering Golden Progress Bar */}
        <div className="w-56 sm:w-72 h-2 mt-6 rounded-full bg-[#161a29] border border-[#c5a059]/40 overflow-hidden relative shadow-[inset_0_1px_3px_rgba(0,0,0,0.6)]">
          <div className="absolute top-0 bottom-0 left-0 bg-gradient-to-r from-[#ffd700] via-[#e7ca7a] to-[#ffd700] rounded-full w-1/2 animate-[progressSlide_1.8s_ease-in-out_infinite] shadow-[0_0_12px_rgba(255,215,0,0.7)]" />
        </div>
      </div>

      <style jsx global>{`
        @keyframes progressSlide {
          0% {
            left: -50%;
            width: 30%;
          }
          50% {
            left: 25%;
            width: 60%;
          }
          100% {
            left: 100%;
            width: 30%;
          }
        }
      `}</style>
    </div>
  );
}
