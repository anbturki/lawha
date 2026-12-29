import { describe, expect, test } from "bun:test";
import { createEditorState, setFrom, setTo, toggleBrand } from "./editor-state";

const INITIAL = { surah: 18, ayah: 19, versesCount: 110, reciterId: "7", fontId: "amiri", ratio: "9:16", hasAudio: true } as const;

describe("editor state", () => {
  test("opens on the clicked ayah with defaults", () => {
    const state = createEditorState(INITIAL);
    expect(state.from).toBe(19);
    expect(state.to).toBe(19);
    expect(state.ratio).toBe("9:16");
    expect(state.kind).toBe("video");
    expect(state.showBrand).toBe(true);
    expect(state.backgroundId).toBe("orpiment");
  });

  test("opens on photo when there are no keys for audio", () => {
    expect(createEditorState({ ...INITIAL, hasAudio: false }).kind).toBe("photo");
  });

  test("shows one ayah at a time by default", () => {
    expect(createEditorState(INITIAL).display).toBe("single");
  });

  test("starts with the font it was opened with", () => {
    expect(createEditorState(INITIAL).fontId).toBe("amiri");
  });

  test("moves the end up when the start passes it", () => {
    const state = setFrom(createEditorState({ ...INITIAL, ayah: 21 }), 25);
    expect(state.from).toBe(25);
    expect(state.to).toBe(25);
  });

  test("moves the start down when the end goes below it", () => {
    const state = setTo(createEditorState(INITIAL), 3);
    expect(state.from).toBe(3);
    expect(state.to).toBe(3);
  });

  test("keeps both ends within 1..versesCount", () => {
    const low = setFrom(createEditorState(INITIAL), 0);
    expect(low.from).toBe(1);
    const high = setTo(createEditorState(INITIAL), 500);
    expect(high.to).toBe(110);
  });

  test("toggles the brand switch", () => {
    const state = toggleBrand(createEditorState(INITIAL));
    expect(state.showBrand).toBe(false);
  });
});
