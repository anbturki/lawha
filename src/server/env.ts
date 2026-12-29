import { hasAudioKeys, type QfEnvironment, type Settings } from "@/settings/schema";

/** https://api-docs.quran.foundation/docs/quickstart/manual-authentication */
const QF_HOSTS: Record<QfEnvironment, { tokenUrl: string; apiBase: string }> = {
  production: {
    tokenUrl: "https://oauth2.quran.foundation/oauth2/token",
    apiBase: "https://apis.quran.foundation/content/api/v4",
  },
  prelive: {
    tokenUrl: "https://prelive-oauth2.quran.foundation/oauth2/token",
    apiBase: "https://apis-prelive.quran.foundation/content/api/v4",
  },
};

export type QfEnv = {
  clientId: string;
  clientSecret: string;
  tokenUrl: string;
  apiBase: string;
};

type KeySettings = Pick<Settings, "quranFoundationClientId" | "quranFoundationClientSecret" | "quranFoundationEnvironment">;

export function qfEnv(settings: KeySettings): QfEnv {
  return {
    clientId: settings.quranFoundationClientId,
    clientSecret: settings.quranFoundationClientSecret,
    ...QF_HOSTS[settings.quranFoundationEnvironment],
  };
}

export class AudioKeysMissingError extends Error {
  constructor() {
    super("Video and reciters need your own free Quran Foundation keys. Run `npx @aliturki/lawha setup` to add them.");
    this.name = "AudioKeysMissingError";
  }
}

export function requireQfEnv(settings: Settings): QfEnv {
  if (!hasAudioKeys(settings)) throw new AudioKeysMissingError();
  return qfEnv(settings);
}
