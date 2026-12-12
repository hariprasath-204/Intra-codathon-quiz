"use client";

import Image from "next/image";

interface MagicalLoaderProps {
  message?: string;
  subtext?: string;
}

export function MagicalLoader({
  message = "Invoking Ancient Magic...",
  subtext = "Preparing the ONE DAY INTRACODATHON 2k26 arena. Please wait while the runes align.",
}: MagicalLoaderProps) {
  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center p-6 text-center select-none">
      {/* Outer Golden Rune Ring */}
      <div className="relative w-36 h-36 flex items-center justify-center">
        {/* Spinning Outer Ring */}
        <div className="absolute inset-0 rounded-full border-2 border-dashed border-[#c5a059] opacity-40 animate-spin [animation-duration:18s]" />
        
        {/* Counter-Spinning Inner Ring */}
        <div className="absolute inset-2 rounded-full border border-[#e7ca7a] opacity-60 animate-spin [animation-duration:12s] [animation-direction:reverse]" />
        
        {/* Radiant Glow Behind Emblem */}
        <div className="absolute inset-4 rounded-full bg-gradient-to-tr from-[#785e2b]/40 via-[#c5a059]/30 to-[#e7ca7a]/40 blur-xl animate-pulse" />

        {/* Central Emblem: The Battle of Hogwarts Crest */}
        <div className="relative w-24 h-24 rounded-full overflow-hidden border border-[#ffe89e] shadow-[0_0_25px_rgba(231,202,122,0.45)]">
          <Image
            src="/hp-assets/battle-of-hogwarts-crest.jpg"
            alt="ONE DAY INTRACODATHON 2k26 Emblem"
            fill
            sizes="96px"
            className="object-cover"
            priority
          />
        </div>
      </div>

      {/* Typography */}
      <div className="mt-8 space-y-2 max-w-md">
        <div className="ww-category-badge">ANJAC CA • ONE DAY INTRACODATHON 2k26</div>
        <h3 className="text-xl md:text-2xl font-cinzel font-bold text-[#e7ca7a] tracking-wider drop-shadow-[0_2px_10px_rgba(0,0,0,0.8)]">
          {message}
        </h3>
        <p className="text-xs md:text-sm text-slate-400 font-sans leading-relaxed">
          {subtext}
        </p>
      </div>

      {/* Golden Wand Sparkle Bar */}
      <div className="mt-6 w-48 h-1 bg-[#131722] rounded-full overflow-hidden border border-[#c5a059]/30 relative">
        <div className="absolute inset-y-0 left-0 bg-gradient-to-r from-[#9e7832] via-[#e7ca7a] to-[#fff2cc] w-1/2 rounded-full animate-[mistDrift_2s_ease-in-out_infinite]" />
      </div>
    </div>
  );
}
