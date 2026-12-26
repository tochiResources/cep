# {{name}}

An After Effects CEP extension built with [`@tochii/cep`](https://cep.tochi.moe).

- **Panel** (`src/main.ts`) — runs in the CEP Chromium renderer, talks to the host
  through the typed bridge client.
- **Host** (`src/sdk/entry.ts`) — ExtendScript bundled to `dist/bin/index.jsx`,
  registers custom events and installs the bridge.
- **Headless host** (`src/host/index.ts` + `src/sdk/headless.ts`) — an invisible
  `Custom` extension that keeps the bridge alive when the panel is closed.

## Scripts

```sh
yarn dev          # Vite dev server for the panel UI (http://localhost:5173)
yarn build        # build the panel + ExtendScript, write the manifest, package
yarn install:cep  # copy the built extension into the local CEP extensions folder
yarn typecheck    # tsc --noEmit
```

## How it works

1. `yarn build` runs `vite build` (panel HTML/JS), `cep-jsx` (ExtendScript → ES3
   `.jsx`), `cep-manifest` (writes `dist/CSXS/manifest.xml`) and `cep-package`
   (unpacked dir + `.zip`/`.zxp` under `release/`).
2. After Effects loads the extension from the CEP `extensions` folder. The panel
   calls the host with `client.call(event, payload)` (over `cep_dispatch`); the
   host answers with JSON. Host→panel pushes arrive as CSEvents
   (`client.notifications.on(...)`).
3. `cep.config.ts` describes the extension (bundle id/name, paths, JSXBIN, ZXP).

Edit `src/main.ts` and `src/sdk/entry.ts` to start building your extension.
