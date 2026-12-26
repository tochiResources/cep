# CEP runtime

`@tochii/cep/csinterface` is a typed, dependency-free rewrite of Adobe's
`CSInterface.js`, as plain functions. You don't need to vendor `CSInterface.js`.
Every function checks for the CEP runtime and returns `undefined` (or a no-op)
outside CEP. The same panel code therefore runs in a browser dev server or a
test.

```ts
import { evalScriptPromise, isCepAvailable, listen } from '@tochii/cep/csinterface';
```

The panel client also exposes these groups as `client.csInterface`,
`client.events`, `client.system`, `client.fs`, `client.menus` and
`client.environment`.

## Detecting CEP

| Function                                          | Returns                                                                                       |
| ------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| `isCepAvailable()`                                | `true` inside a CEP host.                                                                     |
| `cepWindow()`, `adobeCep()`, `cep()`, `cepNode()` | The raw globals (`window`, `__adobe_cep__`, `window.cep`, `window.cep_node`), or `undefined`. |

## Evaluating ExtendScript

```ts
const version = await evalScriptPromise('app.version');
const project = await evalJson<{ name: string }>('JSON.stringify({ name: app.project.file.name })');
evalScript('app.beginUndoGroup("x")', result => console.log(result));
```

Prefer the [bridge](/guide/bridge) for real work. These are the primitives it's
built on.

## Events

```ts
import { CS_EVENTS, dispatchCSEvent, listen } from '@tochii/cep/csinterface';

const off = listen<{ path: string }>('com.acme.file.saved', data => console.log(data.path));
dispatchCSEvent('com.acme.panel.opened', { at: Date.now() });

listen(CS_EVENTS.documentAfterActivate, () => refreshProject());
```

`listen` unwraps `event.data` and returns an unsubscribe function.
`addEventListener`, `removeEventListener`, `dispatchEvent`, `CSEvent` and
`createCSEvent` are the lower-level forms. `CS_EVENTS` names the standard
`com.adobe.csxs.events.*` events: theme changes, flyout menu, application and
document activation.

## File system & dialogs

```ts
import { readFile, showOpenDialog, showSaveDialog, writeFile } from '@tochii/cep/csinterface';

const [path] = showOpenDialog({ title: 'Pick a project', fileTypes: ['aep'] });
const result = readFile(path); // { err, data }; err === 0 on success
const target = showSaveDialog('Export', '', ['json']);
if (target) writeFile(target, JSON.stringify(data));
```

`readFile`, `writeFile`, `makedir`, `readdir`, `stat`, `rename` and `deleteFile`
wrap `window.cep.fs` and return its `{ err, data }` result.
`showOpenDialog({ allowMultiple, chooseDirectory, title, initialPath, fileTypes })`
returns the chosen paths (empty on cancel), and `showSaveDialog` returns one
path or `undefined`.

When the manifest enables Node, `requireModule('fs')` from
[`@tochii/cep/runtime/node`](/guide/runtime#node) gives you the full Node API.

## Extension & system

| Function                                                             | Description                                                                                                   |
| -------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| `getSystemPath(SystemPath.USER_DATA)`                                | A system folder: `USER_DATA`, `COMMON_FILES`, `MY_DOCUMENTS`, `APPLICATION`, `EXTENSION`, `HOST_APPLICATION`. |
| `getExtensionPath()`                                                 | This extension's folder.                                                                                      |
| `openURLInDefaultBrowser(url)`                                       | Open a link outside CEP.                                                                                      |
| `requestOpenExtension(id, params?)`                                  | Open another extension of the bundle (for example the main panel from a launcher).                            |
| `closeExtension()`                                                   | Close this panel.                                                                                             |
| `getExtensions(ids?)`                                                | Installed extensions.                                                                                         |
| `setWindowTitle`, `resizeContent`, `isWindowVisible`                 | Window control.                                                                                               |
| `registerKeyEventsInterest(keys)`                                    | Receive key events the host would otherwise swallow.                                                          |
| `setScaleFactorChangedHandler`, `registerInvalidCertificateCallback` | Callbacks.                                                                                                    |

## Host environment & theme

```ts
import { getHostEnvironment, subscribeThemeColor } from '@tochii/cep/csinterface';

const env = getHostEnvironment(); // appName, appVersion, appLocale, appSkinInfo, …
const stop = subscribeThemeColor(({ hex }) => {
    document.documentElement.style.setProperty('--host-bg', hex);
});
```

`getApplicationID`, `getExtensionID`, `getApiVersion`, `getHostCapabilities`,
`getScaleFactor`, `getOSInformation` and `getAppBackgroundColor` round out the
environment API. `subscribeThemeColor` calls back once immediately and again
on every `ThemeColorChanged`.

## Menus

```ts
import { onFlyoutMenuClicked, setPanelFlyoutMenu } from '@tochii/cep/csinterface';

setPanelFlyoutMenu('<Menu><MenuItem Id="reload" Label="Reload"/></Menu>');
onFlyoutMenuClicked(({ menuId }) => menuId === 'reload' && location.reload());
```

`updatePanelMenuItem(label, enabled, checked)` updates an item.
`setContextMenu(menu, callback)` sets the right-click menu from its JSON form.

## The `CSInterface` class

For code written against Adobe's API, `new CSInterface()` (or
`createCSInterface()`) provides the familiar object-oriented facade over the
same functions, with `evalScript`, `addEventListener`, `getSystemPath` and so
on.
