import { afterEach, describe, expect, it, vi } from "vitest";

const sent: unknown[] = [];
let resendError: { name: string } | null = null;
vi.mock("resend", () => ({
  Resend: class {
    emails = {
      send: (payload: unknown) => {
        sent.push(payload);
        return Promise.resolve({ data: resendError ? null : { id: "e1" }, error: resendError });
      },
    };
  },
}));

const { getEmailSender, memoryOutbox, setEmailSenderForTests } = await import("@/server/adapters/email");
const { resetEnvCacheForTests } = await import("@/env");

function useEnv(vars: Record<string, string>) {
  for (const [k, v] of Object.entries(vars)) vi.stubEnv(k, v);
  resetEnvCacheForTests();
  setEmailSenderForTests(undefined);
}

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  resetEnvCacheForTests();
  setEmailSenderForTests(undefined);
  memoryOutbox.length = 0;
  sent.length = 0;
  resendError = null;
});

const message = { to: "a@example.com", subject: "Verify", text: "Link: https://x/verify" };

describe("email adapter", () => {
  it("keeps messages in memory with the memory driver", async () => {
    useEnv({ EMAIL_DRIVER: "memory" });
    await getEmailSender().send(message);
    expect(memoryOutbox).toEqual([message]);
  });

  it("prints messages with the console driver (local development)", async () => {
    useEnv({ EMAIL_DRIVER: "console" });
    const info = vi.spyOn(console, "info").mockImplementation(() => undefined);
    await getEmailSender().send(message);
    expect(info).toHaveBeenCalledWith(expect.stringContaining("https://x/verify"));
  });

  it("sends through Resend with the configured sender address", async () => {
    useEnv({ EMAIL_DRIVER: "resend", RESEND_API_KEY: "re_test", EMAIL_FROM: "ORBIX <noreply@example.com>" });
    await getEmailSender().send(message);
    expect(sent).toEqual([{ from: "ORBIX <noreply@example.com>", ...message }]);
  });

  it("turns a Resend error result into a thrown error", async () => {
    useEnv({ EMAIL_DRIVER: "resend", RESEND_API_KEY: "re_test", EMAIL_FROM: "noreply@example.com" });
    resendError = { name: "validation_error" };
    await expect(getEmailSender().send(message)).rejects.toThrow(/validation_error/);
  });

  it("refuses to start Resend without its key and sender", () => {
    useEnv({ EMAIL_DRIVER: "resend" });
    expect(() => getEmailSender()).toThrow(/not configured/);
  });
});
