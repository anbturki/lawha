import { afterAll, beforeAll, expect, test } from "bun:test";
import { spawn, type ChildProcess } from "node:child_process";
import { get } from "node:http";
import { mkdtemp, readFile, readdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { chromium, type Browser } from "playwright-core";
import sharp from "sharp";

const PORT = 3587;
const ORIGIN = `http://127.0.0.1:${PORT}`;
const START_TIMEOUT_MS = 30_000;
const TEST_TIMEOUT_MS = 60_000;

let home: string;
let lawha: ChildProcess;
let browser: Browser;

/** Runs the built command as a person without keys would, in an empty folder. */
async function startLawha(): Promise<void> {
  const env: NodeJS.ProcessEnv = { NODE_ENV: "production", PATH: process.env.PATH, HOME: home, LAWHA_PORT: String(PORT) };
  lawha = spawn("node", [join(import.meta.dir, "..", "dist", "cli.js"), "start"], { env, stdio: ["ignore", "pipe", "inherit"] });
  await new Promise<void>((resolve, reject) => {
    lawha.stdout?.on("data", (chunk: Buffer) => chunk.toString().includes(ORIGIN) && resolve());
    lawha.once("exit", (code) => reject(new Error(`Lawha stopped with code ${code}. Run bun run build first.`)));
  });
}

beforeAll(async () => {
  home = await mkdtemp(join(tmpdir(), "lawha-e2e-"));
  await startLawha();
  browser = await chromium.launch({ channel: "chrome" });
}, START_TIMEOUT_MS);

afterAll(async () => {
  await browser?.close();
  lawha?.kill("SIGINT");
  await rm(home, { recursive: true, force: true });
});

test(
  "pick a verse, copy its text unchanged and export it as a photo, without keys",
  async () => {
    const context = await browser.newContext({ acceptDownloads: true, permissions: ["clipboard-read", "clipboard-write"] });
    const page = await context.newPage();
    await page.goto(ORIGIN);
    await page.getByRole("link", { name: /verse 1:2$/ }).click();
    expect(new URL(page.url()).search).toBe("?verse=1:2");

    await page.getByRole("tab", { name: "Text" }).click();
    await page.getByRole("button", { name: "Copy text" }).click();
    await page.getByText("Copied").waitFor();
    const copied = await page.evaluate(() => navigator.clipboard.readText());
    const tanzil = await readFile(join(import.meta.dir, "..", "data", "tanzil", "quran-uthmani.xml"), "utf8");
    const [, verse = "missing"] = /<aya index="2" text="([^"]+)"/.exec(tanzil) ?? [];
    expect(copied).toContain(verse);

    await page.getByRole("tab", { name: "Photo" }).click();
    const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Export PNG" }).click()]);
    const { format, width, height } = await sharp(await download.path()).metadata();
    expect({ format, width, height }).toEqual({ format: "png", width: 1080, height: 1920 });

    await page.getByRole("tab", { name: /Video/ }).click();
    await page.getByText("Add your keys to make videos").waitFor();
    await page.goBack();
    expect(new URL(page.url()).search).toBe("");
    expect(await readdir(join(home, ".lawha", "work")).catch(() => [])).toEqual([]);
  },
  TEST_TIMEOUT_MS,
);

function statusFor(host: string, headers: Record<string, string>): Promise<number | undefined> {
  return new Promise((resolve, reject) => {
    get(`${ORIGIN}/api/backgrounds`, { headers: { host, ...headers } }, (response) => {
      response.resume();
      resolve(response.statusCode);
    }).once("error", reject);
  });
}

test("a foreign host is refused, also with the preview id from the published package", async () => {
  const manifest = JSON.parse(await readFile(join(import.meta.dir, "..", ".next", "prerender-manifest.json"), "utf8"));
  const headers = { "x-prerender-revalidate": String(manifest.preview.previewModeId) };
  expect(await statusFor(`evil.test:${PORT}`, headers)).toBe(403);
  expect(await statusFor(`127.0.0.1:${PORT}`, headers)).toBe(200);
});
