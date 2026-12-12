"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { siteConfig, quizConfig } from "@/config/site";
import {
  Shield,
  Laptop,
  AlertTriangle,
  ArrowRight,
  Lock,
  Loader2,
  Sparkles,
  KeyRound,
} from "lucide-react";

export default function LoginPage() {
  const router = useRouter();

  const [teamId, setTeamId] = useState("");
  const [leaderIdentifier, setLeaderIdentifier] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isAlreadyLoggedInError, setIsAlreadyLoggedInError] = useState(false);
  const [isTeamLoginDisabled, setIsTeamLoginDisabled] = useState(false);

  // Generate or read stable browser device fingerprint
  const [deviceId, setDeviceId] = useState<string>("");

  useEffect(() => {
    let id = sessionStorage.getItem("quiz_device_id");
    if (!id) {
      id = `dev-${Math.random().toString(36).substring(2, 10)}-${Date.now()}`;
      sessionStorage.setItem("quiz_device_id", id);
    }
    setDeviceId(id);

    // Clean any legacy persistent candidate tokens from localStorage
    localStorage.removeItem("quiz_team_id");
    localStorage.removeItem("quiz_session_token");
    localStorage.removeItem("quiz_team_data");
    localStorage.removeItem("quiz_device_id");

    // Check if team login is globally enabled via config and fetch duration
    fetch("/api/config")
      .then((r) => r.json())
      .then((data) => {
        if (data.success && data.config) {
          if (data.config.features?.teamLogin === false) {
            setIsTeamLoginDisabled(true);
          }
        }
      })
      .catch((e) => console.error("Config check error:", e));
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setIsAlreadyLoggedInError(false);

    if (!teamId.trim() || !leaderIdentifier.trim()) {
      setErrorMessage("Please enter both your Team ID and Leader Email/Register Number.");
      return;
    }

    setIsLoading(true);

    const activeDeviceId =
      deviceId ||
      (typeof window !== "undefined" ? sessionStorage.getItem("quiz_device_id") : "") ||
      `dev-${Date.now()}`;
    const activeToken =
      typeof window !== "undefined"
        ? sessionStorage.getItem("quiz_session_token")
        : undefined;

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          teamId: teamId.trim(),
          leaderIdentifier: leaderIdentifier.trim(),
          deviceId: activeDeviceId,
          sessionToken: activeToken,
        }),
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        if (data.code === "DEVICE_LOCKED" || data.code === "ALREADY_LOGGED_IN") {
          setIsAlreadyLoggedInError(true);
        } else {
          setErrorMessage(data.error || "Login failed.");
        }
        setIsLoading(false);
        return;
      }

      // Store authenticated team session in sessionStorage for active browser lifecycle
      sessionStorage.setItem("quiz_team_id", data.team.id);
      sessionStorage.setItem("quiz_session_token", data.team.sessionToken);
      localStorage.removeItem("quiz_team_id");
      localStorage.removeItem("quiz_session_token");
      localStorage.removeItem("quiz_team_data");

      // Navigate directly to Examination Instructions
      router.push("/exam/instructions");
    } catch (err: any) {
      setErrorMessage(err.message || "Network error. Please try again.");
      setIsLoading(false);
    }
  };

  return (
    <div className="flex-1 flex flex-col items-center justify-center py-2 px-4 sm:px-6 lg:px-8 bg-transparent relative overflow-hidden">
      {/* Main Content Container */}
      <div className="max-w-5xl xl:max-w-6xl w-full space-y-2.5 relative z-10 my-auto">
        {/* Prestige Header & Branding */}
        <div className="text-center space-y-1">
          <div className="inline-flex flex-col items-center justify-center px-6 sm:px-8 py-1.5 sm:py-2 rounded-2xl border-2 border-[#ffd700]/60 bg-gradient-to-b from-[#161c2e]/98 via-[#0e1220]/98 to-[#080a14]/98 backdrop-blur-xl shadow-[0_0_30px_rgba(255,215,0,0.25)] text-center space-y-0.5">
            <span className="font-cinzel text-sm sm:text-base font-black uppercase tracking-wider text-[#ffd700] drop-shadow-[0_2px_10px_rgba(0,0,0,0.95)]">
              AYYA NADAR JANAKI AMMAL COLLEGE (AUTONOMOUS)
            </span>
            <span className="font-cinzel text-[11px] sm:text-xs text-amber-200/95 font-bold tracking-wide">
              DEPARTMENT OF COMPUTER APPLICATIONS (UG AND PG)
            </span>
          </div>

          <div>
            <h1 className="text-lg sm:text-2xl font-cinzel font-extrabold text-[#ffd700] tracking-wider drop-shadow-[0_2px_12px_rgba(0,0,0,0.9)]">
              {quizConfig.eventName}
            </h1>
          </div>
        </div>

        {/* TEAM LOGIN DISABLED BANNER */}
        {isTeamLoginDisabled && (
          <div className="p-4 rounded-xl bg-amber-950/80 border border-amber-500/60 text-amber-200 text-xs flex items-center gap-3 shadow-xl max-w-xl mx-auto">
            <Lock className="w-5 h-5 shrink-0 text-amber-400" />
            <div>
              <div className="font-cinzel font-bold text-amber-300 tracking-wide">
                CANDIDATE SIGN-IN RESTRICTED
              </div>
              <span className="font-sans">
                Candidate login is temporarily locked by the Event Administrator. Access will open shortly.
              </span>
            </div>
          </div>
        )}

        {/* ALREADY LOGGED IN BANNER */}
        {isAlreadyLoggedInError && (
          <div className="p-6 rounded-2xl bg-[#2a0808]/95 border-2 border-rose-500 shadow-2xl text-center space-y-3 max-w-xl mx-auto">
            <div className="w-12 h-12 rounded-full bg-rose-600/20 text-rose-300 flex items-center justify-center mx-auto border border-rose-500/40">
              <Laptop className="w-6 h-6" />
            </div>
            <h2 className="font-cinzel text-base font-extrabold text-white tracking-widest uppercase">
              ALREADY LOGGED IN ON ANOTHER DEVICE!
            </h2>
            <p className="text-xs text-rose-200 leading-relaxed font-sans">
              This squad is active on another machine. Exactly ONE PC or laptop is permitted per team.
            </p>
            <div className="pt-2 text-[11px] text-rose-300 font-sans">
              Need session recovery? Ask the Lab Invigilator or Admin to reset your device token.
            </div>
          </div>
        )}

        {errorMessage && !isAlreadyLoggedInError && (
          <div className="p-4 rounded-xl bg-rose-950/80 border border-rose-800 text-rose-300 text-xs flex items-center gap-3 shadow-xl max-w-xl mx-auto">
            <AlertTriangle className="w-5 h-5 shrink-0 text-rose-400" />
            <span className="font-sans">{errorMessage}</span>
          </div>
        )}

        {/* Boy Guide on Left, Centered Login Form */}
        <div className="relative w-full flex flex-col lg:block items-center justify-center">
          {/* Left Column: Guide Avatar */}
          <div className="lg:absolute lg:left-0 xl:left-4 lg:top-1/2 lg:-translate-y-1/2 flex flex-col items-center justify-center select-none space-y-2 py-1 mb-4 lg:mb-0 z-20">
            {/* Speech bubble */}
            <div className="relative w-full max-w-[260px] bg-gradient-to-br from-[#181d30]/95 via-[#0e111d]/98 to-[#090b14]/98 border border-[#ffd700]/60 rounded-2xl p-3.5 shadow-[0_10px_30px_rgba(0,0,0,0.8),0_0_20px_rgba(255,215,0,0.2)] text-left backdrop-blur-md">
              <div className="flex items-center justify-between text-[11px] font-cinzel font-bold text-[#ffd700] tracking-wider pb-1 border-b border-[#c5a059]/30">
                <span className="flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-[#ffd700]" />
                  Arena Guide
                </span>
                <span className="text-[10px] text-emerald-400 font-sans font-semibold">Guide</span>
              </div>
              <p className="font-sans text-xs text-slate-100 leading-relaxed pt-2 font-medium">
                Enter Team ID and Leader Registration No to enter the event.
              </p>
              {/* Pointer pointing down */}
              <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 w-4 h-4 bg-[#0e111d] border-r border-b border-[#ffd700]/60 transform rotate-45" />
            </div>

            {/* Boy Avatar */}
            <div className="relative w-32 h-40 sm:w-36 sm:h-44 transition-transform duration-500 hover:scale-105">
              <Image
                src="/hp-assets/harry-chibi.png"
                alt="Guide Avatar"
                fill
                sizes="(max-width: 640px) 128px, 144px"
                className="object-contain drop-shadow-[0_10px_25px_rgba(0,0,0,0.9)] drop-shadow-[0_0_25px_rgba(255,215,0,0.35)]"
                priority
              />
            </div>
          </div>

          {/* Centered Grand Arena Gateway Form */}
          <div className="w-full max-w-lg mx-auto relative rounded-2xl bg-[#0b0e1cee]/90 border-2 border-[#c5a059]/40 backdrop-blur-2xl p-4 sm:p-5 space-y-3 shadow-[0_25px_60px_rgba(0,0,0,0.95),0_0_40px_rgba(197,160,89,0.18)] z-10">
            {/* Ornate Gold Filigree Corners */}
            <span className="absolute top-2.5 left-3 text-[#ffd700]/70 font-cinzel text-xs select-none pointer-events-none">
              ✦
            </span>
            <span className="absolute top-2.5 right-3 text-[#ffd700]/70 font-cinzel text-xs select-none pointer-events-none">
              ✦
            </span>
            <span className="absolute bottom-2.5 left-3 text-[#ffd700]/70 font-cinzel text-xs select-none pointer-events-none">
              ✦
            </span>
            <span className="absolute bottom-2.5 right-3 text-[#ffd700]/70 font-cinzel text-xs select-none pointer-events-none">
              ✦
            </span>

            {/* Card Top Title Ornament */}
            <div className="flex items-center justify-center gap-3 border-b border-[#c5a059]/25 pb-2">
              <span className="h-[1px] w-12 bg-gradient-to-r from-transparent to-[#ffd700]" />
              <span className="text-xs font-cinzel font-bold text-[#ffd700] tracking-widest uppercase flex items-center gap-2">
                <Sparkles className="w-3.5 h-3.5 text-[#ffd700]" />
                ENTER THE ARENA GATEWAY
                <Sparkles className="w-3.5 h-3.5 text-[#ffd700]" />
              </span>
              <span className="h-[1px] w-12 bg-gradient-to-l from-transparent to-[#ffd700]" />
            </div>

            <form onSubmit={handleLogin} className="space-y-3">
              {/* Input 1: Assigned Team ID */}
              <div className="space-y-1">
                <label className="flex items-center justify-between font-cinzel text-xs font-bold text-[#e7ca7a] tracking-wider">
                  <span className="flex items-center gap-1.5">
                    <Shield className="w-3.5 h-3.5 text-[#ffd700]" />
                    TEAM ID *
                  </span>
                </label>

                <div className="relative">
                  <input
                    type="text"
                    required
                    value={teamId}
                    onChange={(e) => setTeamId(e.target.value.toUpperCase())}
                    placeholder="e.g. COD26-T01"
                    className="w-full px-4 py-2 rounded-lg text-white font-mono text-sm uppercase placeholder:normal-case placeholder:font-sans bg-[#0c0e15] border border-[#c5a059]/40 hover:border-[#ffd700]/60 focus:outline-none focus:border-[#ffd700] focus:ring-2 focus:ring-[#ffd700]/40 transition-all duration-300"
                  />
                </div>
                <span className="text-[10px] text-slate-400 font-sans block">
                  Assigned by Administrator.
                </span>
              </div>

              {/* Input 2: Leader Registration No as Password */}
              <div className="space-y-1">
                <label className="flex items-center justify-between font-cinzel text-xs font-bold text-[#e7ca7a] tracking-wider">
                  <span className="flex items-center gap-1.5">
                    <KeyRound className="w-3.5 h-3.5 text-[#ffd700]" />
                    LEADER REGISTRATION NO (PASSWORD) *
                  </span>
                </label>

                <div className="relative">
                  <input
                    type="text"
                    required
                    value={leaderIdentifier}
                    onChange={(e) => setLeaderIdentifier(e.target.value)}
                    placeholder="e.g. 24MCA001"
                    className="w-full px-4 py-2 rounded-lg text-white text-sm bg-[#0c0e15] border border-[#c5a059]/40 hover:border-[#ffd700]/60 focus:outline-none focus:border-[#ffd700] focus:ring-2 focus:ring-[#ffd700]/40 transition-all duration-300"
                  />
                </div>
                <span className="text-[10px] text-slate-400 font-sans block">
                  The designated team leader&apos;s collegiate registration number is your password.
                </span>
              </div>

              {/* Strict Notice */}
              <div className="p-2 rounded-xl bg-[#121624] border border-[#c5a059]/30 text-xs text-slate-300 flex items-start gap-2.5 shadow-inner">
                <Lock className="w-4 h-4 text-[#ffd700] shrink-0 mt-0.5" />
                <span className="font-sans leading-snug text-[11px]">
                  <strong className="text-[#ffd700] font-cinzel">Strict Ward:</strong> Logging in binds this computer to your team&apos;s active exam session.
                </span>
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={isLoading || isTeamLoginDisabled}
                className={`btn-ww-primary w-full py-2.5 rounded-xl text-xs sm:text-sm tracking-widest uppercase flex items-center justify-center gap-2.5 font-cinzel font-bold shadow-[0_8px_30px_rgba(197,160,89,0.4)] hover:shadow-[0_12px_40px_rgba(255,215,0,0.6)] ${isTeamLoginDisabled ? "opacity-50 cursor-not-allowed" : ""
                  }`}
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Verifying Squad Credentials...</span>
                  </>
                ) : (
                  <>
                    <span>AUTHENTICATE &amp; ENTER ARENA</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
