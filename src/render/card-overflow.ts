type PartBounds = { top: number; bottom: number };

/** Also sent to the export browser as source, so everything it uses is inside it. The card must be on the page at scale 1. */
export function isCardOverflowing(): boolean {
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
  // Safari pads pause marks after it has broken the lines, so a line can end a little outside. The margin is four times this.
  const spareWidth = 24;
  const isTooWide = area !== null && area.scrollWidth > area.clientWidth + spareWidth;
  return isTooWide || text.top < header.bottom || text.bottom > footer.top;
}
