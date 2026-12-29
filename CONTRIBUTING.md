# Contributing

Open an issue before a large change. Before a pull request, run:

```bash
bun run check
bun run build
bun run test:e2e
```

The tests need Google Chrome and ffmpeg.

If you change the website in `site/`, run `bun run typecheck`, `bun run build` and `bun run test:browser` there too.

Two rules have no exceptions:

- The files in `data/tanzil` are never edited. A new version of the text comes from [tanzil.net](https://tanzil.net), with its new checksum.
- Nothing copied from the Quran Foundation API goes into the repository: no recordings, no timings, no saved replies. Tests use invented data.

[Development](https://lawha.aliturki.com/docs/development) shows where things are.
