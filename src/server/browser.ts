import { chromium, type Browser } from "playwright-core";
import type { BrowserChoice } from "@/settings/schema";

const FIXED_BROWSERS = ["downloaded", "chrome", "msedge"] as const satisfies BrowserChoice[];
type FixedBrowser = (typeof FIXED_BROWSERS)[number];

export class BrowserMissingError extends Error {
  constructor() {
    super("No browser was found to draw the picture. Install Google Chrome, or run `npx @aliturki/lawha setup` to download one.");
    this.name = "BrowserMissingError";
  }
}

export class BrowserFailedError extends Error {
  constructor(browser: FixedBrowser, reason: string) {
    super(`The browser "${browser}" is there but did not start: ${reason}`);
    this.name = "BrowserFailedError";
  }
}

const NOT_INSTALLED = /executable doesn't exist|is not found at|unsupported .*channel/i;

function firstLine(error: unknown): string {
  return error instanceof Error ? (error.message.split("\n").find((line) => line.trim() !== "") ?? error.name) : String(error);
}

function open(browser: FixedBrowser): Promise<Browser> {
  return browser === "downloaded" ? chromium.launch() : chromium.launch({ channel: browser });
}

export async function launchBrowser(choice: BrowserChoice): Promise<{ browser: Browser; found: FixedBrowser }> {
  const candidates = choice === "auto" ? FIXED_BROWSERS : [choice];
  let failure: BrowserFailedError | null = null;
  for (const candidate of candidates) {
    try {
      return { browser: await open(candidate), found: candidate };
    } catch (error) {
      const isInstalled = !(error instanceof Error && NOT_INSTALLED.test(error.message));
      if (isInstalled) failure ??= new BrowserFailedError(candidate, firstLine(error));
    }
  }
  throw failure ?? new BrowserMissingError();
}
