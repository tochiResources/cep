# CLI

`@tochii/cep` installs eleven `cep-*` bins. Run them from npm scripts or with `npx`.
Commands that need bundle details (`cep-manifest`, `cep-package`,
`cep-release`, `cep-config`) read `cep.config.*` from the project root. Any
flag you pass overrides the config.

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

```sh
cep-config types   [-d <dir>] [-o <outFile>] [-J|--json]
cep-config check   [-d <dir>] [-J|--json]
cep-config resolve [-d <dir>] [-J|--json]
```

- `types` writes `cep.types.gen.ts` (the event payload map and panel-id union)
  and `cep.types.d.ts` (global registries).
- `check` validates that the config files load.
- `resolve` reports which config files were found.

`-d` defaults to the current directory.

## `cep-jsx`

```sh
cep-jsx -e index=src/sdk/entry.ts [-e name=path …] [-o dist/bin] [--alias pkg=path …] [-w|--watch]
```

| Flag                    | Description                                                                            |
| ----------------------- | -------------------------------------------------------------------------------------- |
| `-e, --entry name=path` | An entry to bundle (repeatable). `name` may contain folders (`scripts/launcherUtils`). |
| `-o, --outdir`          | Output directory. Default `dist/bin`.                                                  |
| `--alias pkg=path`      | Resolve a package to a source folder (repeatable).                                     |
| `-w, --watch`           | Rebuild on change.                                                                     |

## `cep-lint-es3`

```sh
cep-lint-es3 -p <file|dir> [-p …] [-x <substring> …]
```

| Flag            | Description                                                            |
| --------------- | ---------------------------------------------------------------------- |
| `-p, --path`    | A file or folder to lint (repeatable). `.ts`/`.tsx` files are scanned. |
| `-d, --dir`     | Same as `--path`.                                                      |
| `-x, --exclude` | Skip paths containing this substring (repeatable).                     |

Exits with code 1 when it finds anything.

## `cep-manifest`

```sh
cep-manifest [outPath] [-r|--root .] [--no-manifest]
```

Writes the manifest from `cep.config.*` in `--root`. With no `outPath` it
writes `<root>/CSXS/manifest.xml`, so pass `dist/CSXS/manifest.xml` explicitly.
`--no-manifest` skips generation.

## `cep-modules`

```sh
cep-modules -s node_modules -t dist/node_modules -m ws [-m …] [--no-deps]
```

| Flag           | Description                                    |
| -------------- | ---------------------------------------------- |
| `-s, --source` | Where to copy from. Default `node_modules`.    |
| `-t, --target` | Where to copy to. Default `dist/node_modules`. |
| `-m, --module` | A package to install (repeatable).             |
| `--no-deps`    | Don't include transitive dependencies.         |

## `cep-assets`

```sh
cep-assets -f src/assets -t dist [-i "fonts/**"] [-x "*.psd"]
cep-assets -z out/release.zip -a ./LICENSE -a ./README.md:docs/README.md [-b <baseDir>]
```

| Flag                              | Description                                |
| --------------------------------- | ------------------------------------------ |
| `-f, --from` / `-t, --to`         | Copy mode: source and destination folders. |
| `-i, --include` / `-x, --exclude` | Glob filters (repeatable).                 |
| `-z, --zip`                       | Zip mode: the zip file to write.           |
| `-a, --asset path[:zipPath]`      | A file to add to the zip (repeatable).     |
| `-b, --base`                      | Base folder for relative asset paths.      |

## `cep-package`

```sh
cep-package [-d dist] [-o extensions] [-n Name] [-i com.example.cep] [-p package.json] \
            [-v 1.0.0] [-t beta] [-s|--suffix-version] [-j off|copy|replace] \
            [--zxp-sign-cmd <path>] [--zxp-cert <p12>] [--zxp-password <pw>] \
            [--zxp-tsa digicert|apple|<url>] [--allow-skip-tsa] [--generate-cert] \
            [--cep] [--cep-dir <dir>]
```

| Flag                          | Description                                                      |
| ----------------------------- | ---------------------------------------------------------------- |
| `-d, --dist`                  | The built extension.                                             |
| `-o, --out`                   | Output root. The release goes to `<out>/<name>/`.                |
| `-n, --name` / `-i, --id`     | Bundle name and id.                                              |
| `-p, --package`               | `package.json` to read the version from.                         |
| `-v, --version` / `-t, --tag` | Override the version and prerelease tag.                         |
| `-s, --suffix-version`        | Append the version and tag to the release name.                  |
| `-j, --jsxbin`                | `off`, `copy` or `replace`.                                      |
| `--zxp-*`                     | Signing overrides (see [ZXP signing](/guide/build#zxp-signing)). |
| `--allow-skip-tsa`            | Retry without a timestamp if the authority can't be reached.     |
| `--generate-cert`             | Create a self-signed certificate when none exists.               |
| `--cep`                       | Also copy the result into the local CEP `extensions` folder.     |
| `--cep-dir`                   | Use this folder instead of the default `extensions` folder.      |

## `cep-release`

```sh
cep-release [-c cep.config.ts] [-r .] [-v 1.0.0] [-t beta] [-s|--suffix-version] \
            [-j off|copy|replace] [-o extensions] [-J|--json]
```

Runs `buildRelease`. It installs `modules`, writes the manifest and packages
the extension. It then writes `checksums.txt` and a combined delivery zip with
any `releaseAssets`. `--json` prints the result for CI.

## `cep-install`

```sh
cep-install -d dist -i com.example.cep [--extensions-dir <dir>] [-p 8092] [--no-debug]
```

Copies `dist` into `<extensions>/<bundleId>` and writes a `.debug` file for `<bundleId>.panel` on
`--port`. Without `--extensions-dir`, it uses the all-users folder when that's
writable (an elevated shell) and your per-user folder otherwise. Use it to try a
build as a real install. For day-to-day work,
`cep-dev` links instead of copying.

## `cep-dev`

```sh
cep-dev -d dist -i com.example.cep [-s local|global] [--extensions-dir <dir>] [-p 8092] \
        [--debug-id <extensionId>] [-u|--dev-server http://127.0.0.1:5173] \
        [--no-link] [--no-debug] [--unlink]
```

| Flag                       | Default           | Description                                                                                                       |
| -------------------------- | ----------------- | ----------------------------------------------------------------------------------------------------------------- |
| `-d, --dist`               | `dist`            | The built extension to link.                                                                                      |
| `-i, --id`                 | `com.example.cep` | The bundle id (folder name under `extensions`).                                                                   |
| `-s, --scope`              | `local`           | `local` is your per-user folder. `global` is all users and usually needs admin rights. Anything else is an error. |
| `--extensions-dir`         |                   | Use this `extensions` folder instead.                                                                             |
| `-p, --port`               | `8092`            | Remote-debugging port written to `.debug`.                                                                        |
| `--debug-id`               | `<id>.panel`      | The extension to debug.                                                                                           |
| `-u, --dev-server`         |                   | Redirect the panel HTML to a Vite dev server (HMR).                                                               |
| `--no-link` / `--no-debug` |                   | Skip linking or the `.debug` file.                                                                                |
| `--unlink`                 |                   | Remove the link and `.debug`.                                                                                     |

See [Development workflow](/guide/development).

## `cep-matrix`

```sh
cep-matrix -d dist [-u|--base-url http://127.0.0.1:5173] [-t 120s,57s,49,41,37] \
           [--puppeteer] [--executable <chrome>] [-j|--json]
```

Without `--puppeteer`, it runs static checks on `dist`. With it, it loads the
panel in a real browser for each target. Targets ending in `s` load the source
from `--base-url`, and the others load the built `dist`.
