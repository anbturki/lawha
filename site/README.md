# Website

The home page, the docs and the photo maker at [lawha.aliturki.com](https://lawha.aliturki.com), made with Fumadocs on Next.js and exported as static files. Pages live in `content/docs`.

```bash
bun install          # here and in the folder above
bun run dev          # http://127.0.0.1:3585
bun run typecheck
bun run build        # writes out/
bun run test:browser # the page at /app in Chrome, Safari's engine and Firefox. Build first
```

`DOCS_ORIGIN` sets the address used in link previews. The panel on the home page and the table of settings are read from `../src`, and the pictures from `../docs/screenshots`.

`lib/visits.ts` lists every named event the website reports. `public/visits.js` starts on the real address only.

The photo maker at `/app` has no server. `components/web-app` holds the page, and the drawing itself is in `../src/render`: the browser lays out the same card as the installed app, and `paint-card.ts` copies it to a canvas word by word. `worker.js` adds the content policy of that page, and `tests/serve.ts` serves `out/` with it.

For the tests, `bunx playwright-core install webkit firefox` gets the two other browsers once. `TEST_BROWSERS=chromium` runs only one.

After a change of a verse font, run `bun run measure:shaping` in the folder above.

This folder has its own `bun.lock` and is not part of the package that gets published.
