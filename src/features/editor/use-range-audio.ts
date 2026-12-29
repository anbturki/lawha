import { useCallback, useEffect, useRef, useState } from "react";
import { z } from "zod";
import { fadeDurationMs, fadeOutGain } from "@/domain/audio-fade";
import type { AyahRange } from "@/domain/range";
import type { WordSegment } from "@/domain/word-segment";

const segmentSchema = z.object({ position: z.number(), startMs: z.number(), endMs: z.number() });
const audioResponseSchema = z.object({ files: z.array(z.object({ key: z.string(), url: z.string(), segments: z.array(segmentSchema) })) });

const errorResponseSchema = z.object({ error: z.string() });
const AUDIO_FAILED = "The recitation could not be played.";

const MS_PER_SECOND = 1000;

export type AyahPlayback = { key: string; segments: WordSegment[]; timeMs: number; durationMs: number };

export type RangeAudio = { playing: boolean; playback: AyahPlayback | null; error: string | null; toggle: () => Promise<void> };

export function useRangeAudio(reciterId: string, range: AyahRange): RangeAudio {
  const [playing, setPlaying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [playback, setPlayback] = useState<AyahPlayback | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const frameRef = useRef<number | null>(null);

  const stop = useCallback(() => {
    if (frameRef.current !== null) cancelAnimationFrame(frameRef.current);
    frameRef.current = null;
    audioRef.current?.pause();
    audioRef.current = null;
    setPlaying(false);
    setPlayback(null);
  }, []);

  const fail = useCallback(
    (message: string) => {
      stop();
      setError(message);
    },
    [stop],
  );

  useEffect(() => stop, [stop, reciterId, range.surah, range.from, range.to]);

  const toggle = useCallback(async () => {
    if (playing) {
      stop();
      return;
    }
    setPlaying(true);
    setError(null);
    const query = new URLSearchParams({ reciter: reciterId, surah: String(range.surah), from: String(range.from), to: String(range.to) });
    const response = await fetch(`/api/audio?${query}`).catch(() => null);
    if (response === null || !response.ok) {
      const body: unknown = await response?.json().catch(() => null);
      fail(errorResponseSchema.safeParse(body).data?.error ?? AUDIO_FAILED);
      return;
    }
    const { files } = audioResponseSchema.parse(await response.json());
    const startFadeOut = (audio: HTMLAudioElement) => {
      const tick = () => {
        const durationMs = audio.duration * MS_PER_SECOND;
        const remainingMs = durationMs - audio.currentTime * MS_PER_SECOND;
        audio.volume = fadeOutGain(remainingMs, fadeDurationMs(durationMs));
        frameRef.current = requestAnimationFrame(tick);
      };
      frameRef.current = requestAnimationFrame(tick);
    };
    const playAt = (index: number) => {
      const file = files[index];
      if (file === undefined) {
        stop();
        return;
      }
      const snapshot = (): AyahPlayback => ({
        key: file.key,
        segments: file.segments,
        timeMs: audio.currentTime * MS_PER_SECOND,
        durationMs: audio.duration * MS_PER_SECOND,
      });
      const audio = new Audio(file.url);
      setPlayback({ key: file.key, segments: file.segments, timeMs: 0, durationMs: Number.NaN });
      audio.ontimeupdate = () => setPlayback(snapshot());
      audioRef.current = audio;
      audio.onended = () => playAt(index + 1);
      if (index === files.length - 1) startFadeOut(audio);
      audio.onerror = () => fail(AUDIO_FAILED);
      audio.play().catch(() => {
        if (audioRef.current === audio) fail(AUDIO_FAILED);
      });
    };
    playAt(0);
  }, [playing, range.from, range.surah, range.to, reciterId, stop, fail]);

  return { playing, playback, error, toggle };
}
