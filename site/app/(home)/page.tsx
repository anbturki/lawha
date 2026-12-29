import { join } from "node:path";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { createFileQuranStore } from "@/quran/file-store";
import { Board, type Passage } from "~/components/home/board";
import { Command } from "~/components/home/command";
import { Gallery, PictureWall } from "~/components/home/gallery";
import styles from "~/components/home/home.module.css";
import { npmUrl, repositoryUrl } from "~/lib/shared";
import editorDark from "../../../docs/screenshots/editor-dark.webp";
import editorLight from "../../../docs/screenshots/editor-light.webp";

const EDITOR_ALT = "The Lawha editor: verses, reciter, font, shape and background on the left, and the finished panel on the right";

const store = createFileQuranStore(join(process.cwd(), "..", "data", "tanzil"));

async function passage(surah: number, from: number, to: number): Promise<Passage> {
  const { nameSimple, nameArabic } = await store.getSurah(surah);
  const verses = from === to ? String(from) : `${from}-${to}`;
  return { label: `${nameSimple} ${verses}`, surahNameArabic: nameArabic, ayahs: await store.getAyahs({ surah, from, to }) };
}

export default async function Page() {
  const passages: [Passage, ...Passage[]] = [await passage(94, 5, 6), await passage(20, 25, 28), await passage(2, 286, 286)];
  return (
    <main className={styles.home}>
      <section className={styles.hero}>
        <div className={styles.intro}>
          <h1>Make Quran shorts on your own computer</h1>
          <p>Pick the verses, a reciter and a background. Lawha saves a video, a photo or plain text, ready to post.</p>
          <div className={styles.start}>
            {/* A full page load, so that the rules in worker.js for this page apply to it. */}
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
            <a href="/app" className={styles.open}>
              Open Lawha
            </a>
            <Command text="npx @aliturki/lawha" place="hero" />
          </div>
          <p className={styles.small}>
            Photos and text work here, in your browser. Videos need the installed version and <a href="https://nodejs.org">Node.js</a> 22 or newer. <Link href="/docs/get-started">Get started</Link>
          </p>
          <p className={styles.meaning}>
            <span lang="ar" dir="rtl">
              لوحة
            </span>
            A lawha is a panel: a piece of writing made to hang on a wall.
          </p>
        </div>
        <Board passages={passages} />
      </section>

      <section className={styles.outputs} data-place="outputs">
        <h2>What it makes</h2>
        <p>These are untouched exports. Every background is drawn by Lawha, and you can add your own photos.</p>
        <Suspense fallback={<PictureWall />}>
          <Gallery />
        </Suspense>
      </section>

      <section className={styles.text}>
        <h2>The words stay as they are</h2>
        <div className={styles.columns}>
          <p>
            The text is the Uthmani text of the <a href="https://tanzil.net">Tanzil Project</a>, letter for letter. Lawha compares it with a fixed checksum each time it starts, and refuses to run if one byte is different.
          </p>
          <p>
            In a video, lines appear as they are recited. Where the word timings of a recording do not match the words of a verse, Lawha shows the whole verse at once. It never guesses.
          </p>
        </div>
      </section>

      <section className={styles.app} data-place="app">
        <h2>One window</h2>
        <p>Read any page of the Quran, click a verse, and choose how it looks. It runs on your computer and only your computer can open it.</p>
        <Image className={styles.onLight} src={editorLight} alt={EDITOR_ALT} />
        <Image className={styles.onDark} src={editorDark} alt={EDITOR_ALT} />
      </section>

      <section className={styles.needs} data-place="needs">
        <h2>What you need</h2>
        <table>
          <thead>
            <tr>
              <th scope="col">To make</th>
              <th scope="col">You need</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <th scope="row">Text</th>
              <td>Nothing else</td>
            </tr>
            <tr>
              <th scope="row">Photo</th>
              <td>Google Chrome or Edge. Setup can download a small browser if you have neither</td>
            </tr>
            <tr>
              <th scope="row">Video</th>
              <td>
                A browser, ffmpeg, and your own free keys from Quran Foundation. <Link href="/docs/keys">How to get the keys</Link>
              </td>
            </tr>
          </tbody>
        </table>
      </section>

      <footer className={styles.footer} data-place="footer">
        <p>
          Quran text: <a href="https://tanzil.net">Tanzil Project</a>. Recitations: <a href="https://quran.foundation">Quran Foundation</a>.
        </p>
        <p>
          <Link href="/docs">Docs</Link>
          <a href={repositoryUrl}>GitHub</a>
          <a href={npmUrl}>npm</a>
          <a href={`${repositoryUrl}/blob/main/LICENSE`}>Apache-2.0</a>
        </p>
      </footer>
    </main>
  );
}
