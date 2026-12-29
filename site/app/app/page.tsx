import { join } from "node:path";
import type { Metadata } from "next";
import { Suspense } from "react";
import { createFileQuranStore } from "@/quran/file-store";
import { WebApp } from "~/components/web-app/web-app";
import type { SurahChoice } from "~/lib/web-app-params";
import styles from "~/components/web-app/web-app.module.css";

const TITLE = "Make a Quran photo in your browser";
const DESCRIPTION = "Pick verses, a shape, a font and a background, then save a photo or copy the text. Free, without an account.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/app" },
  openGraph: { title: TITLE, description: DESCRIPTION, url: "/app" },
};

const store = createFileQuranStore(join(process.cwd(), "..", "data", "tanzil"));

export default async function Page() {
  const surahs: SurahChoice[] = (await store.listSurahs()).map(({ number, nameArabic, nameSimple, versesCount }) => ({ number, nameArabic, nameSimple, versesCount }));
  return (
    <Suspense fallback={<main className={styles.tool} aria-busy="true" />}>
      <WebApp surahs={surahs} />
    </Suspense>
  );
}
