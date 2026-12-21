import { getAuth } from "@/server/auth/auth";

// Better Auth owns /api/auth/* (sign-up, sign-in, sign-out, verification, reset).
// It applies its own origin check, rate limits and cookie handling.
export async function GET(request: Request): Promise<Response> {
  return (await getAuth()).handler(request);
}

export async function POST(request: Request): Promise<Response> {
  return (await getAuth()).handler(request);
}
