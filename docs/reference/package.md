# Package exports

`@tochii/cep` is one package with focused subpath exports. Each subpath is its
own entry, so a bundler only includes what you import. That matters because the
three environments can't share everything:

- **Host** code is bundled to ES3 for ExtendScript. Only `host` and `sdk` are
  safe there.
- **Panel** code runs in CEP's Chromium, with Node only when the manifest
  enables it.
- **Build** code is Node-only.

The package also ships eleven `cep-*` CLIs ([CLI reference](/reference/cli)).

## Host (ExtendScript, ES3-safe)

| Import             | Contents                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `@tochii/cep/host` | The bridge (`install`, `installBridge`, `register`, `dispatch`, `dispatchPayload`, `listEvents`, `hasEvent`, `ok`, `fail`), the built-in `host.*`/`headless.*` events (`registerHostEvents`, `registerHeadlessEvents`, `hostInfo`, `hostProject`, `hostVersion`, `alertHost`, `headlessStatus`, `setHeadlessStatusProvider`), notifications (`notify*`, `installNotifier`, `HOST_NOTIFICATIONS`, `createHostNotifications`, `configureNotifications`, `configureNotifyCrypto`), the `Host` abstraction (`getHost`, `setHost`, `globalScope`), path/string/colour/collection helpers, and the crypto core. [Guide](/guide/host) |
| `@tochii/cep/sdk`  | `createSdkClient` (the extendable host SDK object), `getLayerKind`, `getLayerType`, `getItemKind`, `globalConstructors`, `LAYER_KINDS`, `layerTypeSplit`, `fileExt`, `fileName`. [Guide](/guide/host#tochii-cep-sdk)                                                                                                                                                                                                                                                                                                                                                                                                           |

Both bring in the After Effects DOM typings (`types-for-adobe`, AE 26.0).

## Panel (CEP)

| Import                          | Contents                                                                                                                                                                                                                                                     |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `@tochii/cep/panel`             | `createPanelClient`, `BridgeError`, `customEvent`, and the client, protocol and notification types. [Guide](/guide/bridge#panel-side)                                                                                                                        |
| `@tochii/cep/csinterface`       | The CEP runtime as functions: `evalScript(Promise)`, `evalJson`, events (`listen`, `dispatchCSEvent`, `CS_EVENTS`), fs and dialogs, menus, environment and theme, system and extension control, `CSInterface`, `isCepAvailable`. [Guide](/guide/csinterface) |
| `@tochii/cep/runtime`           | Every runtime helper below, with sync as the `sync` namespace.                                                                                                                                                                                               |
| `@tochii/cep/runtime/patches`   | `applyCepPatches`.                                                                                                                                                                                                                                           |
| `@tochii/cep/runtime/polyfills` | `installPolyfills`, `installFetch`, `installRequestAnimationFrame`, `installMatchMedia`, `safeWatch`.                                                                                                                                                        |
| `@tochii/cep/runtime/features`  | `resolveFeatureFlags`, `detectChromeVersion`, `probeJsCapability`, `probeCssCapability`, `probePath`.                                                                                                                                                        |
| `@tochii/cep/runtime/lifecycle` | `installPanelTeardown`, `registerTeardown`, `runTeardowns`.                                                                                                                                                                                                  |
| `@tochii/cep/runtime/log`       | `installLogging`, `installHostLogBridge`, `writeCep`, `writeError`, `createFileLogger`, `configureLogging`, `formatLogLine`, `defaultLogsDir`, `LOG_FILES`.                                                                                                  |
| `@tochii/cep/runtime/node`      | `isNodeAvailable`, `getNodeRequire`, `requireModule`.                                                                                                                                                                                                        |
| `@tochii/cep/runtime/sync`      | `startHostSyncServices`, `createSyncServerWith`, `createSyncClientWith`, `createSyncHub`, `createWebhookEmitter`, `createSyncCoordinator`, `resolveSyncRole`, `SYNC_EVENTS`. [Guide](/guide/sync)                                                            |
| `@tochii/cep/runtime/sync/ws`   | `createSyncServer`, `createSyncClient`: the same with `ws` imported for you. Node only; needs `ws` installed.                                                                                                                                                |
| `@tochii/cep/delegate`          | `createDelegator`: run tasks in a Node worker process. [Guide](/guide/workers)                                                                                                                                                                               |
| `@tochii/cep/delegate/worker`   | `defineWorker`, used inside the worker process.                                                                                                                                                                                                              |

[Runtime helpers guide](/guide/runtime)

## Shared

| Import                    | Contents                                                                                                                                                                                                                         |
| ------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `@tochii/cep/crypto`      | The ES3-safe crypto core: `seal`, `open`, `sealString`, `openString`, `isCryptoEnvelope`, `createJsCryptoProvider`, `resolveProvider`, `decodeKey`, `sha256`, `hmacSha256`, base64/UTF-8 codecs. [Guide](/guide/sync#encryption) |
| `@tochii/cep/crypto/node` | `createNodeCryptoProvider` (`node:crypto`), `decodeKeyBytes`. Panel/Node only.                                                                                                                                                   |
| `@tochii/cep/config`      | `defineCEP`, `defineCEPPanel(s)`, `defineCEPEvent(s)`, `loadCepConfig`, `loadCepPanelConfig`, `loadCepEventConfig`, `resolveCepConfig`, `resolveCepProject`, `toManifestExtensions`, `slugifyBundleId`. [Guide](/guide/config)   |

## Build (Node only)

| Import                       | Contents                                                                                                                                                                                   |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `@tochii/cep/build`          | Everything below in one entry.                                                                                                                                                             |
| `@tochii/cep/build/compat`   | `cepCompat` (Vite plugin), `patchCepCompatCode`. Rewrites Node `createRequire` probes and minified `super(...), ...` constructor expressions for CEP, including minified output.           |
| `@tochii/cep/build/config`   | `buildExtension`, `defineCepConfig`, `DEFAULT_CEP_CONFIG`, `loadCepConfig`, `compileDistJsxbin`, `readPackageInfo`, `splitVersion`.                                                        |
| `@tochii/cep/build/css`      | `cepCss` (PostCSS plugin), `loadThemeTokens`, `parseCustomProperties`.                                                                                                                     |
| `@tochii/cep/build/jsx`      | `buildJsx`, `watchJsx`, `lintEs3Files`, `lintEs3Source`, `resolveIncludes`, `es3Plugin`, `parenthesizeNestedConditionals`, `ES3_PRELUDE`.                                                  |
| `@tochii/cep/build/jsxbin`   | `applyJsxbin`, `resolveJsxbinCompiler`, `createBinaryCompiler`, `defaultJsxbinBinary`, `rewriteManifestScriptPaths`.                                                                       |
| `@tochii/cep/build/manifest` | `buildManifest`, `defaultExtensions`, `headlessExtension`.                                                                                                                                 |
| `@tochii/cep/build/modules`  | `installModules`, `resolveModuleClosure`, `moduleDir`.                                                                                                                                     |
| `@tochii/cep/build/assets`   | `copyAssets`, `copyZipAssets`, `globToRegExp`, `matchesAny`.                                                                                                                               |
| `@tochii/cep/build/package`  | `packageExtension`, `installCepExtension`, `signZxpFile`, `generateSelfSignedCert`, `resolveZxpSignCmd`, `resolveTsaUrl`, `zxpSignCmdName`, `DEFAULT_TSA_URL`, `DEFAULT_CERT_PASSWORD`.    |
| `@tochii/cep/build/release`  | `buildRelease`, `sha256File`.                                                                                                                                                              |
| `@tochii/cep/build/dev`      | `linkExtension`, `unlinkExtension`, `writeDebugFile`, `removeDebugFile`, `buildDebugXml`, `writeDevRedirect`, `buildDevRedirectHtml`, `resolveExtensionsDir`, `DEFAULT_DEBUG_PORT`.        |
| `@tochii/cep/build/gen`      | `generateCepTypes`, `renderCepTypes`, `renderCepEnv`, `extractEvents`, `extractPanels`, `extractBundleId`, `extractProjectOptions`, `findConfigFile`, `CONFIG_FILES`, `CONFIG_EXTENSIONS`. |
| `@tochii/cep/build/matrix`   | `runMatrix`, `checkDistArtifacts`, `readDistArtifacts`, `createStaticLauncher`, `createPuppeteerLauncher`, `parseMatrixTargets`, `DEFAULT_MATRIX_TARGETS`.                                 |
| `@tochii/cep/build/project`  | The config system (same as `@tochii/cep/config`).                                                                                                                                          |
| `@tochii/cep/build/types`    | Types only: `CepConfig`, `ManifestExtension`, `ZxpSigningOptions`, …                                                                                                                       |

## The package root

`@tochii/cep` re-exports the host API, the CEP runtime, the panel client and
the build toolkit together. It's convenient in Node scripts and tests, but
**never import it from host code** (it pulls in Node-only build code) or panel
code (it pulls in the whole toolkit). Use the subpaths.
