# Development workflow

After Effects loads extensions from its CEP `extensions` folder. While you
develop, you want three things: the panel reloading as you edit, the host
script rebuilding, and Chrome DevTools attached to the panel.

## 1. Allow unsigned extensions

CEP only loads unsigned extensions when debug mode is on. Set `PlayerDebugMode`
to `1` for your CSXS version once per machine. For CSXS 11, for example:

::: code-group

```powershell [Windows]
reg add HKCU\Software\Adobe\CSXS.11 /v PlayerDebugMode /t REG_SZ /d 1 /f
```

```sh [macOS]
defaults write com.adobe.CSXS.11 PlayerDebugMode 1
```

:::

Repeat for each `CSXS.<n>` your After Effects versions use.

## 2. Link the extension (`cep-dev`)

```sh
cep-dev --dist dist --id com.acme.myext --scope local --port 8092
```

This runs two steps:

1. **Link.** It symlinks (a junction on Windows) `<extensions>/<bundleId>`
   to your `dist`, so every rebuild is live without copying. `--scope local`
   (the default) is your per-user folder. `--scope global` is the all-users
   folder, which usually needs admin rights.
2. **Debug.** It writes `dist/.debug`, which enables remote debugging on
   `--port` (default `8092`) for `<bundleId>.panel`, or the id given with
   `--debug-id`. Open `http://localhost:8092` in Chrome to inspect the panel.

`cep-dev --unlink` removes the link and the `.debug` file. `--no-link` and
`--no-debug` skip either step. In code: `linkExtension`, `unlinkExtension`,
`writeDebugFile` and `resolveExtensionsDir` from `@tochii/cep/build/dev`.

`cep-package --cep` (or `buildExtension(config, { cepInstall: true })`)
**copies** the packaged extension into the extensions folder instead of linking
it. Use that to test the same tree you'll ship, JSXBIN included.

## 3. Hot-reload the panel

Run Vite's dev server, then point the panel's HTML at it:

```sh
vite                                            # http://127.0.0.1:5173
cep-dev --id com.acme.myext --scope local --dev-server http://127.0.0.1:5173
```

`--dev-server` overwrites the HTML in `dist` with a tiny page that redirects to
the dev server, so the panel inside After Effects gets HMR. The next
`vite build` restores the real HTML. In code:
`writeDevRedirect(distDir, { devServer })`.

Keep Vite's `base` at `/` for the dev server and `./` for builds:

```ts [vite.config.ts]
export default defineConfig(({ command }) => ({
    base: command === 'build' ? './' : '/',
    server: { host: '127.0.0.1', port: 5173, strictPort: true },
}));
```

For UI-only work, open the dev server in a normal browser. `isCepAvailable()`
returns `false` there, so guard host calls with it.

## Host scripts

```sh
cep-jsx --entry index=src/sdk/entry.ts --watch
```

`--watch` (or `watchJsx(options)`) rebuilds `dist/bin` on save. ExtendScript is
loaded when the panel opens, so close and reopen the panel to pick up changes.
For quick experiments without a rebuild, `client.evalJson(script)` evaluates
ad-hoc ExtendScript from the panel's DevTools console.

## One command

AeToOsb's `dev` script (`apps/cep/scripts/dev.ts` in
[AeToOsb](https://github.com/tochiResources/AeToOsb)) puts this together:

1. With `--cep`, a full build plus `cep-dev --scope local`.
2. `cep-jsx --watch` and `vite` in parallel.
3. The panel opened in a browser when After Effects isn't the target.

## Compatibility matrix (`cep-matrix`)

```sh
cep-matrix --dist dist                     # static checks, no browser
cep-matrix --puppeteer --base-url http://127.0.0.1:5173 --targets 120s,57s,49,41,37
```

The static launcher checks the built `dist`: the panel HTML exists, ships the
Chromium 37 polyfills and the non-React fallback, and has its CSS custom
properties inlined. With `--puppeteer` (Puppeteer installed separately), it
loads the panel in real browsers. Targets ending in `s` run the source panel
from the dev server, and the others smoke-test the built bundle. In code:
`runMatrix`, `checkDistArtifacts` and `DEFAULT_MATRIX_TARGETS`.
