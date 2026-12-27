# Example: AeToOsb

[AeToOsb](https://github.com/tochiResources/AeToOsb) is an After Effects →
osu! storyboard toolchain, and the project `@tochii/cep` was extracted from. It
uses nearly every part of the package, so it's a useful reference for how the
pieces fit in a real extension. File paths below are relative to its
repository.

::: info
The public AeToOsb repository is being moved onto the published
`@tochii/cep` package, so some of its files may still differ from what's
described here.
:::

## Layout

AeToOsb is a monorepo:

| Workspace       | Role                                                                      | cep subpaths it uses                                                             |
| --------------- | ------------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| `apps/cep`      | The extension: React 19 panels, a Node worker and the headless host page. | `panel`, `csinterface`, `runtime/*`, `delegate`, `crypto`, `config`, `build/css` |
| `packages/sdk`  | The ExtendScript host modules and a panel client.                         | `host`, `sdk`, `crypto`, `panel` (types)                                         |
| `packages/core` | Shared, platform-neutral logic (schema, capabilities, paths).             | none (stays independent)                                                         |

`@tochii/cep/host` is by far its most-imported subpath (around 40 files), then
`runtime/node`, `sdk` and `crypto`.

## The config

The extension's config declares four panels in one bundle:

```ts [apps/cep/cep.config.ts]
export default defineCEP({
    bundleName: 'AeToOsb',
    // CEP 10 (Node 12.3) is the floor for its bundled WASM SDK.
    host: { name: 'AEFT', version: '17.0', csxsVersion: '10.0' },
    // bundleId/version/tag from the monorepo root's package.json.
    packageJson: { path: 'package.json' },
    paths: { dist: 'dist', outRoot: '../../extensions', nodeModules: '../../node_modules' },
    modules: ['ws'],
    jsxbin: 'off',
    zxp: {
        tsa: 'digicert',
        generateCert: true,
        certDetails: { organization: 'tochiResources', name: 'AeToOsb' },
    },
    releaseAssets: existsSync(pluginsZip) ? [pluginsZip] : [],
    panels: [
        {
            id: 'launcher',
            type: 'Panel',
            main: './launcher.html',
            script: './bin/scripts/launcherUtils.jsx' /* … */,
        },
        { id: 'panel', type: 'Modeless', main: './index.html', script: './bin/index.jsx' /* … */ },
        { id: 'logs', type: 'Modeless', main: './logs.html' /* … */ },
        {
            id: 'host',
            type: 'Custom',
            main: './host.html',
            script: './bin/headless.jsx',
            lifecycle: {
                autoVisible: false,
                startOn: [
                    'com.adobe.csxs.events.ApplicationInitialized',
                    'com.adobe.csxs.events.ApplicationActivate',
                    'applicationActivate',
                    // …
                ],
            },
        },
    ],
    events: {
        'aetoosb.export.progress': defineCEPEvent<{
            session: string;
            percent: number;
            index: number;
            total: number;
        }>({
            description: 'An export session tick.',
        }),
        // aetoosb.ready, aetoosb.log, aetoosb.error, …
    },
});
```

A few things to note:

- The tiny docked **launcher** opens the main `Modeless` window with
  `requestOpenExtension('<bundleId>.panel')`.
- The **host** panel lists both short and fully-qualified `startOn` names,
  because After Effects ignores the short form for some events.
- **`releaseAssets`** adds the separately built native AE plug-ins to the
  release zip when they exist.
- **Events** mirror the host's `aetoosb.*` notifications, so
  `cep-config types` types them globally.

## One install for every entry

The panel's `index.jsx`, the headless `headless.jsx` and the launcher's script
all publish the same dispatch global, and the last one loaded wins. So every
entry calls one shared bootstrap:

```ts [packages/sdk/src/install.ts]
import { installNotifier, registerHeadlessEvents, registerHostEvents } from '@tochii/cep/host';

import { installBridge } from './bridge.js';

export function install(version: string = JSX_VERSION): void {
    registerAepEvents();
    registerSettingsEvents();
    registerExportEvents();
    // … one register…Events() per feature module …
    registerHostEvents();
    registerHeadlessEvents();
    registerLauncherEvents();
    installNotifier();
    installBridge(version);
}
```

```ts [packages/sdk/src/entry.ts]
import { install } from './install.js';
install();
```

## Custom wire names

AeToOsb uses its own names rather than `cep_dispatch`, so it can't collide with
another extension built on `@tochii/cep`:

```ts [packages/sdk/src/bridge.ts]
import {
    configureNotifications,
    createHostNotifications,
    installBridge as installCepBridge,
} from '@tochii/cep/host';

export const HOST_NOTIFICATIONS = createHostNotifications('aetoosb'); // aetoosb.ready, …
configureNotifications(HOST_NOTIFICATIONS);

export function installBridge(version: string): void {
    installCepBridge(version, {
        dispatchName: 'aetoosb_dispatch',
        notifyName: 'aetoosb_notify',
        namespace: 'AeToOsb',
        errorTitle: 'AeToOsb error',
    });
}
```

The SDK's panel client extends the stock one. It
passes the same dispatch name, throws AeToOsb's own `BridgeError` from its
error package, and adds typed wrappers for its modules:

```ts [packages/sdk/src/panel/index.ts]
import { createPanelClient as createCepPanelClient } from '@tochii/cep/panel';

export function createPanelClient(options) {
    const base = createCepPanelClient({
        ...options,
        dispatchName: AETOOSB_BRIDGE.dispatchName,
        createError: (message, context) =>
            new BridgeError(message, { code: AetoOsbErrorCode.BridgeFailed, context }),
    });
    const { call } = base;
    return {
        ...base,
        settings: { read: () => call('settings.read') /* , … */ },
        export: { begin: payload => call('export.begin', payload) /* , … */ },
        // … one group per host module …
    };
}
```

The app creates one shared instance:

```ts [apps/cep/src/app/lib/cep.ts]
import { createPanelClient } from '@tochii/aetoosb-sdk/panel';
import { evalScriptPromise } from '@tochii/cep/csinterface';

export function getPanelClient() {
    return (cached ??= createPanelClient({ evalScript: evalScriptPromise }));
}
```

## Extending the SDK

The host-side SDK spreads cep's generic client and adds AeToOsb's modules:

```ts [packages/sdk/src/client/index.ts]
import { createSdkClient as createCepSdkClient } from '@tochii/cep/sdk';

export function createSdkClient(options = {}) {
    const base = createCepSdkClient({ host, version: SDK_VERSION });
    return {
        ...base,
        ...analyze,
        ...effects,
        ...exportModule,
        ...settingsModule,
        settings,
        project,
    };
}
```

Layer classification (`getLayerKind` with `globalConstructors()`) drives its
composition analysis.

## Booting the panel

The panel's boot step runs before React mounts:

```ts [apps/cep/src/app/lib/boot.ts]
export function bootPanel({ container, mount, scope = globalThis }) {
    installLogging(); // first, so boot failures are logged
    preloadRuntimeCheck(scope); // AeToOsb's own version gate
    installPolyfills(scope);
    const flags = resolveFeatureFlags(scope, FEATURE_OPTIONS);
    if (container) {
        if (flags.supported) mount(container);
        else renderFallback(container, flags); // plain DOM, no React
    }
    return flags;
}
```

Its `FEATURE_OPTIONS` points `resolveFeatureFlags` at a capability dataset in
`packages/core`, with `js.map-set`, `js.symbol`, `js.promise` and
`js.object-assign` required. The main entry also calls `installPanelTeardown()`.
Each window applies `applyCepPatches()`; the launcher uses
`{ nativeTooltips: false }`. `App.tsx` forwards host log notifications to the
log files with `installHostLogBridge(getPanelClient())`.

## Heavy work off the UI thread

Storyboard parsing and planning run in a Node worker:

- `apps/cep/src/worker/index.ts` calls `defineWorker({ plan })` and reports
  progress through `context.report`.
- A second Vite config (`vite.worker.config.ts`) bundles it to a single
  `dist/worker.cjs`.
- `apps/cep/src/app/lib/delegate` creates the delegator only when CEP, Node and
  a real `node` binary are all available, with `idleTimeoutMs: 15_000` and
  `taskTimeoutMs: 30_000`. Otherwise it resolves to `undefined`, and planning
  runs in-process.

See [Node workers](/guide/workers).

## Sync

The headless host page owns the sync WebSocket port. The UI panel connects as a
client once `headless.ping` reports the server, and becomes the host itself
only as a fallback. Webhooks and live sync frames are sealed with
`@tochii/cep/crypto` (`createJsCryptoProvider`) when the user sets a key. See
[Sync & encryption](/guide/sync).

## The build

The extension's scripts chain the CLIs:

```json [apps/cep/package.json]
{
    "build": "yarn build:panel && yarn build:worker && yarn manifest && yarn build:jsx && yarn modules && yarn package",
    "build:panel": "vp build",
    "build:worker": "vp build --config vite.worker.config.ts",
    "manifest": "cep-manifest dist/CSXS/manifest.xml",
    "build:jsx": "cep-jsx --alias @tochii/aetoosb-core=../../packages/core/src --outdir dist/bin --entry index=../../packages/sdk/src/entry.ts --entry scripts/launcherUtils=../../packages/sdk/src/launcher-entry.ts --entry headless=../../packages/sdk/src/headless-entry.ts",
    "modules": "cep-modules --source ../../node_modules --target dist/node_modules --module ws",
    "package": "cep-package --cep",
    "lint:es3": "cep-lint-es3 --path ../../packages/sdk/src/lib --path ../../packages/sdk/src/modules … --exclude csinterface",
    "dev:install": "cep-dev --dist dist --id moe.tochi.aetoosb --scope local --port 8092"
}
```

- `--alias` makes `cep-jsx` bundle the `packages/core` source straight into
  the ES3 host scripts.
- `cep-lint-es3` covers both the SDK and the parts of `packages/core` the host
  imports.
- `vite.config.ts` runs CSS through `cepCss({ customProperties: loadThemeTokens(tokensPath) })`, and uses
  `base: './'` for builds and `/` for the dev server.
