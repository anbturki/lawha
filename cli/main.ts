import { parseArgs } from "node:util";
import { cancel, confirm, log, outro } from "@clack/prompts";
import { QuranTextError } from "@/quran/tanzil";
import { SettingsError } from "@/settings/schema";
import { Cancelled, UserError } from "./errors";
import { hasSettings, paths } from "./folder";
import { packageVersion } from "./package";
import { answered, isInteractive } from "./prompts";

const COMMANDS = ["start", "setup", "check", "uninstall"] as const;
type Command = (typeof COMMANDS)[number];

const HELP = `Lawha ${packageVersion}: make Quran shorts on your own computer

  npx @aliturki/lawha              Open it. The first time, it asks a few questions
  npx @aliturki/lawha setup        Change your keys, name, logo and other settings
  npx @aliturki/lawha check        See whether everything it needs is there
  npx @aliturki/lawha uninstall    Remove its settings and files from this computer

Options
  --port <number>        start: use this port this time
  --set <name=value>     setup: change one setting without questions, can be repeated
  --save-keys            setup: save QF_CLIENT_ID and QF_CLIENT_SECRET from the environment
  --install-browser      setup: download a browser for Lawha
  --yes                  setup, uninstall: ask nothing
  --all                  uninstall: remove your background photos too
  --version, --help

Every setting is explained at https://lawha.aliturki.com/docs/configuration`;

const OPTIONS = {
  port: { type: "string" },
  set: { type: "string", multiple: true },
  "save-keys": { type: "boolean" },
  "install-browser": { type: "boolean" },
  yes: { type: "boolean", short: "y" },
  all: { type: "boolean" },
  help: { type: "boolean", short: "h" },
  version: { type: "boolean", short: "v" },
} as const;

type Flags = ReturnType<typeof parseArgs<{ options: typeof OPTIONS; allowPositionals: true }>>["values"];

async function setup(flags: Flags): Promise<boolean> {
  const saveKeys = flags["save-keys"] === true;
  const installBrowser = flags["install-browser"] === true;
  if (flags.yes || flags.set !== undefined || saveKeys || installBrowser) {
    const { runPlainSetup } = await import("./plain-setup");
    await runPlainSetup({ assignments: flags.set ?? [], saveKeys, installBrowser });
    return false;
  }
  if (!isInteractive()) throw new UserError("The questions need a terminal. Without one, use --yes and --set name=value.");
  const { runWizard } = await import("./setup");
  await runWizard();
  return answered(await confirm({ message: "Open Lawha now?" }));
}

async function openLawha(): Promise<void> {
  const { start } = await import("./start");
  await start();
}

async function start(flags: Flags): Promise<void> {
  if (flags.port !== undefined) process.env.LAWHA_PORT = flags.port;
  const isFirstTime = isInteractive() && !(await hasSettings());
  if (isFirstTime && !(await setup({}))) return;
  await openLawha();
}

function isCommand(word: string): word is Command {
  return COMMANDS.some((command) => command === word);
}

async function runCommand(command: Command, flags: Flags): Promise<void> {
  switch (command) {
    case "start":
      return start(flags);
    case "setup":
      if (await setup(flags)) return openLawha();
      return outro("Open it with: npx @aliturki/lawha");
    case "check": {
      const { runCheck } = await import("./check");
      if (!(await runCheck())) process.exitCode = 1;
      return;
    }
    case "uninstall": {
      const { uninstall } = await import("./uninstall");
      return uninstall({ isAgreed: flags.yes === true, withPhotos: flags.all === true });
    }
  }
}

async function dispatch(args: string[]): Promise<void> {
  const { values: flags, positionals } = parseArgs({ args, options: OPTIONS, allowPositionals: true });
  if (flags.help) {
    process.stdout.write(`${HELP}\n`);
    return;
  }
  if (flags.version) {
    process.stdout.write(`${packageVersion}\n`);
    return;
  }
  const [word = "start", ...extra] = positionals;
  if (!isCommand(word) || extra.length > 0) throw new UserError(`"${positionals.join(" ")}" is not a command. See: npx @aliturki/lawha --help`);
  // Playwright reads this once, when it is first loaded.
  process.env.PLAYWRIGHT_BROWSERS_PATH = paths().browsers;
  await runCommand(word, flags);
}

const EXPLAINED = [UserError, SettingsError, QuranTextError];

function isExplained(error: unknown): error is Error {
  if (!(error instanceof Error)) return false;
  const isUsage = "code" in error && String(error.code).startsWith("ERR_PARSE_ARGS");
  return isUsage || EXPLAINED.some((kind) => error instanceof kind);
}

try {
  await dispatch(process.argv.slice(2));
  // Next keeps timers running after its server is closed.
  process.exit();
} catch (error) {
  if (error instanceof Cancelled) {
    cancel("Stopped. Your settings were not changed.");
    process.exit(130);
  }
  if (!isExplained(error)) throw error;
  log.error(error.message);
  process.exit(1);
}
