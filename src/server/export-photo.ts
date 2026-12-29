import type { Page } from "playwright-core";
import { CardLayoutError } from "@/domain/card-layout";
import { OUTPUT_SIZES } from "@/domain/constants";
import { launchBrowser } from "./browser";
import { toSearchParams, type RenderRequest } from "./render-request";
import { getOwnOrigin, getSettings } from "./settings";

const CARD_SELECTOR = "#card";
const LOAD_TIMEOUT_MS = 30_000;

/** A missing font would be swapped for another one without any error, and could draw the marks wrongly. */
async function waitForFonts(): Promise<void> {
  await document.fonts.ready;
  const failed = [...document.fonts].find((font) => font.status === "error");
  if (failed !== undefined) throw new Error(`The font ${failed.family} did not load`);
}

type PartBounds = { top: number; bottom: number };

async function textOverflows(page: Page): Promise<boolean> {
  return page.evaluate(() => {
    const bounds = (part: string): PartBounds | null => {
      const element = document.querySelector(`[data-part="${part}"]`);
      if (element === null) return null;
      const rect = element.getBoundingClientRect();
      return { top: rect.top, bottom: rect.bottom };
    };
    const header = bounds("header");
    const text = bounds("text");
    const footer = bounds("footer");
    if (header === null || text === null || footer === null) return true;
    const area = document.querySelector('[data-part="text"]');
    const isTooWide = area !== null && area.scrollWidth > area.clientWidth;
    return isTooWide || text.top < header.bottom || text.bottom > footer.top;
  });
}

export async function captureCard(page: Page, request: RenderRequest): Promise<Uint8Array> {
  await page.goto(`${getOwnOrigin()}/render?${toSearchParams(request)}`, { waitUntil: "networkidle", timeout: LOAD_TIMEOUT_MS });
  await page.waitForSelector(CARD_SELECTOR, { timeout: LOAD_TIMEOUT_MS });
  await page.evaluate(waitForFonts);
  if (await textOverflows(page)) throw new CardLayoutError("The verses are too long for this shape and font. Pick fewer verses or a taller shape.");
  return page.locator(CARD_SELECTOR).screenshot({ type: "png", animations: "disabled" });
}

export async function exportPhoto(request: RenderRequest): Promise<Uint8Array> {
  const { browser } = await launchBrowser(getSettings().browser);
  try {
    const page = await browser.newPage({ viewport: OUTPUT_SIZES[request.ratio], deviceScaleFactor: 1 });
    return await captureCard(page, request);
  } finally {
    await browser.close();
  }
}
