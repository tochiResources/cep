# CLI

`@tochii/cep` installs eleven `cep-*` bins. Run them from npm scripts or with `npx`.
Commands that need bundle details (`cep-manifest`, `cep-package`,
`cep-release`, `cep-config`) read `cep.config.*` from the project root. Any
flag you pass overrides the config.

The flag lists are generated from the CLI schemas (`cepCliScopes` in
`@tochii/cep/build/schema`).

| Bin                             | Purpose                                                             |
| ------------------------------- | ------------------------------------------------------------------- |
| [`cep-config`](#cep-config)     | Generate types from, validate and resolve the `cep.*.config` files. |
| [`cep-jsx`](#cep-jsx)           | Bundle ExtendScript entries to ES3.                                 |
| [`cep-lint-es3`](#cep-lint-es3) | Lint host sources for ES3 safety.                                   |
| [`cep-manifest`](#cep-manifest) | Write `CSXS/manifest.xml`.                                          |
| [`cep-modules`](#cep-modules)   | Copy panel Node modules into `dist/node_modules`.                   |
| [`cep-assets`](#cep-assets)     | Copy static assets, or build a sidecar zip.                         |
| [`cep-package`](#cep-package)   | Package the extension: release dir, `.zip`, `.zxp`.                 |
| [`cep-release`](#cep-release)   | Package, plus checksums and a delivery zip.                         |
| [`cep-install`](#cep-install)   | Copy a built extension into the CEP `extensions` folder.            |
| [`cep-dev`](#cep-dev)           | Link the extension for development, with debugging and HMR.         |
| [`cep-matrix`](#cep-matrix)     | Run the browser compatibility matrix.                               |

## `cep-config`

<!--@include: ./parts/cli/cep-config.md-->

## `cep-jsx`

<!--@include: ./parts/cli/cep-jsx.md-->

## `cep-lint-es3`

Exits with code 1 when it finds anything.

<!--@include: ./parts/cli/cep-lint-es3.md-->

## `cep-manifest`

Writes the manifest from `cep.config.*` in `--root`. With no `outPath` it
writes `<root>/CSXS/manifest.xml`, so pass `dist/CSXS/manifest.xml` explicitly.
`--no-manifest` skips generation.

<!--@include: ./parts/cli/cep-manifest.md-->

## `cep-modules`

<!--@include: ./parts/cli/cep-modules.md-->

## `cep-assets`

<!--@include: ./parts/cli/cep-assets.md-->

## `cep-package`

<!--@include: ./parts/cli/cep-package.md-->

## `cep-release`

Runs `buildRelease`. It installs `modules`, writes the manifest and packages
the extension. It then writes `checksums.txt` and a combined delivery zip with
any `releaseAssets`. `--json` prints the result for CI.

<!--@include: ./parts/cli/cep-release.md-->

## `cep-install`

Copies `dist` into `<extensions>/<bundleId>` and writes a `.debug` file for `<bundleId>.panel` on
`--port`. Without `--extensions-dir`, it uses the all-users folder when that's
writable (an elevated shell) and your per-user folder otherwise. Use it to try a
build as a real install. For day-to-day work,
`cep-dev` links instead of copying.

<!--@include: ./parts/cli/cep-install.md-->

## `cep-dev`

See [Development workflow](/guide/development).

<!--@include: ./parts/cli/cep-dev.md-->

## `cep-matrix`

Without `--puppeteer`, it runs static checks on `dist`. With it, it loads the
panel in a real browser for each target. Targets ending in `s` load the source
from `--base-url`, and the others load the built `dist`.

<!--@include: ./parts/cli/cep-matrix.md-->
