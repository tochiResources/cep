# The bridge

The CEP panel and the After Effects host communicate over a single
`evalScript` channel: the panel calls a global function
(`cep_dispatch(event, payloadJson)`) and receives a JSON reply. `@tochii/cep`
wraps this in a typed client and a small event registry.

## Host side

Register events and install the bridge in the ExtendScript entry:

```ts
import { install, register } from '@tochii/cep/host';

register<{ path: string }>('files.read', payload => {
    const file = new File(payload.path);
    return { contents: file.exists ? file.read() : null };
});

install();
```

`register<T>(event, handler)` stores a handler; `install()` registers the built-in
`host.*`/`headless.*` events and publishes `cep_dispatch`. Handlers return a value
or a `BridgeResponse` (`{ ok, data }` / `{ ok: false, error }`).

## Panel side

```ts
import { evalScriptPromise } from '@tochii/cep/csinterface';
import { createPanelClient } from '@tochii/cep/panel';

const client = createPanelClient({ evalScript: evalScriptPromise });

// request / response
const result = await client.call<{ contents: string | null }>('files.read', {
    path: 'C:/project/notes.txt',
});

// raw dispatch (returns the full BridgeResponse)
const response = await client.dispatch('host.info');
```

Errors are thrown as `BridgeError` (with a `code` and `context`).

## Push notifications (host → panel)

ExtendScript raises CSEvents; the panel subscribes:

```ts
import { notify } from '@tochii/cep/host'; // host side

notify('cep.progress', { percent: 42 });

// panel side
client.notifications.on('cep.progress', payload => {
    console.log(payload); // { percent: 42 }
});
```

The built-in notification names live in `HOST_NOTIFICATIONS` (`cep.ready`,
`cep.log`, `cep.notify`, `cep.progress`, `cep.error`, …). Custom names are
allowed; declare their payload types with `PanelClientOptions.customEvents`.

## Custom names

The published globals default to `cep_dispatch` / `cep_notify` and the `Cep`
namespace, and the notifications default to the `cep.*` namespace. Both are
configurable, so a consumer can keep its own wire contract:

```ts
import { installBridge, register } from '@tochii/cep/host';
import { configureNotifications, createHostNotifications } from '@tochii/cep/host';

register('files.read', () => ({ ok: true }));
configureNotifications(createHostNotifications('myext'));
installBridge('1.0.0', {
    dispatchName: 'myext_dispatch',
    notifyName: 'myext_notify',
    namespace: 'MyExt',
    errorTitle: 'MyExt error',
});
```

`installBridge(version, options?)` falls back to `DEFAULT_DISPATCH_NAME` /
`DEFAULT_NOTIFY_NAME` / `DEFAULT_HOST_NAMESPACE` for any option you omit. On the
panel side, the matching notification payload types are parameterised by the
namespace prefix: `NotificationName<TCustom, 'myext'>` and
`NotificationPayload<N, TCustom, 'myext'>`.
