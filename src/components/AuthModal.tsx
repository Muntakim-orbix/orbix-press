"use client";

import React, { useEffect, useRef, useState } from "react";
import { usePress } from "@/context/PressContext";
import { AUTH_TEXT } from "@/data/authTranslations";
import { AuthForm, type AuthMode } from "@/components/auth/AuthForm";
import { X, Sparkles } from "lucide-react";

/**
 * Sign-in / sign-up dialog (Better Auth). Opened from the navbar, the workspace
 * links and, from Phase 2, the studio's Save and Export buttons.
 */
export const AuthModal: React.FC = () => {
  const { lang, authModalOpen, setAuthModalOpen, authModalMode, completeSignIn } = usePress();
  const text = AUTH_TEXT[lang];
  const [mode, setMode] = useState<AuthMode>(authModalMode);

  // Each time the dialog opens, start in the mode the caller asked for.
  useEffect(() => {
    if (authModalOpen) setMode(authModalMode);
  }, [authModalOpen, authModalMode]);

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

  const title = mode === "sign-in" ? text.signInTitle : mode === "sign-up" ? text.signUpTitle : text.forgotTitle;

  return (
    <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-end sm:items-center justify-center sm:p-4 animate-fade-in">
      <button
        type="button"
        tabIndex={-1}
        aria-label={text.close}
        onClick={() => setAuthModalOpen(false)}
        className="absolute inset-0 w-full h-full cursor-default bg-transparent"
      />
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="auth-dialog-title"
        className="relative bg-white rounded-t-[28px] sm:rounded-[28px] max-w-md w-full max-h-[92vh] overflow-y-auto shadow-apple-xl animate-sheet-in sm:animate-pop-in pb-[env(safe-area-inset-bottom)]"
      >
        <div aria-hidden="true" className="sm:hidden flex justify-center pt-2">
          <span className="w-9 h-[5px] rounded-full bg-slate-300" />
        </div>
        <div className="px-6 pt-6 pb-1 flex items-start justify-between">
          <div>
            <span className="text-[13px] font-medium text-slate-500 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-blue-600" />
              ORBIX Press
            </span>
            <h2 id="auth-dialog-title" className="text-[24px] font-semibold tracking-tight text-slate-900 mt-0.5">
              {title}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setAuthModalOpen(false)}
            aria-label={text.close}
            className="press w-8 h-8 inline-flex items-center justify-center rounded-full bg-slate-900/[0.06] text-slate-500 hover:text-slate-900 hover:bg-slate-900/10"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6">
          <AuthForm mode={mode} onModeChange={setMode} onSignedIn={completeSignIn} />
        </div>
      </div>
    </div>
  );
};
