import type { Metadata } from "next";
import { VerifyEmailPage } from "@/components/auth/AuthPages";

export const metadata: Metadata = { title: "Verify email — ORBIX Press", robots: { index: false } };

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { status, error } = await searchParams;
  return <VerifyEmailPage status={error ? "failed" : status === "verified" ? "verified" : "sent"} />;
}
