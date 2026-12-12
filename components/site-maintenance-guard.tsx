"use client";

import React, { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import {
  ShieldAlert,
  Clock,
  RefreshCw,
  Lock,
  ArrowRight,
  Shield,
  Sparkles,
  AlertTriangle,
} from "lucide-react";

interface MaintenanceGuardProps {
  children: React.ReactNode;
}

export function SiteMaintenanceGuard({ children }: MaintenanceGuardProps) {
  const pathname = usePathname();
  const isAdmin = pathname?.startsWith("/admin");

  const [isMaintenance, setIsMaintenance] = useState<boolean>(false);
  const [maintenanceMessage, setMaintenanceMessage] = useState<string>(
    "The ONE DAY INTRACODATHON 2k26 Portal is undergoing scheduled server updates. Please stand by."
  );
  const [eventName, setEventName] = useState<string>("ONE DAY INTRACODATHON 2k26");
  const [institution, setInstitution] = useState<string>(
    "Ayya Nadar Janaki Ammal College (Autonomous), Sivakasi"
  );
  const [isChecking, setIsChecking] = useState<boolean>(false);

  const checkMaintenanceStatus = async () => {
    try {
      setIsChecking(true);
      const res = await fetch("/api/config", {
        cache: "no-store",
        headers: { "Cache-Control": "no-cache" },
      });
      const data = await res.json();
      if (data.success && data.config) {
        const features = data.config.features;
        const general = data.config.general;

        if (general?.eventName) setEventName(general.eventName);
        if (general?.institutionName) setInstitution(general.institutionName);

        if (features?.maintenanceMode) {
          setIsMaintenance(true);
          if (features.maintenanceMessage) {
            setMaintenanceMessage(features.maintenanceMessage);
          }
        } else {
          setIsMaintenance(false);
        }
      }
    } catch (e) {
      console.error("Maintenance check error:", e);
    } finally {
      setIsChecking(false);
    }
  };

  useEffect(() => {
    // If on admin route, skip completely
    if (isAdmin) return;

    checkMaintenanceStatus();

    // Check periodically so the page recovers immediately once admin turns maintenance off
    const interval = setInterval(checkMaintenanceStatus, 6000);
    return () => clearInterval(interval);
  }, [isAdmin]);

  // Admin routes are never blocked by maintenance mode
  if (isAdmin) {
    return <>{children}</>;
  }

  // If maintenance mode is active, display the authoritative maintenance screen
  if (isMaintenance) {
    return (
      <div className="min-h-[85vh] flex-1 flex items-center justify-center p-4 sm:p-6 bg-[#06070a] text-slate-100 relative overflow-hidden select-none">
        {/* Ambient background glow */}
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-rose-600/10 rounded-full blur-[120px] pointer-events-none" />
        <div className="absolute bottom-1/4 left-1/2 -translate-x-1/2 w-80 h-80 bg-[#ffd700]/10 rounded-full blur-[100px] pointer-events-none" />

        <div className="max-w-xl w-full ww-card p-8 sm:p-10 border-rose-600/50 shadow-[0_0_50px_rgba(225,29,72,0.25)] space-y-6 text-center relative z-10">
          {/* Logo */}
          <div className="relative h-16 w-52 mx-auto">
            <Image
              src="/hp-assets/debugging-gold-logo.png"
              alt={eventName}
              fill
              priority
              sizes="208px"
              className="object-contain drop-shadow-[0_0_20px_rgba(255,215,0,0.5)]"
            />
          </div>

          {/* Maintenance Badge */}
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-rose-500/15 border border-rose-500/40 text-rose-300 font-cinzel text-xs font-bold tracking-wider animate-pulse">
            <ShieldAlert className="w-4 h-4 text-rose-400" />
            <span>SYSTEM MAINTENANCE IN PROGRESS</span>
          </div>

          {/* Headline */}
          <div className="space-y-2">
            <h1 className="text-2xl sm:text-3xl font-cinzel font-bold text-white tracking-wide">
              Portal Temporarily Suspended
            </h1>
            <p className="text-xs text-[#c5a059] font-sans">
              {institution} • {eventName}
            </p>
          </div>

          {/* Custom Message Card */}
          <div className="p-4 rounded-xl bg-[#0c0e15] border border-rose-700/60 text-slate-200 text-xs sm:text-sm font-sans leading-relaxed text-left space-y-2">
            <div className="flex items-center gap-2 font-cinzel font-bold text-rose-300 text-xs tracking-wider">
              <Clock className="w-4 h-4 text-rose-400 shrink-0" />
              <span>OFFICIAL ADMINISTRATIVE DECREE:</span>
            </div>
            <p className="text-slate-300 font-mono whitespace-pre-line bg-[#06070a] p-3 rounded-lg border border-slate-800">
              "{maintenanceMessage}"
            </p>
          </div>

          <p className="text-[11px] text-slate-400 font-sans">
            Public student access, registration, and terminal logins are temporarily locked
            while the platform undergoes administrative maintenance and synchronization.
          </p>

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
            <button
              onClick={checkMaintenanceStatus}
              disabled={isChecking}
              className="w-full sm:w-auto px-5 py-2.5 rounded-lg bg-[#121520] hover:bg-[#1a2030] border border-[#c5a059]/40 text-[#ffd700] text-xs font-cinzel font-bold transition-all flex items-center justify-center gap-2"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isChecking ? "animate-spin" : ""}`} />
              <span>{isChecking ? "Checking Status..." : "Refresh Status"}</span>
            </button>

            <Link
              href="/admin/login"
              className="w-full sm:w-auto px-5 py-2.5 rounded-lg bg-rose-950/60 hover:bg-rose-900/80 border border-rose-700 text-rose-200 text-xs font-cinzel font-bold transition-all flex items-center justify-center gap-1.5"
            >
              <Lock className="w-3.5 h-3.5 text-rose-400" />
              <span>Staff / Admin Login</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
