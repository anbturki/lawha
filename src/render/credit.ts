export const TEXT_SOURCE = "tanzil.net";

const TEXT_CREDIT = `Text: Tanzil Project, ${TEXT_SOURCE}`;
const AUDIO_CREDIT = "Recitation: Quran Foundation";

export function creditLines(hasRecitation: boolean): string[] {
  return hasRecitation ? [TEXT_CREDIT, AUDIO_CREDIT] : [TEXT_CREDIT];
}
