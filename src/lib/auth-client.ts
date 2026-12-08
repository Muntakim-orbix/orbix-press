"use client";
import { createAuthClient } from "better-auth/react";

/** Better Auth browser client. Same origin: requests go to /api/auth/*. */
export const authClient = createAuthClient();
