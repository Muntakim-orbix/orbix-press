"use client";

import React, { useEffect, useRef } from "react";
import { usePress } from "@/context/PressContext";
import { Navbar } from "@/components/Navbar";
import { LandingView } from "@/components/LandingView";
import { DesignStudio } from "@/components/DesignStudio";
import { CustomerPortal } from "@/components/CustomerPortal";
import { StaffPortal } from "@/components/StaffPortal";
import { AuthModal } from "@/components/AuthModal";
import { Printer, ShieldCheck, Globe, CheckCircle2 } from "lucide-react";

export default function HomePage() {
  const { activeView, setActiveView, openStudioWithProduct, setRole } =
    usePress();
  const mainRef = useRef<HTMLElement>(null);
  const firstRender = useRef(true);

  // Each view is a new page: start at the top and move focus to the content,
  // so keyboard and VoiceOver users land where sighted users look.
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
    mainRef.current?.focus({ preventScroll: true });
  }, [activeView]);

  return (
    <div className="min-h-screen flex flex-col bg-canvas text-slate-900">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[60] focus:px-4 focus:py-2 focus:rounded-full focus:bg-blue-600 focus:text-white focus:text-[13px]"
      >
        Skip to content
      </a>
      <Navbar />
      <main
        id="main"
        ref={mainRef}
        tabIndex={-1}
        key={activeView}
        className="flex-1 animate-fade-in outline-none focus-visible:shadow-none"
      >
        {activeView === "landing" && <LandingView />}
        {activeView === "studio" && <DesignStudio />}
        {activeView === "customer-portal" && <CustomerPortal />}
        {activeView === "staff-portal" && <StaffPortal />}
      </main>
      <AuthModal />

      {/* Footer */}
      <footer className="bg-canvas text-slate-500 text-[12px] hairline-t mt-24 pb-[calc(env(safe-area-inset-bottom)+64px)] md:pb-0">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-10 pb-8">
          <div className="grid grid-cols-2 md:grid-cols-12 gap-x-6 gap-y-8">
            <div className="col-span-2 md:col-span-5 space-y-3">
              <div className="flex items-center gap-2.5">
                <span className="theme-fixed w-7 h-7 rounded-[9px] bg-gradient-to-b from-slate-800 to-slate-950 flex items-center justify-center shadow-[inset_0_0_0_0.5px_rgba(255,255,255,0.22)]">
                  <Printer className="w-3.5 h-3.5 text-white" />
                </span>
                <span className="text-[14px] font-semibold text-slate-900 tracking-tight">
                  CetakPro Malaysia
                </span>
              </div>
              <p className="leading-relaxed max-w-sm">
                Commercial offset, HP Indigo digital and large-format printing
                for Kuala Lumpur, Shah Alam, Penang and Johor Bahru.
              </p>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 pt-1">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  ISO 12647-2 colour calibrated
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-slate-400" />
                  SST W10-2608-32000188
                </span>
              </div>
            </div>

            <div className="md:col-span-2 space-y-2.5">
              <h4 className="text-[12px] font-semibold text-slate-900">Print</h4>
              <ul className="space-y-2">
                {(
                  [
                    ["visiting-card", "Visiting Cards"],
                    ["brochure", "Brochures"],
                    ["calendar", "2027 Calendars"],
                    ["banner", "Banners & Roll-Ups"],
                  ] as const
                ).map(([id, label]) => (
                  <li key={id}>
                    <button
                      onClick={() => openStudioWithProduct(id, "store")}
                      className="hover:text-slate-900 hover:underline underline-offset-2"
                    >
                      {label}
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            <div className="md:col-span-2 space-y-2.5">
              <h4 className="text-[12px] font-semibold text-slate-900">Workspaces</h4>
              <ul className="space-y-2">
                <li>
                  <button
                    onClick={() => {
                      setRole("customer");
                      setActiveView("customer-portal");
                    }}
                    className="hover:text-slate-900 hover:underline underline-offset-2"
                  >
                    Order Tracking
                  </button>
                </li>
                <li>
                  <button onClick={() => setRole("admin")} className="hover:text-slate-900 hover:underline underline-offset-2">
                    Operations
                  </button>
                </li>
                <li>
                  <button onClick={() => setRole("design")} className="hover:text-slate-900 hover:underline underline-offset-2">
                    Pre-Press
                  </button>
                </li>
                <li>
                  <button onClick={() => setRole("accounts")} className="hover:text-slate-900 hover:underline underline-offset-2">
                    Billing & SST
                  </button>
                </li>
              </ul>
            </div>

            <div className="col-span-2 md:col-span-3 space-y-2.5">
              <h4 className="text-[12px] font-semibold text-slate-900">Payment & Delivery</h4>
              <p className="leading-relaxed">
                FPX · DuitNow QR · Maybank Islamic
                <br />
                Lalamove · PosLaju · GDEX
              </p>
              <p className="inline-flex items-center gap-1.5">
                <Globe className="w-3.5 h-3.5 text-slate-400" />
                English · Bahasa Melayu · 中文
              </p>
            </div>
          </div>

          <div className="hairline-t mt-8 pt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <span>Copyright © 2026 CetakPro Malaysia Sdn Bhd (1190822-K). All rights reserved.</span>
            <span>Malaysia</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
