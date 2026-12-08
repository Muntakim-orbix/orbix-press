"use client";

import Link from "next/link";
import React from "react";
import { usePress } from "@/context/PressContext";
import { AUTH_TEXT } from "@/data/authTranslations";
import { BrandLogo } from "@/components/BrandLogo";
import type { Language } from "@/types/press";

const LANGUAGES: { code: Language; label: string }[] = [
  { code: "en", label: "EN" },
  { code: "ms", label: "BM" },
  { code: "zh", label: "中文" },
];

/** Page shell for /sign-in, /sign-up, /reset-password and /verify-email. */
export function AuthCard({ title, children }: { title: string; children: React.ReactNode }) {
  const { lang, setLang } = usePress();
  const text = AUTH_TEXT[lang];
  return (
    <main id="main" className="flex-1 flex flex-col items-center justify-center px-4 py-10 bg-canvas">
      <Link href="/" aria-label={text.backHome} className="press rounded-xl">
        <BrandLogo />
      </Link>
      <section
        aria-labelledby="auth-page-title"
        className="mt-6 w-full max-w-md rounded-[28px] bg-white shadow-apple-xl p-6 sm:p-8"
      >
        <h1 id="auth-page-title" className="text-[26px] font-semibold tracking-tight text-slate-900 mb-5">
          {title}
        </h1>
        {children}
      </section>
      <div className="mt-6 flex items-center gap-4 text-[13px] text-slate-600">
        <Link href="/" className="hover:text-slate-900 hover:underline underline-offset-2">
          {text.backHome}
        </Link>
        <div role="radiogroup" aria-label="Language" className="inline-flex p-0.5 rounded-lg bg-slate-900/[0.06]">
          {LANGUAGES.map((l) => (
            <button
              key={l.code}
              type="button"
              role="radio"
              aria-checked={lang === l.code}
              onClick={() => setLang(l.code)}
              className={`px-2.5 py-1 rounded-md text-[12px] font-medium ${
                lang === l.code ? "bg-elevated text-slate-900 shadow-apple-sm" : "text-slate-600 hover:text-slate-900"
              }`}
            >
              {l.label}
            </button>
          ))}
        </div>
      </div>
    </main>
  );
}
