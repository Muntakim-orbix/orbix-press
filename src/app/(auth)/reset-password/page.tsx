import type { Metadata } from "next";
import { ResetPasswordPage } from "@/components/auth/AuthPages";

export const metadata: Metadata = {
  title: "Reset password — ORBIX Press",
  robots: { index: false },
  // The token is in the URL: don't leak it to other sites through the Referer header.
  referrer: "no-referrer",
};

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { token, error } = await searchParams;
  return <ResetPasswordPage token={typeof token === "string" && token.length > 0 ? token : null} invalid={Boolean(error)} />;
}
