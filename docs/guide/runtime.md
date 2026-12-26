# Runtime helpers

`@tochii/cep/runtime` holds isomorphic panel helpers extracted from real
extensions. They are browser/Node-safe and have no host dependency.

## CEP patches

```ts
import { applyCepPatches } from '@tochii/cep/runtime/patches';

applyCepPatches();
```

Blocks file-drop navigation and Backspace/`Cmd+[`/`]` history navigation, and
gives every `title` element a styled tooltip.

## Lifecycle teardown

```ts
import { installPanelTeardown } from '@tochii/cep/runtime/lifecycle';

installPanelTeardown();
```

CEP runs each extension in its own `CEPHtmlEngine` process. If the panel holds
Node handles (a WebSocket server/client) it can keep the process alive and make
After Effects wait a few seconds on close. Register teardowns and they run on
`pagehide`/`unload`:

```ts
import { registerTeardown } from '@tochii/cep/runtime/lifecycle';

const off = registerTeardown(() => socket.close());
```

## File logging

```ts
import { installLogging } from '@tochii/cep/runtime/log';

installLogging(); // mirrors console into <userData>/tochiResources/cep/logs
```

## Node shim & polyfills

```ts
import { isNodeAvailable, requireModule } from '@tochii/cep/runtime/node';
import { installPolyfills } from '@tochii/cep/runtime/polyfills';

installPolyfills(); // requestAnimationFrame, matchMedia, fetch (Chromium 37)
const ws = requireModule('ws');
```

## Sync

`@tochii/cep/runtime/sync` provides a small encrypted WebSocket server/client and
a hub for broadcasting project events to external tools. See the exports of
`@tochii/cep/runtime/sync` for `createSyncServer`, `createSyncClient` and the
coordinator that elects a single host panel.
