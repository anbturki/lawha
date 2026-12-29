# Website

The home page and docs at [lawha.aliturki.com](https://lawha.aliturki.com), made with Fumadocs on Next.js and exported as static files. Pages live in `content/docs`.

```bash
bun install         # here and in the folder above
bun run dev         # http://127.0.0.1:3585
bun run typecheck
bun run build       # writes out/
```

`DOCS_ORIGIN` sets the address used in link previews. The panel on the home page and the table of settings are read from `../src`, and the pictures from `../docs/screenshots`.

`lib/visits.ts` lists every named event the website reports. `public/visits.js` starts on the real address only.

This folder has its own `bun.lock` and is not part of the package that gets published.
