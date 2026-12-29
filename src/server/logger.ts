import pino from "pino";
import { getSettings } from "./settings";

export type Logger = pino.Logger;

export const logger: Logger = pino({
  level: getSettings().logLevel,
  redact: {
    paths: [
      "authorization",
      "headers.authorization",
      "x-auth-token",
      "headers.x-auth-token",
      "client_secret",
      "clientSecret",
      "quranFoundationClientSecret",
    ],
    censor: "[redacted]",
  },
});
