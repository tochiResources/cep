# Runtime helpers

`@tochii/cep/runtime` collects panel-side helpers extracted from real
extensions. Each one has its own subpath, so you only bundle what you import:

| Subpath             | For                                                             |
| ------------------- | --------------------------------------------------------------- |
| `runtime/patches`   | CEP integration fixes (navigation, drag-and-drop, tooltips).    |
| `runtime/polyfills` | `requestAnimationFrame`, `matchMedia`, `fetch` for Chromium 37. |
| `runtime/features`  | Feature detection and a supported / unsupported gate.           |
| `runtime/lifecycle` | Clean teardown when the panel closes.                           |
| `runtime/log`       | File logging (`cep.log`, `errors.log`).                         |
| `runtime/node`      | Safe access to CEP's Node `require`.                            |
| `runtime/sync`      | The sync layer. See [Sync & encryption](/guide/sync).           |

`@tochii/cep/runtime` re-exports all of them (sync as the `sync` namespace).
None of them depend on the host.

A typical panel entry:

```ts [src/main.ts]
import { installPanelTeardown } from '@tochii/cep/runtime/lifecycle';
import { installLogging } from '@tochii/cep/runtime/log';
import { applyCepPatches } from '@tochii/cep/runtime/patches';
import { installPolyfills } from '@tochii/cep/runtime/polyfills';

installLogging();
installPolyfills();
applyCepPatches();
installPanelTeardown();
```

## Patches

```ts
import { applyCepPatches } from '@tochii/cep/runtime/patches';

applyCepPatches();
applyCepPatches(undefined, { nativeTooltips: false }); // e.g. a tiny launcher panel
```

Stops a dropped file from navigating the panel away, and blocks Backspace and
`Cmd+[`/`]` history navigation (which otherwise blanks the panel). It also gives
`title` attributes a styled tooltip. Pass `nativeTooltips: false` on panels too
small for the overlay; AeToOsb's 106 × 44 launcher does.

## Polyfills

```ts
import { installPolyfills } from '@tochii/cep/runtime/polyfills';

const installed = installPolyfills(); // e.g. ['requestAnimationFrame', 'fetch']
```

CEP 5's Chromium 37 has no `fetch`, and some hosts lack a working
`requestAnimationFrame` or `matchMedia`. `installPolyfills` adds only what's
missing and returns what it installed. They're also available one at a time:
`installFetch` (XHR-backed), `installRequestAnimationFrame` and
`installMatchMedia`.

`safeWatch(fs, path, listener)` watches a file with `fs.watch` when available,
falls back to `fs.watchFile` polling, and otherwise returns a no-op handle.
Use it for config files the panel should react to.

## Feature flags

Decide up front whether the panel can run, instead of failing halfway through
React's first render:

```ts
import { resolveFeatureFlags } from '@tochii/cep/runtime/features';

const flags = resolveFeatureFlags(globalThis, {
    chromeFloor: 37,
    capabilities: [
        { id: 'js.promise', kind: 'js', js: { path: 'Promise' } },
        { id: 'js.map-set', kind: 'js', js: { path: 'Map' } },
        // `feature` goes to CSS.supports(); prop/value drive the element fallback.
        {
            id: 'css.grid',
            kind: 'css',
            css: { feature: 'display: grid', prop: 'display', value: 'grid' },
        },
    ],
    required: ['js.promise', 'js.map-set'],
});

if (flags.supported) mountApp();
else renderFallback(flags.missing); // e.g. ['js.map-set']
```

`FeatureFlags` holds:

- `chrome` and `chromeKnown`: the detected version.
- `atFloor`: whether that version meets `chromeFloor`.
- `supported`: whether every `required` capability is present.
- `missing`: the required capabilities that aren't.
- `css`: support for each CSS capability.

The probes are exported too: `detectChromeVersion`, `probeJsCapability`,
`probeCssCapability` and `probePath`.

AeToOsb keeps its capability dataset in a shared package and gates its boot on
it. Polyfills go first, then flags, then either the React app or a plain-DOM
fallback (see [the example](/guide/example-aetoosb#booting-the-panel)).

## Lifecycle

```ts
import { installPanelTeardown, registerTeardown } from '@tochii/cep/runtime/lifecycle';

installPanelTeardown(); // once, at boot

const unregister = registerTeardown(() => server.close());
```

Each extension runs in its own `CEPHtmlEngine` process. Open Node handles,
such as a WebSocket server or a child process, keep that process alive and make
After Effects hang for a few seconds on close. `installPanelTeardown` runs
every registered teardown, newest first and synchronously, on
`pagehide`/`unload`. `runTeardowns()` runs them on demand.

## Logging

```ts
import { installHostLogBridge, installLogging, writeError } from '@tochii/cep/runtime/log';

installLogging(); // or installLogging({ dir: settings.logsDir })
writeError('error', 'Export failed', String(error));
```

`installLogging` mirrors `console` into `cep.log` and writes errors to
`errors.log` as well. Both live in `<userData>/tochiResources/cep/logs` unless
you pass `dir`. Each line looks like `[ISO time] [LEVEL] message`, and
`maxBytes` caps a file's size. It needs the CEP Node layer, and without it
nothing is logged (it returns `false`).

`installHostLogBridge(client)` also writes the host's `cep.log`/`cep.error`
notifications to the files, so ExtendScript messages end up in the same log.
For custom loggers, `createFileLogger`, `configureLogging`, `formatLogLine` and
`defaultLogsDir` are exported too.

## Node

```ts
import { getNodeRequire, isNodeAvailable, requireModule } from '@tochii/cep/runtime/node';

if (isNodeAvailable()) {
    const fs = requireModule<typeof import('node:fs')>('fs');
    const WebSocket = requireModule('ws'); // from dist/node_modules
}
```

CEP exposes Node's `require` as `window.require` or `cep_node.require`, and only
when the manifest enables Node. `requireModule` resolves whichever exists and
throws a clear error when neither does. `getNodeRequire()` returns the `require`
function itself, or `undefined`. Modules resolve from the extension folder, so
copy third-party ones into `dist/node_modules` with
[`cep-modules`](/guide/build#_4-node-modules-cep-modules).
