import { ZodError } from "zod";
import { ImageRejectedError } from "@/backgrounds/picture";
import { CardLayoutError } from "@/domain/card-layout";
import { QuranTextError } from "@/quran/tanzil";
import { BrowserFailedError, BrowserMissingError } from "./browser";
import { AudioKeysMissingError } from "./env";
import { logger } from "./logger";
import { QfError } from "./qf-client";
import { BusyError } from "./slots";
import { AudioFetchError } from "./video/audio-fetch";
import { VideoTooLongError } from "./video/export-video";
import { FfmpegMissingError } from "./video/ffmpeg";

type Failure = { kind: new (...args: never[]) => Error; status: number };

/** These messages are written for the person using Lawha, so they are shown as they are. */
const EXPLAINED: Failure[] = [
  { kind: CardLayoutError, status: 422 },
  { kind: VideoTooLongError, status: 422 },
  { kind: ImageRejectedError, status: 400 },
  { kind: BusyError, status: 429 },
  { kind: AudioKeysMissingError, status: 503 },
  { kind: BrowserMissingError, status: 503 },
  { kind: BrowserFailedError, status: 503 },
  { kind: FfmpegMissingError, status: 503 },
  { kind: QuranTextError, status: 500 },
];

const HTTP_NOT_FOUND = 404;

function sourceMessage(error: QfError): string {
  if (error.isWrongKey) return "Quran Foundation did not accept your keys. Run `npx @aliturki/lawha setup` to enter them again.";
  if (error.status === HTTP_NOT_FOUND) return "Quran Foundation has no audio for these verses. Prelive keys only cover surahs 1 and 2.";
  return "Quran Foundation did not answer. Check your connection and try again.";
}

function respond(error: string, status: number): Response {
  return Response.json({ error }, { status });
}

export function failureResponse(error: unknown, fallback: string): Response {
  const explained = EXPLAINED.find(({ kind }) => error instanceof kind);
  if (explained !== undefined && error instanceof Error) return respond(error.message, explained.status);
  logger.error({ err: error }, fallback);
  if (error instanceof QfError) return respond(sourceMessage(error), 502);
  if (error instanceof ZodError) return respond("Quran Foundation answered in a form Lawha does not know.", 502);
  if (error instanceof AudioFetchError) return respond("The recitation could not be downloaded. Try again.", 502);
  return respond(fallback, 500);
}
