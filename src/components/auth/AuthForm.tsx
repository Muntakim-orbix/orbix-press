"use client";

import React, { useId, useState } from "react";
import { usePress } from "@/context/PressContext";
import { AUTH_TEXT, authErrorMessage } from "@/data/authTranslations";
import { authClient } from "@/lib/auth-client";
import type { SessionUser } from "@/lib/session";

export type AuthMode = "sign-in" | "sign-up" | "forgot";

const VERIFIED_CALLBACK = "/verify-email?status=verified";

/**
 * Email/password sign-in, sign-up and forgot-password, backed by Better Auth.
 * Used by the AuthModal (studio Save/Export prompt, navbar) and the /sign-in and
 * /sign-up pages. Errors are generic (SEC-AU-3); the server enforces every rule.
 */
export function AuthForm({
  mode,
  onModeChange,
  onSignedIn,
}: {
  mode: AuthMode;
  onModeChange: (mode: AuthMode) => void;
  onSignedIn?: (user: SessionUser | null) => void;
}) {
  const { lang, refreshSession } = usePress();
  const text = AUTH_TEXT[lang];
  const id = useId();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const switchMode = (next: AuthMode) => {
    setError(null);
    setNotice(null);
    onModeChange(next);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      if (mode === "forgot") {
        const { error: err } = await authClient.requestPasswordReset({ email, redirectTo: "/reset-password" });
        if (err && err.status === 429) setError(authErrorMessage(text, err));
        else setNotice(text.forgotSent); // same message whether or not the account exists
        return;
      }
      const { error: err } =
        mode === "sign-in"
          ? await authClient.signIn.email({ email, password })
          : await authClient.signUp.email({ email, password, name: name.trim(), callbackURL: VERIFIED_CALLBACK });
      if (err) {
        setError(authErrorMessage(text, err));
        return;
      }
      setPassword("");
      onSignedIn?.(await refreshSession());
    } catch {
      setError(text.errorGeneric);
    } finally {
      setBusy(false);
    }
  };

  const input = "w-full rounded-xl border border-slate-300 px-3 py-2.5 text-[14px] text-slate-900 bg-white";
  const label = "font-semibold text-slate-700 block mb-1 text-[13px]";
  const cta = mode === "sign-in" ? text.signInCta : mode === "sign-up" ? text.signUpCta : text.forgotCta;

  return (
    <form onSubmit={submit} className="space-y-3.5">
      {mode === "sign-up" && (
        <div>
          <label htmlFor={`${id}-name`} className={label}>
            {text.name}
          </label>
          <input
            id={`${id}-name`}
            name="name"
            type="text"
            autoComplete="name"
            required
            maxLength={120}
            value={name}
            onChange={(e) => setName(e.target.value)}
            className={input}
          />
        </div>
      )}

      <div>
        <label htmlFor={`${id}-email`} className={label}>
          {text.email}
        </label>
        <input
          id={`${id}-email`}
          name="email"
          type="email"
          autoComplete="email"
          inputMode="email"
          required
          maxLength={254}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className={input}
        />
      </div>

      {mode !== "forgot" && (
        <div>
          <div className="flex items-baseline justify-between">
            <label htmlFor={`${id}-password`} className={label}>
              {text.password}
            </label>
            {mode === "sign-in" && (
              <button
                type="button"
                onClick={() => switchMode("forgot")}
                className="text-[12px] text-blue-700 hover:underline underline-offset-2"
              >
                {text.forgotLink}
              </button>
            )}
          </div>
          <input
            id={`${id}-password`}
            name="password"
            type="password"
            autoComplete={mode === "sign-in" ? "current-password" : "new-password"}
            required
            minLength={mode === "sign-up" ? 10 : undefined}
            maxLength={128}
            aria-describedby={mode === "sign-up" ? `${id}-password-hint` : undefined}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={input}
          />
          {mode === "sign-up" && (
            <p id={`${id}-password-hint`} className="mt-1 text-[12px] text-slate-500">
              {text.passwordHint}
            </p>
          )}
        </div>
      )}

      {error && (
        <p role="alert" className="rounded-xl bg-rose-50 text-rose-800 px-3 py-2 text-[13px]">
          {error}
        </p>
      )}
      {notice && (
        <p role="status" className="rounded-xl bg-emerald-50 text-emerald-800 px-3 py-2 text-[13px]">
          {notice}
        </p>
      )}

      <button
        type="submit"
        disabled={busy}
        className="press w-full py-3 rounded-full bg-blue-600 hover:bg-blue-500 disabled:opacity-60 text-white font-semibold text-sm shadow-apple-md transition"
      >
        {busy ? text.working : cta}
      </button>

      <p className="text-center text-[13px] text-slate-600">
        <button
          type="button"
          onClick={() => switchMode(mode === "sign-in" ? "sign-up" : "sign-in")}
          className="text-blue-700 hover:underline underline-offset-2"
        >
          {mode === "sign-in" ? text.toSignUp : text.toSignIn}
        </button>
      </p>
    </form>
  );
}
