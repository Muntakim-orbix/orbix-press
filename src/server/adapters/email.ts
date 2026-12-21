import "server-only";
import { getEnv } from "@/env";

export type EmailMessage = { to: string; subject: string; text: string; html?: string };

export interface EmailSender {
  send(message: EmailMessage): Promise<void>;
}

/** Test driver: keeps messages in memory so tests can read verification/reset links. */
export const memoryOutbox: EmailMessage[] = [];

const memorySender: EmailSender = {
  send(message) {
    memoryOutbox.push(message);
    return Promise.resolve();
  },
};

/** Local development: prints the message so links can be clicked from the terminal. */
const consoleSender: EmailSender = {
  send(message) {
    console.info(`[email] to=${message.to} subject=${JSON.stringify(message.subject)}\n${message.text}`);
    return Promise.resolve();
  },
};

function resendSender(apiKey: string, from: string): EmailSender {
  let client: import("resend").Resend | undefined;
  return {
    async send(message) {
      if (!client) {
        const { Resend } = await import("resend");
        client = new Resend(apiKey);
      }
      // Resend returns { data, error } instead of throwing.
      const { error } = await client.emails.send({ from, ...message });
      if (error) throw new Error(`email send failed: ${error.name}`);
    },
  };
}

let sender: EmailSender | undefined;

export function getEmailSender(): EmailSender {
  if (sender) return sender;
  const env = getEnv();
  if (env.EMAIL_DRIVER === "resend") {
    if (!env.RESEND_API_KEY || !env.EMAIL_FROM) throw new Error("Resend is not configured");
    sender = resendSender(env.RESEND_API_KEY, env.EMAIL_FROM);
  } else {
    sender = env.EMAIL_DRIVER === "memory" ? memorySender : consoleSender;
  }
  return sender;
}

/** Test-only: force a driver regardless of env. */
export function setEmailSenderForTests(next: EmailSender | undefined): void {
  sender = next;
}
export { memorySender };
