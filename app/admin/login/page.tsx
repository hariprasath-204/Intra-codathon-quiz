"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { siteConfig, quizConfig } from "@/config/site";
import { Shield, Lock, Mail, ArrowRight, AlertTriangle, Loader2, Sparkles } from "lucide-react";

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();

      if (data.success && data.admin) {
        sessionStorage.setItem("quiz_admin_auth", "true");
        sessionStorage.setItem("quiz_admin_user", JSON.stringify(data.admin));
        router.push("/admin/dashboard");
      } else {
        setError(data.error || "Invalid administrator email or password.");
        setIsLoading(false);
      }
    } catch (err: any) {
      setError(err.message || "Network error. Please try again.");
      setIsLoading(false);
    }
  };

  return (
    <div className="flex-1 flex items-center justify-center py-16 px-4 sm:px-6 bg-[#06070a] text-slate-200">
      <div className="max-w-md w-full ww-card p-8 sm:p-10 shadow-2xl space-y-6">
        {/* Header Branding */}
        <div className="text-center space-y-2">
          <div className="relative h-14 w-48 mx-auto mb-2">
            <Image
              src="/hp-assets/debugging-gold-logo.png"
              alt={quizConfig.eventName}
              fill
              priority
              sizes="192px"
              className="object-contain drop-shadow-[0_0_20px_rgba(255,215,0,0.6)]"
            />
          </div>
          <div className="ww-category-badge flex items-center justify-center gap-1.5 mx-auto">
            <Shield className="w-3.5 h-3.5 text-[#ffd700]" />
            <span>HIGH SANCTUM ACCESS</span>
          </div>
          <h1 className="text-2xl font-cinzel font-bold text-[#ffd700]">Event Staff Portal</h1>
          <p className="text-xs text-slate-400 font-sans">
            Authorized sign-in for {quizConfig.eventName} Main Admin &amp; Staff Coordinators.
          </p>
        </div>

        {/* Error notification */}
        {error && (
          <div className="p-3.5 rounded-xl bg-rose-950/80 border border-rose-700 text-rose-300 text-xs flex items-center gap-2.5 font-sans animate-fadeIn">
            <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Login Form */}
        <form onSubmit={handleAdminLogin} className="space-y-4 font-sans">
          {/* Email */}
          <div>
            <label className="block font-cinzel text-xs font-bold text-[#e7ca7a] mb-1.5 tracking-wider">
              Administrator Email *
            </label>
            <div className="relative">
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="e.g. softtech.admin.st@gmail.com"
                className="w-full px-3.5 py-2.5 pl-10 rounded-lg bg-[#0c0e15] border border-[#c5a059]/50 text-white text-sm focus:outline-none focus:border-[#ffd700] focus:ring-1 focus:ring-[#ffd700]"
              />
              <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            </div>
          </div>

          {/* Password */}
          <div>
            <label className="block font-cinzel text-xs font-bold text-[#e7ca7a] mb-1.5 tracking-wider">
              Staff Password *
            </label>
            <div className="relative">
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter admin password"
                className="w-full px-3.5 py-2.5 pl-10 rounded-lg bg-[#0c0e15] border border-[#c5a059]/50 text-white text-sm focus:outline-none focus:border-[#ffd700] focus:ring-1 focus:ring-[#ffd700]"
              />
              <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            </div>
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={isLoading}
            className="btn-ww-primary w-full py-3.5 rounded-lg text-xs font-cinzel tracking-widest uppercase flex items-center justify-center gap-2"
          >
            {isLoading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>AUTHENTICATING...</span>
              </>
            ) : (
              <>
                <span>SIGN IN TO CONTROL CENTER</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
