import { describe, expect, test } from "bun:test";
import { fromSearchParams, renderRequestSchema, toSearchParams, type RenderRequest } from "./render-request";

const GENERATED_ID = "0e6d1a4c-3b2a-4c5d-8e9f-1a2b3c4d5e6f.webp";

function makeRequest(overrides: Partial<RenderRequest> = {}): RenderRequest {
  return {
    surah: 18,
    from: 19,
    to: 19,
    ratio: "9:16",
    reciterId: "7",
    backgroundId: "orpiment",
    dim: "Medium",
    showBrand: true,
    fontId: "amiri-quran",
    ...overrides,
  };
}

describe("renderRequestSchema", () => {
  test("accepts a generated background id", () => {
    expect(renderRequestSchema.safeParse(makeRequest({ backgroundId: GENERATED_ID })).success).toBe(true);
  });

  test("rejects a background id that can inject CSS", () => {
    const hostile = "x);background:url(http://192.168.1.1/anything";
    expect(renderRequestSchema.safeParse(makeRequest({ backgroundId: hostile })).success).toBe(false);
  });

  test("rejects an unknown font", () => {
    expect(renderRequestSchema.safeParse({ ...makeRequest(), fontId: "comic-sans" }).success).toBe(false);
  });

  test("rejects a path-like background id", () => {
    expect(renderRequestSchema.safeParse(makeRequest({ backgroundId: "../../etc/passwd" })).success).toBe(false);
  });
});

describe("frame selection fields", () => {
  test("round trips the ayah, visible line count and active ayah", () => {
    const request = makeRequest({ ayahNumber: 19, visibleLines: 3, activeNumber: 19 });
    expect(fromSearchParams(toSearchParams(request))).toEqual(request);
  });

  test("leaves them out of the url when they are not set", () => {
    const params = toSearchParams(makeRequest());
    expect(params.has("ayah")).toBe(false);
    expect(params.has("visible")).toBe(false);
    expect(params.has("active")).toBe(false);
  });

  test("rejects a negative or fractional value", () => {
    expect(renderRequestSchema.safeParse(makeRequest({ visibleLines: -1 })).success).toBe(false);
    expect(renderRequestSchema.safeParse(makeRequest({ ayahNumber: 1.5 })).success).toBe(false);
    expect(renderRequestSchema.safeParse(makeRequest({ ayahNumber: 0 })).success).toBe(false);
  });

  test("rejects a non-numeric value arriving in the url", () => {
    const params = toSearchParams(makeRequest());
    params.set("visible", "abc");
    expect(fromSearchParams(params)).toBeNull();
  });
});

describe("search params round trip", () => {
  test("keeps every field", () => {
    const request = makeRequest({ backgroundId: GENERATED_ID, showBrand: false });
    expect(fromSearchParams(toSearchParams(request))).toEqual(request);
  });

  test("rejects a hostile background id arriving in the URL", () => {
    const params = toSearchParams(makeRequest());
    params.set("background", "x);background:url(http://evil.test/");
    expect(fromSearchParams(params)).toBeNull();
  });
});
