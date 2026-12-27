# Sync & encryption

Two optional building blocks for extensions that talk to the outside world:

- **`@tochii/cep/runtime/sync`** is a WebSocket server, client and event hub
  for live-syncing project events with external tools. It also fans out
  webhooks.
- **`@tochii/cep/crypto`** provides authenticated encryption with a pre-shared
  key. It works in ExtendScript as well as Node, so host notifications, sync
  frames and webhooks can all be sealed.

## Sync

The sync layer runs in the panel's Node layer and needs the `ws` package (an
optional peer dependency of `@tochii/cep`). Copy it into the extension with
`modules: ['ws']` ([Build](/guide/build#_4-node-modules-cep-modules)).

There are two entry points:

- **`@tochii/cep/runtime/sync`** takes the `ws` module as an argument
  (`ws: requireModule('ws')`), so Vite never tries to bundle it. Use this in
  panel code.
- **`@tochii/cep/runtime/sync/ws`** imports `ws` itself and exports
  `createSyncServer` and `createSyncClient`. Use it in Node tools, tests, or
  an external app that talks to your panel:

```ts [tools/sync-client.ts]
import { createSyncClient } from '@tochii/cep/runtime/sync/ws';

const client = await createSyncClient({
    url: 'ws://127.0.0.1:4455',
    crypto: { key },
    onMessage: message => console.log(message),
});
```

### Who owns the port

A UI panel can close at any time, but the invisible
[headless host](/guide/config#panels) runs as long as After Effects does. So the
recommended layout is:

1. The **headless host** starts the server with `startHostSyncServices`. It
   owns the port, and reports `{ role: 'host', port }` to the ExtendScript host
   through `client.sync.report(...)`.
2. The **UI panel** asks `headless.ping`. `resolveSyncRole(ping)` returns
   `client` when the headless host reports a running server, and the panel
   **connects** to it instead of binding the port a second time. Otherwise it
   returns `host`, and the panel serves as a fallback.

```ts [src/host/index.ts]
import { requireModule } from '@tochii/cep/runtime/node';
import { startHostSyncServices } from '@tochii/cep/runtime/sync';

const services = await startHostSyncServices({
    port: 4455,
    ws: requireModule('ws'),
    client, // a PanelClient: reports the bound port to the host
    crypto: { key: settings.syncKey }, // optional
});

services.hub.publish('project.updated', { path: projectPath });
```

```ts [src/main.ts]
import { createSyncCoordinator } from '@tochii/cep/runtime/sync';

const coordinator = createSyncCoordinator({
    port: 4455,
    ping: () => client.headless.ping(),
    startServer: () => startOwnServer(), // fallback when no host owns the port
    connect: port => connectTo(port),
});
```

`createSyncCoordinator` makes the host/client decision and calls the callbacks
you provide. It doesn't touch the network itself, so it's straightforward to
test.

### Building blocks

| Export                                                                       | Description                                                                                                                      |
| ---------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| `createSyncServerWith({ ws, port, host?, crypto?, onConnect?, onMessage? })` | Start a WebSocket server. `broadcast(message)` seals and sends to every client. `close()`/`forceClose()` stop it.                |
| `createSyncClientWith({ ws, url, crypto?, onMessage?, onOpen?, onClose? })`  | Connect to a server.                                                                                                             |
| `createSyncHub({ transport?, webhooks? })`                                   | The single place to `publish(event, payload)`. It broadcasts over the transport, notifies `subscribe()`rs and fans out webhooks. |
| `createWebhookEmitter({ targets, crypto?, headers?, fetch? })`               | POST events to URLs. Each target can filter `events`.                                                                            |
| `startHostSyncServices(options)`                                             | Server + hub + webhooks, wired together, with status reporting.                                                                  |
| `createSyncCoordinator`, `resolveSyncRole`                                   | The ownership decision above.                                                                                                    |
| `SYNC_EVENTS`                                                                | `export.started`, `export.progress`, `export.done`, `export.error`, `storyboard.ready`, `project.updated`, `settings.changed`.   |

On the host side, register `sync.*` events (`sync.start`, `sync.stop`,
`sync.status`, `sync.notify`, `sync.report`) to match the panel client's
`client.sync` wrappers. Merge the reported status into `headless.ping` with
[`setHeadlessStatusProvider`](/guide/host#the-headless-host).

## Encryption

### The crypto core

```ts
import { createJsCryptoProvider, open, seal } from '@tochii/cep/crypto';

const key = 'base64-encoded-32-byte-key…';
const provider = createJsCryptoProvider();

const envelope = seal(provider, key, JSON.stringify({ hello: 'world' }));
// { v: 1, alg: 'hmac-sha256-ctr', iv, data, … }
const plaintext = open(provider, key, envelope);
```

The default provider is dependency-free and ES3-safe. It uses HMAC-SHA256 in
counter mode for the keystream, with an encrypt-then-MAC tag, so it runs inside
ExtendScript. `@tochii/cep/crypto/node` provides `createNodeCryptoProvider()`,
which uses `node:crypto` and produces identical output, for the panel and Node
tools.

A `CryptoConfig` is `{ key, provider? }`. The `key` must be base64 for exactly
32 bytes (`decodeKey` validates it), and `provider` defaults to the JS one.
`sealString`/`openString` pass plaintext through unchanged when no config is
set, which makes encryption easy to switch off. `isCryptoEnvelope(value)`
detects a sealed payload.

### Encrypted notifications

Seal host → panel notifications with the same key on both sides:

::: code-group

```ts [src/sdk/entry.ts]
import { configureNotifyCrypto } from '@tochii/cep/host';

configureNotifyCrypto({ key });
```

```ts [src/main.ts]
const client = createPanelClient({ evalScript: evalScriptPromise, crypto: { key } });
```

:::

The panel client decrypts sealed payloads before your `notifications.on`
handlers run. A payload it can't open arrives as `undefined`.

::: warning Key handling
The key is a pre-shared secret. Generate it once per installation and store it
in the user's settings, not in your bundle. Anyone with the extension's files
could otherwise read it.
:::
