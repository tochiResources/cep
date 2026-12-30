# Build & package

The build toolkit ships inside `@tochii/cep` in two forms: the `cep-*` CLIs, and
typed helpers under `@tochii/cep/build/*`. A build has five steps:

| Step                         | CLI            | Helper                                               | Output                        |
| ---------------------------- | -------------- | ---------------------------------------------------- | ----------------------------- |
| 1. Panel                     | `vite build`   | `cepCss` (`build/css`), `cepCompat` (`build/compat`) | `dist/*.html`, `dist/assets/` |
| 2. Host                      | `cep-jsx`      | `buildJsx` (`build/jsx`)                             | `dist/bin/*.jsx` (ES3)        |
| 3. Manifest                  | `cep-manifest` | `buildManifest` (`build/manifest`)                   | `dist/CSXS/manifest.xml`      |
| 4. Node modules _(optional)_ | `cep-modules`  | `installModules` (`build/modules`)                   | `dist/node_modules/`          |
| 5. Package                   | `cep-package`  | `packageExtension` (`build/package`)                 | release dir, `.zip`, `.zxp`   |

`cep-release` (`buildRelease`) runs packaging plus checksums and a delivery zip,
for CI. Each CLI's flags are in the [CLI reference](/reference/cli).

## As scripts

```json [package.json]
{
    "scripts": {
        "types": "cep-config types",
        "build": "npm run types && vite build && npm run build:jsx && cep-manifest dist/CSXS/manifest.xml && cep-package",
        "build:jsx": "cep-jsx --entry index=src/sdk/entry.ts --entry headless=src/sdk/headless.ts"
    }
}
```

`cep-manifest` and `cep-package` read `cep.config.*`, so they need no bundle
flags. Any flag you pass overrides the config.

## Programmatic

The scaffolded template builds from a script instead:

```ts [scripts/build.ts]
import { buildExtension } from '@tochii/cep/build/config';
import { buildJsx } from '@tochii/cep/build/jsx';

import config from '../cep.config.js';

await buildJsx({
    entryPoints: { index: 'src/sdk/entry.ts', headless: 'src/sdk/headless.ts' },
    outdir: 'dist/bin',
});

// Writes the manifest, then packages (JSXBIN + ZXP signing included).
const result = buildExtension(config, { cepInstall: process.argv.includes('--cep') });
console.log(`built ${result.package.releaseName} -> ${result.package.releaseDir}`);
```

`buildExtension(config, options)` takes `root` (default `cwd`),
`writeManifest` (default `true`) and `cepInstall`, which also copies the
result into your CEP `extensions` folder.

## 1. The panel (Vite)

CEP renders panels in an old Chromium: 37 on CEP 5 / AE CC 2014. Build for it,
and run CSS through `cepCss`. It inlines CSS custom properties and lowers
modern syntax that Chromium 37 doesn't parse.

Add `cepCompat` when the panel or a bundled worker imports Node-oriented
dependencies (for example the osb-toolkit WASM SDK). It rewrites their
`createRequire(import.meta.url)` and top-level `await import("node:module")`
probes to CEP's host `require`, including minified output, so neither the panel
build nor a CommonJS worker build keeps top-level await or `import.meta.url`.
It also splits minified derived-class `super(...), ...` comma expressions
before old Chromium target lowering, avoiding invalid nested `super` calls in
the generated chunks.

```ts [vite.config.ts]
import { resolve } from 'node:path';

import { defineConfig } from 'vite';

import { cepCompat } from '@tochii/cep/build/compat';
import { cepCss, loadThemeTokens } from '@tochii/cep/build/css';

const srcRoot = resolve(import.meta.dirname, 'src');

export default defineConfig({
    base: './', // CEP loads the extension over file://
    root: srcRoot, // so index.html lands at dist/index.html, where MainPath expects it
    plugins: [cepCompat()],
    css: {
        postcss: {
            plugins: [cepCss({ customProperties: loadThemeTokens(resolve(srcRoot, 'theme.css')) })],
        },
    },
    build: {
        outDir: resolve(import.meta.dirname, 'dist'),
        target: 'chrome37',
        rollupOptions: {
            input: { main: resolve(srcRoot, 'index.html'), host: resolve(srcRoot, 'host.html') },
        },
    },
});
```

`base: './'` matters: an absolute `/assets/...` URL resolves to the drive root
under `file://`, and the panel loads blank. Raise `target` (and `cepCss`'s
`chromeFloor`) if your `host.csxsVersion` guarantees a newer Chromium.

## 2. The host (`cep-jsx`)

`cep-jsx` bundles each ExtendScript entry with esbuild. Babel then lowers it to
ES3 and adds the ES3 prelude (a `JSON` polyfill and similar).

```sh
cep-jsx --entry index=src/sdk/entry.ts \
        --entry scripts/launcherUtils=src/sdk/launcher.ts \
        --alias @acme/core=../core/src \
        --outdir dist/bin
```

- `--entry name=path` is repeatable, and `name` may contain folders.
- `--alias` maps a package to a source folder, for workspace packages that
  aren't built.
- `--watch` rebuilds on change ([`watchJsx`](/guide/development#host-scripts)).
- In code: `buildJsx({ entryPoints, outdir, alias, define, banner })`.

If a bundle throws while it loads (before `installBridge()` runs), it records
the error on `$.global.__cep_load_error` as `{ line, message, fileName }` and
rethrows it. The [panel client](/guide/bridge#panel-side) reports that error rather
than an empty reply.

### ES3 lint

The bundler lowers syntax but can't add missing globals. `cep-lint-es3` flags
ES3-unsafe code in your host sources before After Effects does: `Set`, `Map`,
`Promise`, `Symbol`, `globalThis`, `console`, timers, `fetch`,
`Object.freeze`, `Array.prototype.at`, `class … extends` and similar. The ES3
prelude only approximates `Object.defineProperty`, `defineProperties`,
`getPrototypeOf` and `setPrototypeOf` (enough for Babel's class helpers to load),
so the lint flags those too.

Give it the same entries as `cep-jsx`, and it lints every local file they import,
including files reached only through a re-export:

```sh
cep-lint-es3 --entry index=src/sdk/entry.ts --exclude csinterface
```

`--path` adds files or folders explicitly.

It exits non-zero on findings, so it can gate CI. In code, use
`lintEs3Files(paths, excludes)` or `lintEs3Source(code, file)`.

## 3. The manifest (`cep-manifest`)

```sh
cep-manifest dist/CSXS/manifest.xml
```

This writes `CSXS/manifest.xml` from `cep.config.*`: the bundle id and version,
host and runtime, and one `<Extension>` per panel. Set
`manifest: { generate: false }` (or pass `--no-manifest`) to keep a
hand-written manifest. In code: `buildManifest(options)`, or
`defaultExtensions()` / `headlessExtension(bundleId)` for the stock panels.

## 4. Node modules (`cep-modules`)

The CEP Node layer resolves `require()` from the extension folder, not your
project, so copy the runtime modules the panel needs into `dist/node_modules`:

```sh
cep-modules --source node_modules --target dist/node_modules --module ws
```

Transitive dependencies are included (`--no-deps` turns that off).
Alternatively, list them in `cep.config.ts` (`modules: ['ws']`).
`buildExtension` and `cep-release` install them before packaging; plain
`cep-package` doesn't, so run `cep-modules` first.

## 5. Package (`cep-package`)

```sh
cep-package           # everything from cep.config.*
cep-package --cep     # …and install into the local CEP extensions folder
```

Packaging copies `dist` to `<outRoot>/<bundleName>/<bundleId>/` and applies
JSXBIN to that copy. It then writes `<bundleId>.zip` and a `<bundleId>.zxp`,
signed when it can be. `--suffix-version` appends the version and tag to the
release name.

### JSXBIN

`jsxbin: 'copy'` ships `.jsxbin` next to the `.jsx`. `'replace'` ships only
`.jsxbin` and rewrites the manifest's `ScriptPath`s to match. The readable
`.jsx` always stays in `dist` for development. Compiling needs a `jsxbin`
binary: set `JSXBIN_BIN`, or pass a compiler to `applyJsxbin`.

### ZXP signing

CEP won't install an unsigned `.zxp`. Configure signing in the config:

```ts [cep.config.ts]
zxp: {
    tsa: 'digicert',               // timestamp authority: 'digicert' | 'apple' | URL
    cert: 'cert.p12',              // a real certificate…
    password: process.env.ZXP_PASSWORD,
    // …or generate a self-signed one once and reuse it:
    // generateCert: true,
    // certDetails: { organization: 'Acme', name: 'MyExt' },
}
```

Precedence:

1. `zxp.cert`/`zxp.password`
2. the `ZXP_CERT`/`ZXP_PASSWORD` environment variables
3. a generated self-signed certificate (`generateCert: true`)

Without any of these, the `.zxp` is an unsigned copy of the `.zip`, and the
CLI reports `unsigned — no-cert`. `ZXPSignCmd` is bundled with `@tochii/cep`; set
`ZXPSIGNCMD` or `zxp.signCmd` to use your own.

## Static assets

Files the bundler doesn't touch (fonts, presets, sample projects) go in with
`cep-assets`:

```sh
cep-assets --from src/assets --to dist --include "fonts/**" --exclude "*.psd"
cep-assets --zip release/extras.zip --asset ./LICENSE --asset ./README.md:docs/README.md
```

In code: `copyAssets({ from, to, include, exclude })` and
`copyZipAssets({ zipPath, assets })`.

## Releases (`cep-release`)

```sh
cep-release --suffix-version --json
```

`buildRelease` packages the extension and writes `checksums.txt` (SHA-256 of the
`.zip` and `.zxp`). It then builds a combined delivery zip with the artifacts,
the checksums and any `releaseAssets`, ready for a CI job to upload. AeToOsb
uses `releaseAssets` to ship its native After Effects plug-ins alongside the
extension.
