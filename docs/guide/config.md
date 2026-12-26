# Extension config

`@tochii/cep/config` describes an extension with a single `cep.config.*` file
(panels and events are declared inline by default). Two optional files let you
split them out. Any of `.ts`, `.mts`, `.cts`, `.js`, `.mjs`, `.cjs` or `.json`
works.

| File                 | Required | Purpose                                                                 |
| -------------------- | -------- | ----------------------------------------------------------------------- |
| `cep.config.*`       | yes      | The extension: bundle id/name, host, paths, panels, events.             |
| `cep.panel.config.*` | no       | Panels only (`defineCEPPanel` / `defineCEPPanels`).                     |
| `cep.event.config.*` | no       | Custom host → panel events only (`defineCEPEvent` / `defineCEPEvents`). |

## `cep.config.ts`

```ts
import { defineCEP, defineCEPEvent, defineCEPPanel } from '@tochii/cep/config';

export default defineCEP({
    bundleId: 'com.acme.myext',
    bundleName: 'MyExt',
    host: { name: 'AEFT', version: '12.0', csxsVersion: '5.0' },
    panels: [
        defineCEPPanel({ id: 'main', title: 'MyExt', size: { width: 320, height: 480 } }),
        defineCEPPanel({
            id: 'host',
            title: 'Host',
            type: 'Custom',
            lifecycle: { autoVisible: false },
        }),
    ],
    events: {
        'app.ready': defineCEPEvent<{ version: string }>({ description: 'host is up' }),
        'files.changed': defineCEPEvent<{ path: string }>(),
    },
});
```

`defineCEP` returns a resolved config that is also a valid build
`CepConfig` (`@tochii/cep/build/config`), so it can be passed straight to `buildExtension` / `buildRelease`.

## Panels

```ts
defineCEPPanel({
    id: 'main',
    title: 'MyExt',
    type: 'Modeless',
    main: './index.html', // default: ./<id>.html
    script: './bin/index.jsx', // default
    size: { width: 320, height: 480 },
});
```

Each panel becomes a manifest extension `<bundleId>.<id>`. To split panels into
their own file, `export default defineCEPPanels([...])` from
`cep.panel.config.ts` — the loader picks it up automatically.

## Events

```ts
'files.changed': defineCEPEvent<{ path: string }>(),
```

`defineCEPEvent<T>()` carries the payload type, so the map can be passed to
`createPanelClient({ customEvents: events })` for fully typed notifications, or
declared globally via the generated `cep.types.d.ts`. To split events into their
own file, `export default defineCEPEvents({...})` from `cep.event.config.ts`.

## Loaders

```ts
import {
    loadCepConfig,
    loadCepEventConfig,
    loadCepPanelConfig,
    resolveCepConfig,
} from '@tochii/cep/config';

const config = await resolveCepConfig(process.cwd()); // loads + merges all three
```

## Generating types

`cep-config types` reads the config and emits two files:

- `cep.types.gen.ts` — the runtime `cepEvents` map + `CepPanelId` union.
- `cep.types.d.ts` — global ambient declarations (the `CepCustomEvents` registry,
  `CepPanelId`, `CepBundleId`). Add it to your `tsconfig` `include` so custom
  events are typed globally (via `createPanelClient().notifications`).

```sh
cep-config types   -d .          # writes ./cep.types.gen.ts + ./cep.types.d.ts
cep-config check   -d .          # validate the config files
cep-config resolve -d .          # report which config files were found
```

```ts
import { cepEvents, type CepPanelId } from './cep.types.gen.js';
```
