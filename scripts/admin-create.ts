/**
 * Create (or promote) an admin: `npm run admin:create -- --email you@example.com --name "Your Name"`.
 * Prompts for the password without echoing it; it never appears in shell history.
 */
import { parseArgs } from "node:util";
import { createInterface } from "node:readline";
import { Writable } from "node:stream";
import { getDb } from "@/server/db";
import { createAdmin } from "@/server/ops/admin";
import { assertPasswordPolicy, findUserIdByEmail } from "@/server/ops/users";

/**
 * Reads answers without echoing them. One readline interface serves every prompt, so
 * piped input ("printf 'pw\\npw\\n' | npm run admin:create …") works as well as a terminal.
 */
function hiddenPrompter() {
  // Readline echoes typed characters to its output stream: give it one that discards them.
  const muted = new Writable({
    write(_chunk, _encoding, callback) {
      callback();
    },
  });
  const rl = createInterface({ input: process.stdin, output: muted, terminal: process.stdin.isTTY });
  const lines = rl[Symbol.asyncIterator]();
  return {
    async ask(question: string): Promise<string> {
      process.stdout.write(question);
      const next = await lines.next();
      process.stdout.write("\n");
      if (next.done) throw new Error("No input.");
      return next.value;
    },
    close: () => {
      rl.close();
    },
  };
}

async function main(): Promise<void> {
  const { values } = parseArgs({ options: { email: { type: "string" }, name: { type: "string" } } });
  if (!values.email) throw new Error('Usage: npm run admin:create -- --email you@example.com [--name "Your Name"]');
  const db = await getDb();
  let password: string | undefined;
  if (!(await findUserIdByEmail(db, values.email))) {
    const prompt = hiddenPrompter();
    try {
      password = await prompt.ask("Password (10–128 characters): ");
      assertPasswordPolicy(password);
      if ((await prompt.ask("Repeat password: ")) !== password) throw new Error("Passwords don't match.");
    } finally {
      prompt.close();
    }
  }
  const result = await createAdmin(db, { email: values.email, name: values.name ?? values.email, password });
  console.log(result.created ? `Created admin ${values.email}.` : `Granted admin to existing user ${values.email}.`);
  process.exit(0);
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
