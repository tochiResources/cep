# Extension config

`@tochii/cep/config` describes an extension in one `cep.config.*` file. It
declares the bundle, its panels, its custom events, and how to build and sign
it. `cep-manifest`, `cep-package`, `cep-release` and `cep-config` find this file
in the project root and read it, so most commands need no flags.

Panels and events usually sit inline. Two optional files let you split them out:

| File                 | Required | Purpose                                                                    |
| -------------------- | -------- | -------------------------------------------------------------------------- |
| `cep.config.*`       | yes      | The extension: bundle, host, paths, panels, events, signing.               |
| `cep.panel.config.*` | no       | Panels only (`export default defineCEPPanels([...])`).                     |
| `cep.event.config.*` | no       | Custom host → panel events only (`export default defineCEPEvents({...})`). |

Any of `.ts`, `.mts`, `.cts`, `.js`, `.mjs`, `.cjs` or `.json` works.

## `defineCEP`

```ts [cep.config.ts]
import { defineCEP, defineCEPEvent } from '@tochii/cep/config';

export default defineCEP({
    bundleId: 'com.acme.myext',
    bundleName: 'MyExt',
    packageJson: true, // bundleVersion + tag from package.json
    host: { name: 'AEFT', version: '17.0', csxsVersion: '10.0' },
    paths: { dist: 'dist', outRoot: 'release' },
    panels: [
        {
            id: 'panel',
            title: 'MyExt',
            type: 'Modeless',
            main: './index.html',
            size: { width: 320, height: 480 },
        },
        {
            id: 'host',
            title: 'MyExt Host',
            type: 'Custom',
            main: './host.html',
            script: './bin/headless.jsx',
            lifecycle: { autoVisible: false, startOn: ['applicationActivate'] },
        },
    ],
    events: {
        'files.changed': defineCEPEvent<{ path: string }>({
            description: 'A watched file changed on disk.',
        }),
    },
});
```

`defineCEP` resolves the bundle fields, maps `panels` to manifest extensions
and returns a `CepProjectConfig`. That is also a valid build `CepConfig`, so you
can pass it straight to `buildExtension` or `buildRelease`
([Build & package](/guide/build#programmatic)).

### Bundle id and version

`bundleId` and `bundleVersion` are required unless you enable `packageJson`. In
that case they come from `package.json`:

| `package.json`                  | Becomes                                                                                                |
| ------------------------------- | ------------------------------------------------------------------------------------------------------ |
| `name`                          | `bundleId`. The npm scope is stripped and the rest slugified (`@acme/my-ext` → `my-ext`).              |
| `version`                       | `bundleVersion` (the numeric part) and `tag` (the prerelease part: `1.2.0-beta.1` → `1.2.0` + `beta`). |
| `homepage`, `author`, `license` | Package metadata.                                                                                      |

A value you set explicitly always wins. Point at another file with
`packageJson: { path: '../../package.json' }`. AeToOsb does this to version
the extension from its monorepo root.

### Host

`host` sets the manifest's `<Host>` and `<RequiredRuntime>`. The defaults target
the oldest CEP host:

| Field              | Default | Notes                                                                          |
| ------------------ | ------- | ------------------------------------------------------------------------------ |
| `host.name`        | `AEFT`  | The host app id (After Effects).                                               |
| `host.version`     | `12.0`  | Lowest host version (CC 2014).                                                 |
| `host.csxsVersion` | `5.0`   | CSXS runtime. Raise it when you need a newer Node/Chromium (CEP 10 is `10.0`). |

## Panels

| Field       | Required        | Description                                                                      |
| ----------- | --------------- | -------------------------------------------------------------------------------- |
| `id`        | yes             | Short id, unique in the bundle. The manifest id becomes `<bundleId>.<id>`.       |
| `title`     | yes             | Window title.                                                                    |
| `type`      | yes             | `Panel` (dockable), `Modeless`, `ModalDialog` or `Custom` (invisible).           |
| `main`      | yes             | `MainPath`: the panel HTML, relative to `dist`.                                  |
| `size`      | except `Custom` | `{ width, height }`.                                                             |
| `script`    | no              | `ScriptPath`: the ExtendScript loaded with the panel. Default `./bin/index.jsx`. |
| `menu`      | no              | Window-menu label. Defaults to `title` for `Panel`, none otherwise.              |
| `lifecycle` | no              | `{ autoVisible, startOn }`. `autoVisible` defaults to `false` for `Custom`.      |

A `Custom` panel with `autoVisible: false` and `startOn` events is a
**headless host**: an invisible extension that loads its `script` when After
Effects starts. Use it to keep the bridge installed while the UI is closed.

`startOn` accepts short (`applicationActivate`) and fully-qualified
(`com.adobe.csxs.events.ApplicationActivate`) event names. Some After Effects
versions only honour the fully-qualified form, so AeToOsb lists both.

`defineCEPPanel(panel)` / `defineCEPPanels([...])` only add type checking;
plain objects work too.

## Events

```ts [cep.config.ts]
events: {
    'files.changed': defineCEPEvent<{ path: string }>(),
},
```

`defineCEPEvent<T>()` carries the payload type of a custom host → panel
notification. `cep-config types` turns the map into global typings. The
description becomes the generated JSDoc.

## Build options

`defineCEP` also takes every build option: `paths`, `jsxbin`, `zxp`, `modules`,
`releaseAssets`, `manifest` and `suffixVersion`. The
[Build config reference](/reference/build-config) lists them all. The common
ones:

```ts [cep.config.ts]
paths: { dist: 'dist', outRoot: 'release', nodeModules: 'node_modules' },
modules: ['ws'],                 // Node modules copied into dist/node_modules
jsxbin: 'off',                   // 'copy' | 'replace' to ship JSXBIN
zxp: { tsa: 'digicert', generateCert: true },
releaseAssets: ['./LICENSE'],    // extra files for the release zip
```

## Generating types

`cep-config types` reads the config and writes two files next to it:

- `cep.types.gen.ts` holds the runtime `cepEvents` map and the `CepPanelId`
  union.
- `cep.types.d.ts` holds the global registries (`CepCustomEvents`,
  `CepPanelId`, `CepBundleId`). Add it to your `tsconfig.json` `include`, and
  `client.notifications.on(...)` knows your custom events everywhere.

```sh
cep-config types           # writes cep.types.gen.ts + cep.types.d.ts
cep-config check           # validate that the config files load
cep-config resolve --json  # which config files were found
```

Run `cep-config types` before `tsc`. The template's `typecheck` and `build`
scripts do.

## Loading configs yourself

```ts
import { loadCepConfig, resolveCepConfig } from '@tochii/cep/config';

const config = await resolveCepConfig(process.cwd()); // cep.config + panel + event configs, merged
```

`loadCepPanelConfig` and `loadCepEventConfig` load the split files on their
own. `findConfigFile` and `CONFIG_FILES` are available from
`@tochii/cep/build/gen`.
