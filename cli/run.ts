import { execFile, spawn } from "node:child_process";
import { UserError } from "./errors";

/** Shows the output of the command as it runs. */
export async function run(command: string, args: string[], env: Record<string, string> = {}): Promise<void> {
  const code = await new Promise<number | null>((resolve, reject) => {
    const child = spawn(command, args, { env: { ...process.env, ...env }, stdio: "inherit" });
    child.once("error", reject);
    child.once("close", resolve);
  }).catch(() => {
    throw new UserError(`${command} could not be started.`);
  });
  if (code !== 0) throw new UserError(`${command} stopped with code ${code}.`);
}

export function outputOf(command: string, args: string[]): Promise<string | null> {
  return new Promise((resolve) => {
    execFile(command, args, { timeout: 10_000, maxBuffer: 16 * 1024 * 1024 }, (error, stdout) => resolve(error === null ? stdout : null));
  });
}
