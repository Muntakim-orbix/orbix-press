"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import React, { useState } from "react";
import { usePress } from "@/context/PressContext";
import { AUTH_TEXT, authErrorMessage } from "@/data/authTranslations";
import { authClient } from "@/lib/auth-client";
import { AuthCard } from "./AuthCard";
import { AuthForm, type AuthMode } from "./AuthForm";

/** /sign-in and /sign-up. After signing in, go to `next` (already checked by safeNextPath). */
export function SignInPage({ initialMode, next }: { initialMode: "sign-in" | "sign-up"; next: string }) {
  const { lang } = usePress();
  const text = AUTH_TEXT[lang];
  const router = useRouter();
  const [mode, setMode] = useState<AuthMode>(initialMode);
  const title = mode === "sign-in" ? text.signInTitle : mode === "sign-up" ? text.signUpTitle : text.forgotTitle;
  return (
    <AuthCard title={title}>
      <AuthForm mode={mode} onModeChange={setMode} onSignedIn={() => router.push(next)} />
    </AuthCard>
  );
}

/** /reset-password?token=… (Better Auth redirects here from the emailed link). */
export function ResetPasswordPage({ token, invalid }: { token: string | null; invalid: boolean }) {
  const { lang } = usePress();
  const text = AUTH_TEXT[lang];
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(invalid || !token ? text.resetInvalid : null);
  const [done, setDone] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setBusy(true);
    setError(null);
    try {
      const { error: err } = await authClient.resetPassword({ newPassword: password, token });
      if (err) setError(authErrorMessage(text, err));
      else setDone(true);
    } catch {
      setError(text.errorGeneric);
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthCard title={text.resetTitle}>
      {done ? (
        <div className="space-y-4">
          <p role="status" className="rounded-xl bg-emerald-50 text-emerald-800 px-3 py-2 text-[14px]">
            {text.resetDone}
          </p>
          <Link href="/sign-in" className="press block text-center w-full py-3 rounded-full bg-blue-600 hover:bg-blue-500 text-white font-semibold text-sm">
            {text.signInCta}
          </Link>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-3.5">
          {token && (
            <div>
              <label htmlFor="new-password" className="font-semibold text-slate-700 block mb-1 text-[13px]">
                {text.newPassword}
              </label>
              <input
                id="new-password"
                name="password"
                type="password"
                autoComplete="new-password"
                required
                minLength={10}
                maxLength={128}
                aria-describedby="new-password-hint"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-[14px] text-slate-900 bg-white"
              />
              <p id="new-password-hint" className="mt-1 text-[12px] text-slate-500">
                {text.passwordHint}
              </p>
            </div>
          )}
          {error && (
            <p role="alert" className="rounded-xl bg-rose-50 text-rose-800 px-3 py-2 text-[13px]">
              {error}
            </p>
          )}
          {token ? (
            <button
              type="submit"
              disabled={busy}
              className="press w-full py-3 rounded-full bg-blue-600 hover:bg-blue-500 disabled:opacity-60 text-white font-semibold text-sm"
            >
              {busy ? text.working : text.resetCta}
            </button>
          ) : (
            <Link href="/sign-in" className="press block text-center text-[14px] text-blue-700 hover:underline">
              {text.forgotLink}
            </Link>
          )}
        </form>
      )}
    </AuthCard>
  );
}

/** /verify-email: "check your inbox", "verified" or "link expired", with a resend button. */
export function VerifyEmailPage({ status }: { status: "sent" | "verified" | "failed" }) {
  const { lang, session, sessionLoading } = usePress();
  const text = AUTH_TEXT[lang];
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const resend = async () => {
    if (!session) return;
    setBusy(true);
    try {
      const { error } = await authClient.sendVerificationEmail({
        email: session.email,
        callbackURL: "/verify-email?status=verified",
      });
      setNotice(error ? authErrorMessage(text, error) : text.verifySent);
    } finally {
      setBusy(false);
    }
  };

  const message = status === "verified" ? text.verifyDone : status === "failed" ? text.verifyFailed : text.verifySent;
  return (
    <AuthCard title={text.verifyTitle}>
      <div className="space-y-4">
        <p
          role={status === "failed" ? "alert" : "status"}
          className={`rounded-xl px-3 py-2 text-[14px] ${
            status === "failed" ? "bg-rose-50 text-rose-800" : "bg-emerald-50 text-emerald-800"
          }`}
        >
          {message}
        </p>
        {status !== "verified" &&
          !sessionLoading &&
          (session ? (
            session.emailVerified ? null : (
              <button
                type="button"
                onClick={() => void resend()}
                disabled={busy}
                className="press w-full py-3 rounded-full bg-blue-600 hover:bg-blue-500 disabled:opacity-60 text-white font-semibold text-sm"
              >
                {busy ? text.working : text.resendCta}
              </button>
            )
          ) : (
            <p className="text-[13px] text-slate-600">
              <Link href="/sign-in?next=/verify-email" className="text-blue-700 hover:underline">
                {text.verifyNeedSignIn}
              </Link>
            </p>
          ))}
        {notice && (
          <p role="status" className="text-[13px] text-slate-600">
            {notice}
          </p>
        )}
      </div>
    </AuthCard>
  );
}
