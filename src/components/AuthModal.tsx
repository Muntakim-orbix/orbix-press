"use client";
// TODO(phase-0): narrow this legacy lookup when the component is refactored.

import React, { useEffect, useRef, useState } from "react";
import { usePress } from "@/context/PressContext";
import { TRANSLATIONS } from "@/data/translations";
import { UserRole } from "@/types/press";
import {
  X,
  UserCheck,
  ShieldCheck,
  Palette,
  Calculator,
  Sparkles,
} from "lucide-react";

export const AuthModal: React.FC = () => {
  const {
    lang,
    role,
    setRole,
    authModalOpen,
    setAuthModalOpen,
    customerProfile,
    setCustomerProfile,
    setActiveView,
  } = usePress();

  const t = TRANSLATIONS[lang];
  const [tab, setTab] = useState<"login" | "register">("login");

  const [name, setName] = useState(customerProfile.name);
  const [company, setCompany] = useState(customerProfile.company);
  const [email, setEmail] = useState(customerProfile.email);
  const [phone, setPhone] = useState(customerProfile.phone);
  const [address, setAddress] = useState(customerProfile.address);

  const dialogRef = useRef<HTMLDivElement>(null);

  // Dialog behaviour: Escape closes, focus moves in and is restored on close,
  // Tab stays inside, and the page behind does not scroll.
  useEffect(() => {
    if (!authModalOpen) return;
    const previouslyFocused = document.activeElement as HTMLElement | null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const focusables = () =>
      Array.from(
        dialogRef.current?.querySelectorAll<HTMLElement>(
          'button, input, select, textarea, [href], [tabindex]:not([tabindex="-1"])'
        ) || []
      ).filter((el) => !el.hasAttribute("disabled"));
    requestAnimationFrame(() => dialogRef.current?.querySelector<HTMLElement>("input")?.focus());
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setAuthModalOpen(false);
      if (e.key === "Tab") {
        const els = focusables();
        if (!els.length) return;
        const first = els[0];
        const last = els[els.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last!.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first!.focus();
        }
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
      previouslyFocused?.focus?.();
    };
  }, [authModalOpen, setAuthModalOpen]);

  if (!authModalOpen) return null;

  const handleCustomerSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setCustomerProfile({ name, company, email, phone, address });
    setRole("customer");
    setActiveView("customer-portal");
    setAuthModalOpen(false);
  };

  const quickSwitch = (targetRole: UserRole) => {
    setRole(targetRole);
    if (targetRole === "customer") {
      setActiveView("customer-portal");
    } else if (targetRole !== "guest") {
      setActiveView("staff-portal");
    }
    setAuthModalOpen(false);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-end sm:items-center justify-center sm:p-4 animate-fade-in">
      <button
        type="button"
        tabIndex={-1}
        aria-label="Close sign in dialog"
        onClick={() => setAuthModalOpen(false)}
        className="absolute inset-0 w-full h-full cursor-default bg-transparent"
      />
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="auth-dialog-title"
        className="relative bg-white rounded-t-[28px] sm:rounded-[28px] max-w-lg w-full max-h-[92vh] overflow-y-auto shadow-apple-xl animate-sheet-in sm:animate-pop-in pb-[env(safe-area-inset-bottom)]"
      >
        <div aria-hidden="true" className="sm:hidden flex justify-center pt-2">
          <span className="w-9 h-[5px] rounded-full bg-slate-300" />
        </div>
        <div className="px-6 pt-6 pb-1 flex items-start justify-between">
          <div>
            <span className="text-[13px] font-medium text-slate-500 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-blue-600" />
              CetakPro Malaysia
            </span>
            <h3 id="auth-dialog-title" className="text-[24px] font-semibold tracking-tight text-slate-900 mt-0.5">
              {tab === "login"
                ? t.customer.loginTitle
                : t.customer.registerTitle}
            </h3>
          </div>
          <button
            onClick={() => setAuthModalOpen(false)}
            aria-label="Close" className="press w-8 h-8 inline-flex items-center justify-center rounded-full bg-slate-900/[0.06] text-slate-500 hover:text-slate-900 hover:bg-slate-900/10"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {/* Apple-Style Segmented Login / Register Toggle */}
          <div className="grid grid-cols-2 gap-0.5 bg-slate-900/[0.06] p-1 rounded-full">
            <button
              onClick={() => setTab("login")}
              className={`py-2 rounded-full text-[13px] font-medium transition-all duration-300 ease-spring ${
                tab === "login"
                  ? "bg-elevated text-slate-900 shadow-apple-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              {t.customer.loginTitle}
            </button>
            <button
              onClick={() => setTab("register")}
              className={`py-2 rounded-full text-[13px] font-medium transition-all duration-300 ease-spring ${
                tab === "register"
                  ? "bg-elevated text-slate-900 shadow-apple-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              {t.customer.registerTitle}
            </button>
          </div>

          <form onSubmit={handleCustomerSubmit} className="space-y-3.5 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="auth-name" className="font-bold text-slate-700 block mb-1">
                  Full Name / Nama Penuh
                </label>
                <input
                  id="auth-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 font-semibold text-slate-900"
                />
              </div>
              <div>
                <label htmlFor="auth-company" className="font-bold text-slate-700 block mb-1">
                  Company (SSM Sdn Bhd / Enterprise)
                </label>
                <input
                  id="auth-company"
                  type="text"
                  required
                  value={company}
                  onChange={(e) => setCompany(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 font-semibold text-slate-900"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="auth-email" className="font-bold text-slate-700 block mb-1">
                  Corporate Email
                </label>
                <input
                  id="auth-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2"
                />
              </div>
              <div>
                <label htmlFor="auth-phone" className="font-bold text-slate-700 block mb-1">
                  Phone / WhatsApp (+60)
                </label>
                <input
                  id="auth-phone"
                  type="text"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 tabular-nums"
                />
              </div>
            </div>

            {tab === "register" && (
              <div>
                <label htmlFor="auth-address" className="font-bold text-slate-700 block mb-1">
                  Delivery Address (Malaysia)
                </label>
                <input
                  id="auth-address"
                  type="text"
                  required
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2"
                />
              </div>
            )}

            <button
              type="submit"
              className="press w-full py-3 rounded-full bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs sm:text-sm shadow-apple-md transition"
            >
              {tab === "login"
                ? "Sign In to Customer Portal"
                : "Create Account & Continue"}
            </button>
          </form>

          {/* Instant Role Switcher for Demo Evaluation */}
          <div className="pt-4 border-t border-slate-200/80 space-y-2.5">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
              Or Quick-Switch Demo Account (Customer & 3 Staff Roles):
            </span>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <button
                onClick={() => quickSwitch("customer")}
                className={`p-2.5 rounded-xl border text-left flex items-center gap-2 font-bold transition ${
                  role === "customer"
                    ? "bg-emerald-50 border-emerald-500 text-emerald-900 shadow-xs"
                    : "bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100"
                }`}
              >
                <UserCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                <span className="truncate">Customer (Ahmad Faiz)</span>
              </button>

              <button
                onClick={() => quickSwitch("admin")}
                className={`p-2.5 rounded-xl border text-left flex items-center gap-2 font-bold transition ${
                  role === "admin"
                    ? "bg-blue-50 border-blue-500 text-blue-900 shadow-xs"
                    : "bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100"
                }`}
              >
                <ShieldCheck className="w-4 h-4 text-blue-600 shrink-0" />
                <span className="truncate">Staff: Admin (Nurul)</span>
              </button>

              <button
                onClick={() => quickSwitch("design")}
                className={`p-2.5 rounded-xl border text-left flex items-center gap-2 font-bold transition ${
                  role === "design"
                    ? "bg-purple-50 border-purple-500 text-purple-900 shadow-xs"
                    : "bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100"
                }`}
              >
                <Palette className="w-4 h-4 text-purple-600 shrink-0" />
                <span className="truncate">Staff: Design (Jason)</span>
              </button>

              <button
                onClick={() => quickSwitch("accounts")}
                className={`p-2.5 rounded-xl border text-left flex items-center gap-2 font-bold transition ${
                  role === "accounts"
                    ? "bg-amber-50 border-amber-500 text-amber-900 shadow-xs"
                    : "bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100"
                }`}
              >
                <Calculator className="w-4 h-4 text-amber-600 shrink-0" />
                <span className="truncate">Staff: Accounts (Siti)</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
