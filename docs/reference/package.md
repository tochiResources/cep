# Package exports

`@tochii/cep` is one package with focused subpath exports. It also ships the
`cep-*` build CLIs (`cep-jsx`, `cep-manifest`, `cep-package`, …) as bins. Each
subpath is a separate entry, so bundlers only include what you import.

| Import                    | What it is                                                                                                                                                             |
| ------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `@tochii/cep`             | The full package: the host API **plus** the Node-only build toolkit. Not for ES3 host bundles.                                                                         |
| `@tochii/cep/host`        | The ES3-safe host API only: `install`, `register`, `notify`, the `Host` abstraction, `HOST_NOTIFICATIONS`, path helpers, crypto. Use this in `entry.ts`/`headless.ts`. |
| `@tochii/cep/panel`       | Panel client: `createPanelClient`, `BridgeError`, bridge/protocol types.                                                                                               |
| `@tochii/cep/csinterface` | The CEP runtime: `CSInterface`, `evalScript`/`evalScriptPromise`, CSEvents, fs, menus, theme, `isCepAvailable`.                                                        |
| `@tochii/cep/crypto`      | Transport encryption (ES3-safe core).                                                                                                                                  |
| `@tochii/cep/crypto/node` | The `node:crypto` provider (panel/Node only).                                                                                                                          |
| `@tochii/cep/build`       | The whole build toolkit (Node only): CSS pipeline, ExtendScript bundler, manifest, JSXBIN, packaging, release.                                                         |
| `@tochii/cep/build/*`     | One toolkit area each: `assets`, `config`, `css`, `dev`, `gen`, `jsx`, `jsxbin`, `manifest`, `matrix`, `modules`, `package`, `project`, `release`, `types`.            |
| `@tochii/cep/sdk`         | The generic, extendable host SDK: `createSdkClient`, layer/item classification, AE constructors. ES3-safe.                                                             |
| `@tochii/cep/config`      | Extension config: `defineCEP`, `defineCEPPanel(s)`, `defineCEPEvent(s)` and the `cep.*.config` loaders.                                                                |
| `@tochii/cep/runtime`     | Isomorphic panel helpers (`node`, `polyfills`, `lifecycle`, `patches`, `log`, `sync`).                                                                                 |

## `@tochii/cep/host` (host)

Host entries (bundled to ES3) must import this subpath — never the package root,
which pulls in the Node-only build toolkit.

```ts
import { install, register, notify, getHost, setHost, HOST_NOTIFICATIONS } from '@tochii/cep/host';
```

- `install(version?)` — register the built-in events and publish `cep_dispatch`.
- `register<T>(event, handler)` — add a bridge event.
- `notify(name, payload)` — raise a host→panel CSEvent.
- `getHost()` / `setHost(host)` — the active host (filesystem, undo groups, `app`).

## `@tochii/cep/panel`

```ts
import { createPanelClient, BridgeError } from '@tochii/cep/panel';

const client = createPanelClient({ evalScript: evalScriptPromise });
await client.call<T>(event, payload); // typed request/response
await client.dispatch(event, payload); // raw BridgeResponse
client.notifications.on(name, handler); // host → panel pushes
```

## `@tochii/cep/csinterface`

```ts
import { CSInterface, evalScriptPromise, isCepAvailable } from '@tochii/cep/csinterface';

const csi = new CSInterface();
csi.evalScriptPromise('app.version');
```
