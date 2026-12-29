# Lawha (لوحة)

Make Quran shorts on your own computer. Pick the verses, a reciter and a background, and save a video, a photo or plain text.

Only need a photo or text? [Open Lawha in your browser](https://lawha.aliturki.com/app), with nothing to install.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/anbturki/lawha/main/docs/screenshots/editor-dark.webp">
  <img alt="The Lawha editor: verses, reciter, font, shape and background on the left, and a finished panel with a verse of Ash-Sharh on the right" src="https://raw.githubusercontent.com/anbturki/lawha/main/docs/screenshots/editor-light.webp">
</picture>

## Run it

You need [Node.js](https://nodejs.org) 22 or newer, and Google Chrome or Edge. Without a browser, setup can download one.

```bash
npx @aliturki/lawha          # asks a few questions the first time, then opens
npx @aliturki/lawha setup    # change your keys, name, logo and other settings
npx @aliturki/lawha check    # see whether everything it needs is there
```

| To make | You also need |
| --- | --- |
| Photo or text | Nothing. No account, no keys |
| Video | ffmpeg, and [your own free keys](https://lawha.aliturki.com/docs/keys) from Quran Foundation |

This is an alpha version: settings and commands can still change. It is tested on macOS. Windows and Linux are not tested by hand yet.

## What it makes

| 9:16 | 4:5 | 1:1 | On a phone |
| --- | --- | --- | --- |
| <img width="180" alt="Ash-Sharh 94:5-6 in yellow on a soot black panel with a ruled border" src="https://raw.githubusercontent.com/anbturki/lawha/main/docs/screenshots/export-9x16.webp"> | <img width="200" alt="Al-Baqarah 2:152 in white on a dark panel framed with marbled paper" src="https://raw.githubusercontent.com/anbturki/lawha/main/docs/screenshots/export-4x5.webp"> | <img width="220" alt="Al-Ikhlas 112:1-4 in black on pale green paper with a gold border" src="https://raw.githubusercontent.com/anbturki/lawha/main/docs/screenshots/export-1x1.webp"> | <img width="160" alt="The editor on a phone: the panel on top, the choices below it" src="https://raw.githubusercontent.com/anbturki/lawha/main/docs/screenshots/phone.webp"> |

## The words stay as they are

The text is the Uthmani text of the [Tanzil Project](https://tanzil.net), exactly as published. Lawha compares it with a fixed checksum when it starts, and refuses to run if one byte is different. When the word timings of a recording do not match a verse, the whole verse is shown at once. [More about the text](https://lawha.aliturki.com/docs/quran-text).

## Read more

[Every setting](https://lawha.aliturki.com/docs/configuration), [commands](https://lawha.aliturki.com/docs/commands), [problems](https://lawha.aliturki.com/docs/problems), [privacy](https://lawha.aliturki.com/docs/security) and [limits](https://lawha.aliturki.com/docs#what-it-leaves-out).

## Develop

You need [Bun](https://bun.sh) 1.4 or newer.

```bash
bun install
bun run dev      # http://127.0.0.1:3580
```

[Development](https://lawha.aliturki.com/docs/development) shows where things are. See [CONTRIBUTING.md](CONTRIBUTING.md) before you send a change.

## Licence

[Apache-2.0](LICENSE) for the code. The Quran text is from the Tanzil Project under [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) and must not be changed. The fonts have their own licences. [NOTICE](NOTICE) names everything. Recitations are not included: they come from [Quran Foundation](https://quran.foundation) with your own keys.
