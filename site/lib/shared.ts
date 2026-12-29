import { createGetUrl } from "fumadocs-core/source";

export const appName = "Lawha";
export const appDescription =
  "Make Quran shorts on your own computer: pick verses, a reciter and a background, and save a video, a photo or text. Open source.";
export const docsRoute = "/docs";
export const docsImageRoute = "/og/docs";
export const siteOrigin = process.env.DOCS_ORIGIN ?? "http://127.0.0.1:3585";

export const gitConfig = {
  user: "anbturki",
  repo: "lawha",
  branch: "main",
};
export const repositoryUrl = `https://github.com/${gitConfig.user}/${gitConfig.repo}`;
export const npmUrl = "https://www.npmjs.com/package/@aliturki/lawha";

const getImageUrl = createGetUrl(docsImageRoute);

export function getPageImageUrl(page: { slugs: string[]; locale?: string }) {
  const segments = [...page.slugs, "image.png"];

  return { segments, url: getImageUrl(segments, page.locale) };
}
