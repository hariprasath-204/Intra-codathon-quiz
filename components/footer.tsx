"use client";

import React, { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { GeneralSettings } from "@/types";

export function Footer() {
  const pathname = usePathname();
  const [general, setGeneral] = useState<GeneralSettings | null>(null);

  useEffect(() => {
    fetch("/api/config")
      .then((r) => r.json())
      .then((data) => {
        if (data.success && data.config?.general) {
          setGeneral(data.config.general);
        }
      })
      .catch(() => {});
  }, []);

  // Hide footer completely on login, editor/exam coding pages, and admin dashboard
  if (!pathname || pathname === "/login" || pathname.startsWith("/exam") || pathname.startsWith("/admin")) {
    return null;
  }

  return (
    <footer
      style={{
        background: "linear-gradient(180deg, #090c1a 0%, #05060d 100%)",
        borderTop: "1px solid rgba(212, 175, 55, 0.25)",
        marginTop: 0,
        width: "100%",
        position: "relative",
        zIndex: 20,
      }}
      className="text-slate-400 py-6"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-center text-xs text-slate-400 text-center">
        <p className="font-sans">
          {general?.footerText || "© 2026 Department of Computer Applications, ANJAC. All rights reserved."}
        </p>
      </div>
    </footer>
  );
}
