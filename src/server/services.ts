import { join } from "node:path";
import { createFileBackgroundStore, type BackgroundStore } from "@/backgrounds/store";
import { createFileQuranStore } from "@/quran/file-store";
import type { QuranStore } from "@/quran/store";
import type { ReciterSource } from "@/reciters/port";
import { createQuranFoundationReciterSource } from "@/reciters/quran-foundation";
import { requireQfEnv } from "./env";
import { logger } from "./logger";
import { createQfClient } from "./qf-client";
import { getPackageFolder, getPaths, getSettings } from "./settings";

const BYTES_PER_MB = 1024 * 1024;

let quranStore: QuranStore | null = null;
let reciterSource: ReciterSource | null = null;
let backgroundStore: BackgroundStore | null = null;

export function getQuranStore(): QuranStore {
  quranStore ??= createFileQuranStore(join(getPackageFolder(), "data", "tanzil"));
  return quranStore;
}

export function getReciterSource(): ReciterSource {
  reciterSource ??= createQuranFoundationReciterSource(createQfClient({ env: requireQfEnv(getSettings()), fetch, logger }));
  return reciterSource;
}

export function maxUploadBytes(): number {
  return getSettings().maxUploadMb * BYTES_PER_MB;
}

export function getBackgroundStore(): BackgroundStore {
  backgroundStore ??= createFileBackgroundStore(getPaths().backgrounds, maxUploadBytes());
  return backgroundStore;
}
