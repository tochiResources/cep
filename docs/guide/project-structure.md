# Project structure

A scaffolded project looks like this:

```
my-ext/
├── cep.config.ts          # typed build/packaging config
├── package.json
├── tsconfig.json
├── vite.config.ts         # panel build (Vite)
└── src/
    ├── index.html         # the panel window
    ├── host.html          # the invisible headless host window
    ├── theme.css          # design tokens + panel styles
    ├── main.ts            # panel entry (CEP renderer)
    ├── host/
    │   └── index.ts       # headless host Node layer
    └── sdk/
        ├── entry.ts       # ExtendScript host (bundled to dist/bin/index.jsx)
        └── headless.ts    # headless ExtendScript host (dist/bin/headless.jsx)
```

## The three extensions

The manifest declares three extensions in one bundle:

- **`<bundleId>.launcher`** _(optional)_ — a small launcher panel.
- **`<bundleId>.panel`** — the UI panel (a `Modeless` window).
- **`<bundleId>.host`** — an invisible `Custom` extension that starts on host
  events and keeps the ExtendScript bridge installed even when the UI is closed.

## Panel vs host

|                  | Panel (`src/main.ts`)         | Host (`src/sdk/entry.ts`)    |
| ---------------- | ----------------------------- | ---------------------------- |
| Runs in          | CEP Chromium renderer         | After Effects (ExtendScript) |
| Language         | ES2022 / TS (bundled by Vite) | TS lowered to ES3            |
| Talks via        | `@tochii/cep/panel` client    | `register()` + the bridge    |
| Can use DOM/Node | yes (CEP Node shim)           | no (ES3 only)                |

Keep host files ES3-safe: the ExtendScript bundler lowers them with Babel
(`preset-env` → ES3 + a prelude), and the ES3 lint flags forbidden syntax.

## ExtendScript (ES3) gotchas

The ExtendScript engine is ECMA-262 3rd edition with several quirks the bundler
works around automatically:

- **No `JSON`.** Older ExtendScript builds ship without `JSON`; the ES3 prelude
  installs a polyfill on the _real_ global object. In ExtendScript the top-level
  `this` is the implicit global _function_, not the global namespace, so the
  prelude resolves the global via `$.global` (never `this`).
- **Left-associative `?:`.** ExtendScript parses `a ? b : c ? d : e` as
  `(a ? b : c) ? d : e`. The bundler parenthesizes nested conditionals on the
  final bundle (`a ? b : (c ? d : e)`) so the intended grouping is preserved.
- **No `globalThis`.** Referencing `globalThis` throws; use `$.global`.
- **File I/O needs `open()`.** `File.read()`/`File.write()` return empty / write
  nothing unless the file is opened first (`open('r')` / `open('w')`) and closed.
  Use the host's `readFile(path)` / `writeFile(path, data)`, which open and close
  for you.
- **`Folder.name` is URL-encoded.** A folder named `My Scripts` reports
  `My%20Scripts`; read the raw name from `displayName`/`fsName` instead.
- **`@include`** directives are resolved at build time (they are not passed
  through to ExtendScript).
