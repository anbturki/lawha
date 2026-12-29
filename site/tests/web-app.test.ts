/// <reference types="bun" />
import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { chromium, firefox, webkit, type Browser, type BrowserContextOptions, type Download, type Page } from "playwright-core";
import sharp from "sharp";
import { serveSite } from "./serve";

const PORT = 3583;
const ORIGIN = `http://127.0.0.1:${PORT}`;
const TEST_TIMEOUT_MS = 60_000;
const DESKTOP: BrowserContextOptions = { viewport: { width: 1280, height: 800 } };
const PHONE: BrowserContextOptions = { viewport: { width: 375, height: 667 }, hasTouch: true };
const PHOTO_NAME = "beach-with-family.jpg";

const LAUNCHERS = {
  chromium: () => chromium.launch({ channel: "chrome" }),
  webkit: () => webkit.launch(),
  firefox: () => firefox.launch(),
};
const asked = process.env.TEST_BROWSERS?.split(",");
const names = (Object.keys(LAUNCHERS) as (keyof typeof LAUNCHERS)[]).filter((name) => asked === undefined || asked.includes(name));

type Visit = { name: string; details: Record<string, unknown> };
declare global {
  interface Window {
    visits: Visit[];
    copied: string;
  }
}

let site: ReturnType<typeof serveSite>;
beforeAll(() => {
  site = serveSite(PORT);
});
afterAll(() => site.stop(true));

/** Nothing reaches the visit counter: its address is blocked, and what the page would report is kept in the page. */
async function openPage(browser: Browser, options: BrowserContextOptions): Promise<Page> {
  const context = await browser.newContext({ ...options, acceptDownloads: true });
  await context.route("https://e.aliturki.com/**", (route) => route.abort());
  await context.addInitScript(() => {
    window.visits = [];
    const capture = (name: string, details: object) => window.visits.push({ name, details: { ...details } });
    Object.assign(window, { posthog: { capture } });
    Object.defineProperty(navigator, "clipboard", { value: { writeText: async (text: string) => void (window.copied = text) } });
  });
  return context.newPage();
}

async function savePhoto(page: Page): Promise<Download> {
  const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Save photo" }).click()]);
  await page.getByText("Photo saved.").waitFor();
  return download;
}

describe.each(names)("%s", (name) => {
  let browser: Browser;
  beforeAll(async () => {
    browser = await LAUNCHERS[name]();
  }, TEST_TIMEOUT_MS);
  // Chrome can take seconds to quit on a busy machine.
  afterAll(() => browser?.close(), TEST_TIMEOUT_MS);

  test(
    "choose a look, keep it after a reload, save the photo and copy the text",
    async () => {
      const page = await openPage(browser, DESKTOP);
      await page.goto(`${ORIGIN}/app?surah=999&from=-1&shape=2:1&font=comic&background=<script>&shade=9&panel=x`);
      await page.getByRole("img", { name: "Ash-Sharh, verses 5 to 6" }).waitFor();

      await page.getByLabel("Surah").selectOption("2");
      await page.getByLabel("From").selectOption("255");
      await page.getByRole("button", { name: "Post 4:5" }).click();
      await page.getByRole("button", { name: "Scheherazade New" }).click();
      await page.getByRole("button", { name: "Khatam" }).click();
      await page.reload();
      await page.getByRole("img", { name: "Al-Baqara, verse 255" }).waitFor();
      expect(Object.fromEntries(new URL(page.url()).searchParams)).toMatchObject({ surah: "2", from: "255", to: "255", shape: "4:5", font: "scheherazade-new", background: "khatam" });

      const download = await savePhoto(page);
      const { format, width, height } = await sharp(await download.path()).metadata();
      expect({ format, width, height }).toEqual({ format: "png", width: 1080, height: 1350 });

      await page.getByRole("button", { name: "Copy text" }).click();
      await page.getByText("Text copied").waitFor();
      const tanzil = await readFile(join(import.meta.dir, "..", "..", "data", "tanzil", "quran-uthmani.xml"), "utf8");
      const [, verse = "missing"] = /<aya index="255" text="([^"]+)"/.exec(tanzil) ?? [];
      const { copied, visits } = await page.evaluate(() => ({ copied: window.copied, visits: window.visits }));
      expect(copied).toContain(verse);
      expect(copied).toContain("tanzil.net");
      expect(visits.map((visit) => visit.name)).toEqual(["app opened", "photo exported", "text copied"]);
      expect(visits[1]?.details).toMatchObject({ surah: 2, verses: 1, font: "scheherazade-new", shape: "4:5", background: "khatam", way: "download" });

      await page.getByRole("button", { name: "Square 1:1" }).click();
      await page.locator("[data-ayah]").evaluate((verse) => (verse.textContent = "translated by the browser"));
      await page.getByRole("button", { name: "Save photo" }).click();
      await page.getByText("Something changed the words").waitFor();
    },
    TEST_TIMEOUT_MS,
  );

  test(
    "on a phone, a person's own photo is turned upright, never sent, and leaves no trace in the file",
    async () => {
      const red = { r: 200, g: 30, b: 30 };
      const blue = await sharp({ create: { width: 600, height: 1200, channels: 3, background: { r: 30, g: 30, b: 200 } } }).png().toBuffer();
      const sideways = await sharp({ create: { width: 1200, height: 1200, channels: 3, background: red } })
        .composite([{ input: blue, left: 600, top: 0 }])
        .withExif({ IFD0: { Make: "SecretCamera" }, IFD3: { GPSLatitudeRef: "N", GPSLatitude: "51/1 30/1 0/1" } })
        .withMetadata({ orientation: 6 })
        .jpeg()
        .toBuffer();

      const page = await openPage(browser, PHONE);
      await page.goto(`${ORIGIN}/app?panel=background&shape=1:1`);
      await page.getByRole("img", { name: "Ash-Sharh, verses 5 to 6" }).waitFor();
      const requests: string[] = [];
      page.on("request", (request) => requests.push(request.url()));

      const input = page.locator("input[type=file]");
      await input.setInputFiles({ name: "notes.txt", mimeType: "text/plain", buffer: Buffer.from("not a photo") });
      await page.getByText("This file is not a photo").waitFor();
      await input.setInputFiles({ name: PHOTO_NAME, mimeType: "image/jpeg", buffer: sideways });
      await page.getByRole("button", { name: "Your photo", exact: true }).waitFor();
      await page.getByRole("button", { name: "None" }).click();

      const file = await (await savePhoto(page)).path();
      const { orientation, xmp, iptc, exif } = await sharp(file).metadata();
      expect({ orientation, xmp, iptc }).toEqual({ orientation: undefined, xmp: undefined, iptc: undefined });
      // Safari adds an EXIF block of its own, with only the size and colour space of the picture.
      expect(exif?.length ?? 0).toBeLessThan(100);
      expect((await readFile(file)).includes("SecretCamera")).toBe(false);
      const pixel = async (top: number) => [...(await sharp(file).removeAlpha().extract({ left: 20, top, width: 1, height: 1 }).raw().toBuffer())];
      const [topRed = 0, , topBlue = 0] = await pixel(20);
      const [bottomRed = 0, , bottomBlue = 0] = await pixel(1060);
      expect(topRed - topBlue).toBeGreaterThan(100);
      expect(bottomBlue - bottomRed).toBeGreaterThan(100);

      expect(requests.filter((url) => !url.startsWith("blob:"))).toEqual([]);
      expect(page.url()).not.toContain("blob");
      expect(JSON.stringify(await page.evaluate(() => window.visits))).not.toContain("beach");
      expect(await page.locator('[style*="blob:"]:not(.ph-no-capture):not(.ph-no-capture *)').count()).toBe(0);
    },
    TEST_TIMEOUT_MS,
  );
});
