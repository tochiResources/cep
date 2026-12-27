# The bridge

The panel and the After Effects host share one channel: the panel evaluates a
script in the host with `evalScript` and gets a string back. `@tochii/cep` builds
a small protocol on top of it:

- **Panel → host (request/response).** The panel calls a global
  `cep_dispatch(event, payloadJson)`. The host looks up the handler registered
  for `event`, runs it and returns a JSON `BridgeResponse`.
- **Host → panel (push).** The host raises CEP events (`CSXSEvent`) and the
  panel subscribes to them as typed notifications.

## Host side

Register handlers, then install the bridge, in each ExtendScript entry:

```ts [src/sdk/entry.ts]
import { getHost, install, register } from '@tochii/cep/host';

register<{ path: string }>('files.read', payload => {
    return { contents: getHost().readFile(payload.path) };
});

install();
```

- `register<T>(event, handler)` stores a handler, replacing any previous one
  for the same event. The handler gets the decoded payload.
- A handler returns either plain data, which is wrapped as `{ ok: true, data }`,
  or a full `BridgeResponse`. Use `ok(data)` and `fail(code, message)` to build
  one yourself.
- A handler that throws becomes `{ ok: false, error: { code: 'handler_error' } }`
  and also shows a native alert. An unknown event returns `unknown_event`.
- `install(version?)` registers the built-in events below, loads the CEP event
  library for notifications (`installNotifier`) and publishes the globals. It
  is safe to call more than once.

`install()` publishes three globals on the host:

| Global            | Default name   | What it is                                                       |
| ----------------- | -------------- | ---------------------------------------------------------------- |
| Dispatch function | `cep_dispatch` | What the panel calls through `evalScript`.                       |
| Notify function   | `cep_notify`   | Raise a notification from any script (`cep_notify(type, json)`). |
| Namespace         | `Cep`          | `{ dispatch, listEvents, notify, version }`, for diagnostics.    |

It then raises the `cep.ready` notification with the installed `version`.

### Built-in events

| Event           | Returns                                                                    |
| --------------- | -------------------------------------------------------------------------- |
| `host.info`     | App, project and OS info (`HostAppInfo`).                                  |
| `host.project`  | The active project's name, `.aep` path and folder (`HostProjectInfo`).     |
| `host.version`  | The installed host-script version.                                         |
| `host.events`   | Every registered event name.                                               |
| `host.alert`    | Shows a native alert: `{ message, title? }` → `{ shown }`.                 |
| `headless.ping` | `HeadlessStatus`: whether the headless host is up, plus any provider data. |

::: tip One dispatch function, several scripts
Every extension in a bundle that installs the bridge publishes the same
global `cep_dispatch`, and whichever script ran last wins. Register the same
full set of events in every entry (the UI panel's and the headless host's).
The simplest way is a shared `install()` function, as
[AeToOsb](/guide/example-aetoosb#one-install-for-every-entry) does.
:::

## Panel side

```ts [src/main.ts]
import { evalScriptPromise } from '@tochii/cep/csinterface';
import { createPanelClient } from '@tochii/cep/panel';

const client = createPanelClient({ evalScript: evalScriptPromise });

// Request/response: unwraps `data`, throws on `ok: false`.
const file = await client.call<{ contents: string | null }>('files.read', {
    path: 'C:/project/notes.txt',
});

// The raw envelope, without throwing.
const response = await client.dispatch('host.version');
if (!response.ok) console.warn(response.error);

// Typed wrappers for the built-in events.
const info = await client.host.info();
const status = await client.headless.ping();
```

`createPanelClient` takes:

| Option         | Description                                                                                                                  |
| -------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `evalScript`   | `(script: string) => Promise<unknown>`, normally `evalScriptPromise` from `@tochii/cep/csinterface`. Inject a fake in tests. |
| `customEvents` | Your custom notification payload types (see below).                                                                          |
| `crypto`       | A pre-shared key to decrypt sealed host notifications. See [Sync & encryption](/guide/sync#encrypted-notifications).         |

Besides `call`/`dispatch`, the client exposes:

- `evalJson(script)`: evaluates a JSON-producing script.
- `notifications`: host pushes.
- `on`/`emit`: a small panel-local event bus.
- `sync`: wrappers for `sync.*` host events.
- `csInterface`, `events`, `system`, `fs`, `menus` and `environment`: the
  [CEP runtime](/guide/csinterface), so panel code can use the client alone.

A failed call throws a `BridgeError` (exported from `@tochii/cep/panel`) with
`code: 'bridge_failed'` and a `context` of `{ event, reason, response? }`. The
`reason` is the host's error code for `ok: false`, `invalid_response` when the
reply isn't JSON, or one of these when the reply is empty:

- `host_script_failed`: the host script threw while loading, so the dispatch
  global was never defined. The context adds the host error's `line`,
  `message` and `fileName`, and the `script` that was checked.
- `no_response`: the dispatch global exists but returned nothing.

On the first empty reply, the client checks that the dispatch global exists. If
it doesn't, the client reads the error the script recorded while loading
([`cep-jsx`](/guide/build#_2-the-host-cep-jsx) records it on `$.global.__cep_load_error`).
If no error was recorded, it reloads the script once with `$.evalFile`. When the
reload installs the bridge, the call is retried. The result is cached;
`client.resetHostCheck()` clears it, for example behind a "Retry" button. The
script is this extension's `ScriptPath` in `CSXS/manifest.xml`, or the
`hostScript` option (relative to the extension folder). Pass `diagnose: false`
to turn the check off.

```ts
import { BridgeError } from '@tochii/cep/panel';

try {
    await client.call('files.read', { path });
} catch (error) {
    if (error instanceof BridgeError) console.warn(error.context);
}
```

To throw your project's own error type instead, pass `createError`:

```ts
const client = createPanelClient({
    evalScript: evalScriptPromise,
    createError: (message, { event, reason }) => new MyError(message, { event, reason }),
});
```

## Notifications (host → panel)

::: code-group

```ts [src/sdk/entry.ts]
import { notify, notifyProgress } from '@tochii/cep/host';

notifyProgress(42, 'Rendering…'); // cep.progress { percent, message }
notify('files.changed', { path: '/tmp/a.txt' }); // any custom name
```

```ts [src/main.ts]
const off = client.notifications.on('cep.progress', ({ percent }) => {
    console.log(percent);
});
client.notifications.once('cep.ready', ({ version }) => console.log(version));
```

:::

The host has a helper for each built-in notification: `notifyLog`,
`notifyError`, `notifyMessage`, `notifyExportBegin`, `notifyExportProgress`,
`notifyExportDone`, `notifyExportError`, `notifySettingsChanged` and
`notifyProjectUpdated`. Their names come from `HOST_NOTIFICATIONS`:

`cep.ready`, `cep.log`, `cep.notify`, `cep.progress`, `cep.error`,
`cep.settings.changed`, `cep.project.updated`, `cep.export.begin`,
`cep.export.progress`, `cep.export.done`, `cep.export.error`.

### Typing custom notifications

Declare custom events in `cep.config.ts` and run `cep-config types`. The
generated `cep.types.d.ts` makes them typed everywhere (see
[Generating types](/guide/config#generating-types)). Or type them inline:

```ts
import { createPanelClient, customEvent } from '@tochii/cep/panel';

const client = createPanelClient({
    evalScript: evalScriptPromise,
    customEvents: {
        'files.changed': customEvent<{ path: string }>(),
    },
});

client.notifications.on('files.changed', ({ path }) => console.log(path));
```

`customEvent<T>()` only carries a type; its runtime value is ignored.

## Custom names

You can rename the globals and the notification prefix, so two extensions
built on `@tochii/cep` never overwrite each other's `cep_dispatch`:

```ts [src/sdk/entry.ts]
import {
    configureNotifications,
    createHostNotifications,
    installBridge,
    installNotifier,
    registerHeadlessEvents,
    registerHostEvents,
} from '@tochii/cep/host';

configureNotifications(createHostNotifications('myext')); // myext.ready, myext.log, …

registerHostEvents();
registerHeadlessEvents();
installNotifier();
installBridge('1.0.0', {
    dispatchName: 'myext_dispatch',
    notifyName: 'myext_notify',
    namespace: 'MyExt',
    errorTitle: 'MyExt error',
});
```

`installBridge(version, options?)` is the lower-level half of `install()`. Any
option you leave out falls back to `DEFAULT_DISPATCH_NAME`,
`DEFAULT_NOTIFY_NAME` or `DEFAULT_HOST_NAMESPACE`.

On the panel side, pass the same dispatch name to the client:

```ts [src/main.ts]
const client = createPanelClient<MyEvents, 'myext'>({
    evalScript: evalScriptPromise,
    dispatchName: 'myext_dispatch',
});
```

The second type parameter is the notification prefix, so
`PanelClient<TCustom, 'myext'>` types `myext.*` notification names. See how
[AeToOsb](/guide/example-aetoosb#custom-wire-names) does it.
