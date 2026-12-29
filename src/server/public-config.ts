import type { Ratio } from "@/domain/constants";
import type { QuranFontId } from "@/domain/fonts";
import type { ReciterId } from "@/reciters/constants";
import { hasAudioKeys } from "@/settings/schema";
import type { Brand } from "@/render/ShareCard";
import { getBrandLogo } from "./brand";
import { getSettings } from "./settings";

export const BRAND_LOGO_URL = "/api/brand-logo";

/** What the pages may know. The keys stay on the server. */
export type PublicConfig = {
  hasAudio: boolean;
  isPrelive: boolean;
  brand: Brand | null;
  maxVerses: number;
  maxVideoSeconds: number;
  maxUploadMb: number;
  shape: Ratio;
  font: QuranFontId;
  reciter: ReciterId;
};

export async function getBrand(): Promise<Brand | null> {
  const { brandName } = getSettings();
  const hasLogo = (await getBrandLogo()) !== null;
  if (brandName === "" && !hasLogo) return null;
  return { name: brandName, logoUrl: hasLogo ? BRAND_LOGO_URL : null };
}

export async function getPublicConfig(): Promise<PublicConfig> {
  const settings = getSettings();
  return {
    hasAudio: hasAudioKeys(settings),
    isPrelive: settings.quranFoundationEnvironment === "prelive",
    brand: await getBrand(),
    maxVerses: settings.maxVerses,
    maxVideoSeconds: settings.maxVideoSeconds,
    maxUploadMb: settings.maxUploadMb,
    shape: settings.shape,
    font: settings.font,
    reciter: settings.reciter,
  };
}
