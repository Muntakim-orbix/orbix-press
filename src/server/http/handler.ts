import "server-only";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { getEnv } from "@/env";
import { getActor, type Actor } from "@/server/auth/session";
import { AppError, unauthorized } from "./errors";

const MUTATING = new Set(["POST", "PUT", "PATCH", "DELETE"]);
const DEFAULT_MAX_BODY_BYTES = 1_000_000; // SEC-IN-5

type RouteContext = { params: Promise<Record<string, string | string[]>> };

type HandlerArgs<TInput, TParams, TActor> = {
  req: Request;
  actor: TActor;
  input: TInput;
  params: TParams;
  requestId: string;
};

type RouteDef<TInput, TParams, TActor> = {
  /** Body schema for mutations, query-string schema for GET. Use `.strict()` objects. */
  input?: z.ZodType<TInput>;
  params?: z.ZodType<TParams>;
  maxBodyBytes?: number;
  handler: (args: HandlerArgs<TInput, TParams, TActor>) => Promise<unknown>;
};

export type RouteDefinition<TInput, TParams> =
  | (RouteDef<TInput, TParams, Actor> & { auth: "required" })
  | (RouteDef<TInput, TParams, Actor | null> & { auth: "optional" });

/**
 * Wrap a route handler with the API's cross-cutting rules (02-PHASES.md Phase 1 §7):
 * same-origin + JSON-only mutations (SEC-HD-1), bounded bodies, Zod validation,
 * session resolution, one error envelope, no-store caching and a request id.
 */
export function route<TInput = undefined, TParams = Record<string, never>>(def: RouteDefinition<TInput, TParams>) {
  return async (req: Request, ctx: RouteContext): Promise<Response> => {
    const requestId = randomUUID();
    try {
      if (MUTATING.has(req.method)) assertSameOrigin(req);
      const input = (await readInput(req, def.input, def.maxBodyBytes)) as TInput;
      const params = def.params
        ? parseOrThrow(def.params, await ctx.params, "Invalid path parameters.")
        : ({} as TParams);
      const actor = await getActor(req.headers);
      let result: unknown;
      if (def.auth === "required") {
        if (!actor) throw unauthorized();
        result = await def.handler({ req, actor, input, params, requestId });
      } else {
        result = await def.handler({ req, actor, input, params, requestId });
      }
      const response = result instanceof Response ? result : Response.json(result ?? { ok: true });
      return withApiHeaders(response, requestId);
    } catch (error) {
      return withApiHeaders(errorResponse(error, requestId), requestId);
    }
  };
}

export function assertSameOrigin(req: Request): void {
  const origin = req.headers.get("origin");
  const expected = new URL(getEnv().APP_URL ?? "http://localhost:3000").origin;
  if (!origin || origin !== expected) {
    throw new AppError("FORBIDDEN", "Cross-origin request refused.");
  }
}

async function readInput<T>(req: Request, schema: z.ZodType<T> | undefined, maxBytes?: number) {
  if (!schema) return undefined;
  if (req.method === "GET" || req.method === "HEAD") {
    return parseOrThrow(schema, Object.fromEntries(new URL(req.url).searchParams), "Invalid query.");
  }
  const contentType = req.headers.get("content-type") ?? "";
  if (!/^application\/json(;|$)/i.test(contentType)) {
    throw new AppError("UNSUPPORTED_MEDIA_TYPE", "Send JSON (Content-Type: application/json).");
  }
  const limit = maxBytes ?? DEFAULT_MAX_BODY_BYTES;
  const declared = Number(req.headers.get("content-length") ?? "0");
  if (declared > limit) throw new AppError("PAYLOAD_TOO_LARGE", "Request body is too large.");
  const text = await req.text();
  if (Buffer.byteLength(text) > limit) throw new AppError("PAYLOAD_TOO_LARGE", "Request body is too large.");
  let body: unknown;
  try {
    body = text ? JSON.parse(text) : {};
  } catch {
    throw new AppError("VALIDATION", "Request body is not valid JSON.");
  }
  return parseOrThrow(schema, body, "Invalid request.");
}

function parseOrThrow<T>(schema: z.ZodType<T>, value: unknown, message: string): T {
  const result = schema.safeParse(value);
  if (result.success) return result.data;
  throw new AppError(
    "VALIDATION",
    message,
    result.error.issues.map((i) => ({ path: i.path.join("."), message: i.message })),
  );
}

export function errorResponse(error: unknown, requestId: string): Response {
  if (error instanceof AppError) {
    return Response.json(
      { error: { code: error.code, message: error.message, ...(error.details ? { details: error.details } : {}) } },
      { status: error.status },
    );
  }
  // Unexpected: log the detail server-side, return nothing internal to the client.
  console.error(`[api] request ${requestId} failed`, error);
  return Response.json(
    { error: { code: "INTERNAL", message: "Something went wrong. Please try again." } },
    { status: 500 },
  );
}

function withApiHeaders(response: Response, requestId: string): Response {
  response.headers.set("Cache-Control", "no-store"); // SEC-HD-3
  response.headers.set("X-Request-Id", requestId);
  return response;
}
