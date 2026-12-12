"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { siteConfig, quizConfig } from "@/config/site";
import { WebsiteMenuItem } from "@/types";

export function Navbar() {
  const pathname = usePathname();
  const isExam = pathname?.startsWith("/exam");
  const isAdmin = pathname?.startsWith("/admin");

  const [menuItems, setMenuItems] = useState<WebsiteMenuItem[]>([]);
  const [general, setGeneral] = useState<any>(null);
  const [isMaintenance, setIsMaintenance] = useState(false);
  const [isRegistrationOpen, setIsRegistrationOpen] = useState(true);

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    fetch("/api/config", { cache: "no-store" })
      .then((r) => r.json())
      .then((data) => {
        if (data.success && data.config) {
          if (data.config.features?.maintenanceMode) {
            setIsMaintenance(true);
          } else {
            setIsMaintenance(false);
          }

          if (
            data.config.features?.registration === false ||
            data.config.event?.status === "registration_closed"
          ) {
            setIsRegistrationOpen(false);
          } else {
            setIsRegistrationOpen(true);
          }

          if (data.config.general) {
            setGeneral(data.config.general);
          }
          if (data.config.menus) {
            // Hide Admin Portal from public navigation
            const visible = data.config.menus.filter(
              (m: WebsiteMenuItem) =>
                m.enabled &&
                !m.href.startsWith("/admin")
            );
            if (visible.length > 0) {
              setMenuItems(
                visible.map((m: WebsiteMenuItem) => ({
                  ...m,
                  label: m.label.toUpperCase(),
                }))
              );
            }
          }
        }
      })
      .catch(() => { });
  }, []);

  const isLanding = pathname === "/";
  const isLogin = pathname?.startsWith("/login");

  if (isExam || isAdmin || isLanding || isLogin) {
    return null;
  }

  return (
    <>
      {/* Marquee Announcement Banner */}
      {(general?.departmentName || general?.eventName) && (
        <div className="w-full bg-gradient-to-r from-[#0d101d] via-[#161b2e] to-[#0d101d] border-b border-[#c5a059]/30 py-1.5 px-4 flex items-center overflow-hidden text-xs relative z-50">
          <div className="owl-ticker-wrap flex-1 overflow-hidden">
            <div className="owl-ticker-track flex items-center gap-12 font-cinzel text-[#ffd700] text-[11px] font-semibold tracking-wider whitespace-nowrap">
              {general?.departmentName && (
                <span>
                  {general.departmentName.toUpperCase()}
                  {general?.institutionName ? ` • ${general.institutionName.toUpperCase()}` : ""} ✦
                </span>
              )}
              {general?.eventName && (
                <span>
                  {(general.eventName || quizConfig.eventName)
                    .replace(/\bNL\s*-\s*/gi, "ONE DAY INTRACODATHON ")
                    .replace(/\bNL\s+/gi, "ONE DAY INTRACODATHON ")
                    .replace(/\bNATIONAL\s+LEVEL\s+(?:DEBUGGING|CODATHON|CODATHAN|QUIZ)\b/gi, "ONE DAY INTRACODATHON")
                    .toUpperCase()}
                  {general?.statTeamSize ? ` • ${general.statTeamSize}-MEMBER TEAMS` : ""}
                  {general?.statDuration ? ` • ${general.statDuration} MINUTES` : ""} ✦
                </span>
              )}
              {general?.departmentName && (
                <span>
                  {general.departmentName.toUpperCase()}
                  {general?.institutionName ? ` • ${general.institutionName.toUpperCase()}` : ""} ✦
                </span>
              )}
              {general?.eventName && (
                <span>
                  {(general.eventName || quizConfig.eventName)
                    .replace(/\bNL\s*-\s*/gi, "ONE DAY INTRACODATHON ")
                    .replace(/\bNL\s+/gi, "ONE DAY INTRACODATHON ")
                    .replace(/\bNATIONAL\s+LEVEL\s+(?:DEBUGGING|CODATHON|CODATHAN|QUIZ)\b/gi, "ONE DAY INTRACODATHON")
                    .toUpperCase()}
                  {general?.statTeamSize ? ` • ${general.statTeamSize}-MEMBER TEAMS` : ""}
                  {general?.statDuration ? ` • ${general.statDuration} MINUTES` : ""} ✦
                </span>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Main Sticky Navbar */}
      <header
        style={{
          position: "sticky",
          top: 0,
          zIndex: 49,
          background: "rgba(7, 9, 19, 0.96)",
          backdropFilter: "blur(16px)",
          WebkitBackdropFilter: "blur(16px)",
          borderBottom: "1px solid rgba(212, 175, 55, 0.3)",
          width: "100%",
        }}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-[74px] flex items-center justify-between gap-4">
          {/* Brand Golden Wand Logo */}
          <Link href="/" className="flex items-center shrink-0">
            <div className="relative h-14 w-44 sm:w-52">
              <Image
                src="/hp-assets/debugging-gold-logo.png"
                alt="ONE DAY INTRACODATHON 2k26"
                fill
                priority
                sizes="220px"
                className="object-contain drop-shadow-[0_0_16px_rgba(255,215,0,0.75)] drop-shadow-[0_0_30px_rgba(212,175,55,0.5)]"
              />
            </div>
          </Link>

          {/* Right Action: Maintenance indicator or Enter Arena */}
          <div className="flex items-center gap-3">
            {isMaintenance ? (
              <div className="flex items-center gap-2 px-3.5 py-1.5 rounded-lg bg-rose-950/80 border border-rose-600/70 text-rose-300 font-cinzel text-xs font-bold shadow-[0_0_15px_rgba(225,29,72,0.3)] animate-pulse">
                <span>🔒</span>
                <span>MAINTENANCE ACTIVE</span>
              </div>
            ) : (
              <Link
                href="/login"
                className="btn-ww-primary !py-2.5 !px-5 !text-xs !tracking-wider rounded shadow-[0_0_20px_rgba(197,160,89,0.4)] flex items-center gap-2 font-cinzel font-bold"
              >
                <span>ENTER ARENA</span>
                <span>→</span>
              </Link>
            )}
          </div>
        </div>

      </header>
    </>
  );
}
