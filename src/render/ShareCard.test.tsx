import { describe, expect, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import { OUTPUT_SIZES, RATIOS, SAFE_ZONES } from "@/domain/constants";
import type { Ayah } from "@/quran/store";
import { ShareCard, type CardBackground, type ShareCardProps } from "./ShareCard";

const AYAH_TEXT = "نص الآية التجريبي";

function makeAyah(number: number): Ayah {
  return { surah: 18, number, key: `18:${number}`, textUthmani: `${AYAH_TEXT} ${number}`, page: 295, juz: 15 };
}

function makeBackground(imageUrl: string): CardBackground {
  return { imageUrl, dimAlpha: 0.4, ink: "#ffffff", onLight: false };
}

function makeProps(overrides: Partial<ShareCardProps> = {}): ShareCardProps {
  return {
    ayahs: [makeAyah(19)],
    surahNameArabic: "الكهف",
    reciterNameArabic: "مشاري راشد العفاسي",
    ratio: "9:16",
    background: makeBackground("/api/backgrounds/orpiment"),
    brand: null,
    fontId: "amiri-quran",
    activeAyahKey: null,
    reveal: null,
    scale: 1,
    ...overrides,
  };
}

function render(overrides: Partial<ShareCardProps> = {}): string {
  return renderToStaticMarkup(<ShareCard {...makeProps(overrides)} />);
}

function textOf(markup: string): string {
  return markup.replace(/<[^>]*>/g, "");
}

describe("ShareCard", () => {
  test("shows the surah name and the ayah text exactly as given", () => {
    const markup = render();
    expect(markup).toContain("سورة الكهف");
    expect(textOf(markup)).toContain(`${AYAH_TEXT} 19`);
  });

  test("shows ayah number, juz and page for a single ayah", () => {
    const markup = render();
    expect(markup).toContain("الآية ١٩");
    expect(markup).toContain("الجزء ١٥");
    expect(markup).toContain("الصفحة ٢٩٥");
  });

  test("shows the range for several ayahs and every ayah text", () => {
    const markup = render({ ayahs: [makeAyah(19), makeAyah(20), makeAyah(21)] });
    expect(markup).toContain("الآيات ١٩ - ٢١");
    expect(textOf(markup)).toContain(`${AYAH_TEXT} 20`);
    expect(textOf(markup)).toContain(`${AYAH_TEXT} 21`);
  });

  test("ends every ayah with a round seal holding its number", () => {
    const markup = render({ ayahs: [makeAyah(19), makeAyah(20)] });
    expect(markup).toContain('data-seal="19"');
    expect(markup).toContain('data-seal="20"');
    expect(markup).not.toContain("\uFD3F");
  });

  test("puts the seal on the last revealed line", () => {
    const markup = render({ reveal: { lines: ["سطر اول", "سطر اخير \uFD3F١٩\uFD3E"], visible: 2 } });
    expect(markup).toContain('data-seal="19"');
    expect(markup).toContain("سطر اخير");
  });

  test("draws a waveform of equal bars", () => {
    const heights = [...render().matchAll(/data-bar[^>]*height:(\d+)px/g)].map((match) => match[1]);
    expect(heights).toHaveLength(7);
    expect(new Set(heights).size).toBe(1);
  });

  test("keeps the seal on the same line as the last word with a no-break space", () => {
    const markup = render();
    expect(markup).toContain('white-space:nowrap">19\u00A0<span data-seal="19"');
    expect(markup).not.toContain("\\u00A0");
  });

  test("shows the brand only when one is given", () => {
    expect(render({ brand: { name: "My page", logoUrl: null } })).toContain("My page");
    expect(render()).not.toContain('data-part="brand"');
  });

  test("credits the source of the text, and of the recitation when there is one", () => {
    expect(render()).toContain("Text: Tanzil Project, tanzil.net");
    expect(render()).toContain("Recitation: Quran Foundation");
    const photo = render({ reciterNameArabic: null });
    expect(photo).toContain("Text: Tanzil Project, tanzil.net");
    expect(photo).not.toContain("Quran Foundation");
  });

  test("keeps a pause mark on the line of the word before it", () => {
    const ayah = { ...makeAyah(19), textUthmani: "قال ۚ زيد" };
    expect(render({ ayahs: [ayah] })).toContain('white-space:nowrap">قال ۚ</span> ');
  });

  test("shows the reciter block only when a reciter is given", () => {
    const withReciter = render();
    expect(withReciter).toContain("تلاوة بصوت");
    expect(withReciter).toContain("مشاري راشد العفاسي");
    expect(render({ reciterNameArabic: null })).not.toContain("تلاوة بصوت");
  });

  test("is exactly the output size for every ratio at scale 1", () => {
    for (const ratio of RATIOS) {
      const { width, height } = OUTPUT_SIZES[ratio];
      const markup = render({ ratio });
      expect(markup).toContain(`width:${width}px`);
      expect(markup).toContain(`height:${height}px`);
    }
  });

  test("keeps the top and bottom safe zone clear on 9:16", () => {
    const markup = render({ ratio: "9:16" });
    expect(markup).toContain(`padding-top:${SAFE_ZONES["9:16"].top}px`);
    expect(markup).toContain(`padding-bottom:${SAFE_ZONES["9:16"].bottom}px`);
  });

  test("uses the plain margin on a square frame", () => {
    const markup = render({ ratio: "1:1" });
    expect(markup).toContain("padding-top:92px");
    expect(markup).toContain("padding-bottom:92px");
  });

  test("sets the chosen font family", () => {
    expect(render({ fontId: "scheherazade-new" })).toContain("Scheherazade New");
    expect(render({ fontId: "noto-naskh-arabic" })).toContain("Noto Naskh Arabic");
  });

  test("keeps every ayah at full strength when none is playing", () => {
    const markup = render({ ayahs: [makeAyah(19), makeAyah(20)] });
    expect(markup).not.toMatch(/data-ayah[^>]*opacity/);
  });

  test("dims every ayah except the one being recited", () => {
    const markup = render({ ayahs: [makeAyah(19), makeAyah(20)], activeAyahKey: "18:20" });
    expect(markup).toMatch(/data-ayah="18:19"[^>]*opacity:0\.35/);
    expect(markup).not.toMatch(/data-ayah="18:20"[^>]*opacity/);
  });

  test("renders each revealed line, hiding the ones not spoken yet without moving the others", () => {
    const markup = render({ reveal: { lines: ["سطر اول", "سطر ثان", "سطر ثالث"], visible: 2 } });
    expect(markup).toContain("سطر اول");
    expect(markup).toMatch(/data-line="2"[^>]*opacity:0/);
    expect(markup).not.toMatch(/data-line="0"[^>]*opacity:0/);
    expect(markup).not.toMatch(/data-line="1"[^>]*opacity:0/);
  });

  test("fades a line in instead of switching it on", () => {
    const markup = render({ reveal: { lines: ["أ", "ب", "ج"], visible: 1 } });
    expect(markup).toMatch(/data-line="0"[^>]*transition:opacity/);
  });

  test("shrinks with scale", () => {
    const markup = render({ scale: 0.5 });
    expect(markup).toContain("width:540px");
    expect(markup).toContain("height:960px");
  });

  test("uses the background image when given", () => {
    const markup = render({ background: makeBackground("/backgrounds/plum.jpg") });
    expect(markup).toContain("/backgrounds/plum.jpg");
  });

  test("quotes the background url so it cannot break out of the style", () => {
    const markup = render({ background: makeBackground("/backgrounds/plum.jpg") });
    expect(markup).toContain("url(&quot;/backgrounds/plum.jpg&quot;)");
  });
});
