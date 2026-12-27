# Host API & SDK

Host code runs inside After Effects' ExtendScript engine and is bundled to ES3
by `cep-jsx`. Import only these two subpaths there:

- **`@tochii/cep/host`**: the bridge, notifications, the `Host` abstraction,
  headless status, plus ES3-safe utilities and crypto.
- **`@tochii/cep/sdk`**: `createSdkClient`, an extendable SDK object, and
  layer/project-item classification.

Both bring in After Effects DOM typings (from
[`types-for-adobe`](https://github.com/docsforadobe/Types-for-Adobe), AE 26.0)
by reference. `app`, `CompItem`, `AVLayer` and the rest are typed as soon as you
import either one.

## The `Host` abstraction

Wrap After Effects and the file system in `getHost()` instead of touching
globals directly. Host code stays testable, because tests swap in a mock with
`setHost()`:

```ts
import { getHost } from '@tochii/cep/host';

const host = getHost();

host.app.project.file; // the After Effects `Application`
host.os; // `$.os`
host.userData; // decoded user-data folder (also myDocuments, temp)
host.readFile(path); // opens/reads/closes; null when missing
host.writeFile(path, text); // creates or truncates
host.file(path); // HostFile, host.folder(path): HostFolder
host.alert(message, 'Title');
host.callSystem('whoami');
host.evalFile(path);
```

```ts [tests/host.test.ts]
import { setHost } from '@tochii/cep/host';

// Any object implementing `Host` (app, os, readFile, writeFile, …).
setHost(myMockHost);
// … exercise your handlers …
setHost(null); // back to the real host
```

## Registering your modules

Group related events in a `register…Events()` function per feature, and call
them all from one `install()` that every ExtendScript entry shares:

```ts [src/sdk/modules/files.ts]
import { fail, getHost, register } from '@tochii/cep/host';

export function registerFileEvents(): void {
    register<{ path: string }>('files.read', ({ path }) => {
        const contents = getHost().readFile(path);
        return contents === null ? fail('not_found', path + ' does not exist') : { contents };
    });
}
```

```ts [src/sdk/install.ts]
import { install as installCep } from '@tochii/cep/host';

import { registerFileEvents } from './modules/files.js';

export function install(): void {
    registerFileEvents();
    installCep(); // built-in host.* / headless.* events + cep_dispatch
}
```

`listEvents()` and `hasEvent(name)` list what's registered (the panel's
`client.host.events()` calls the same thing). `dispatchPayload(event, payload)`
runs a handler directly, which is handy in unit tests.

## The headless host

A `Custom` panel with `startOn` events loads its `ScriptPath` when After
Effects starts and keeps the bridge alive with the UI closed
([config](/guide/config#panels)). `headless.ping` reports it:

```ts
import { setHeadlessStatusProvider } from '@tochii/cep/host';

// Merge extra state into headless.ping's answer (currently `sync`).
setHeadlessStatusProvider(() => ({ sync: currentSyncStatus() }));
```

The panel reads it with `await client.headless.ping()`, which returns
`{ ready, mode: 'headless', os, sync? }`.

## `@tochii/cep/sdk`

`createSdkClient()` gathers the host-side framework API in one plain object.
Spread it to build your project's own SDK:

```ts
import { createSdkClient as createCepSdkClient } from '@tochii/cep/sdk';

export function createSdkClient(options = {}) {
    return { ...createCepSdkClient(options), files: myFileModule, render: myRenderModule };
}
```

| Member                                                                                             | What it is                                                   |
| -------------------------------------------------------------------------------------------------- | ------------------------------------------------------------ |
| `version`                                                                                          | The installed host-script version.                           |
| `host`                                                                                             | `info`, `project`, `version`, `events`, `alert`, `register`. |
| `headless`                                                                                         | `status`, `register`.                                        |
| `bridge`                                                                                           | `register`, `dispatch`, `dispatchPayload`, `listEvents`.     |
| `notify`                                                                                           | `notify`, `progress`, `log`, `error`, `message`.             |
| `getLayerKind`, `getLayerType`, `getItemKind`                                                      | Classify layers and project items.                           |
| `globalConstructors`, `layerTypeSplit`, `fileExt`, `fileName`, `globalScope`, `getHost`, `setHost` | Helpers.                                                     |

### Classifying layers

```ts
import { getLayerKind, globalConstructors, LAYER_KINDS } from '@tochii/cep/sdk';

const ctors = globalConstructors(); // CompItem, FootageItem, TextLayer, … from the global scope
const kind = getLayerKind(layer, ctors); // 'Composition' | 'Shape' | 'Text' | 'Image' | …
```

`LAYER_KINDS` lists every token (`Composition`, `Shape`, `Text`, `NullLayer`,
`Adjustment`, `Camera`, `Light`, `Solid`, `Image`, `Video`, `Audio`, …).
Passing the constructors in, rather than reading globals, keeps
classification testable outside After Effects.

## ES3-safe utilities

`@tochii/cep/host` also exports small helpers written to survive ExtendScript:

| Area              | Exports                                                                                                                                      |
| ----------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| Paths             | `decodePath`, `isAbsolutePath`, `normalizeRelativePath`, `toProjectRelative`                                                                 |
| Strings & numbers | `replaceAll`, `replaceBackslash`, `escapeRegExp`, `round`, `milliseconds`, `clampMinMax`, `clampMax`, `toNumberOrNull`                       |
| Colour            | `rgbToHex`, `rgbColor` (AE 0–1 floats → `#rrggbb`), `componentToHex`                                                                         |
| Collections       | `arrayIncludes`, `removeDuplicates`, `groupBy`, `createStringSet` (a `Set` stand-in)                                                         |
| Environment       | `globalScope()` (`$.global`), `readAeVersion()`, `osCheck`, `getTimeOrDate`, `hostVersion()`                                                 |
| Crypto            | `seal`/`open`, `sealString`/`openString`, `sha256`, `hmacSha256`, base64/UTF-8 codecs. See [Sync & encryption](/guide/sync#the-crypto-core). |

## Error handling

A handler that throws becomes a `handler_error` response, and the host shows a
native alert titled with `errorTitle` (set through `installBridge`). For
expected failures, return `fail(code, message)` instead: no alert, and the
panel's `client.call` throws a [`BridgeError`](/guide/bridge#panel-side) you can catch.
