import type { AyahRange } from "@/domain/range";
import type { WordSegment } from "@/domain/word-segment";
import type { ReciterSourceKind } from "./constants";

export type Reciter = {
  id: string;
  name: string;
  nameArabic: string;
  style: string | null;
};

export type AyahAudio = {
  key: string;
  url: string;
  /** The words the source counted. They are compared with our text and never shown. */
  words: string[];
  segments: WordSegment[];
};

export interface ReciterSource {
  kind: ReciterSourceKind;
  listReciters(): Promise<Reciter[]>;
  getAudio(reciterId: string, range: AyahRange): Promise<AyahAudio[]>;
}
