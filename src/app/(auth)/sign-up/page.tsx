import type { Metadata } from "next";
import { SignInPage } from "@/components/auth/AuthPages";
import { safeNextPath } from "@/lib/safe-redirect";

export const metadata: Metadata = { title: "Create account — ORBIX Press", robots: { index: false } };

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { next } = await searchParams;
  return <SignInPage initialMode="sign-up" next={safeNextPath(next)} />;
}
