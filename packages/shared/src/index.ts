/**
 * `@tochii/cep-shared`
 *
 * The code shared by `@tochii/cep` and `@tochii/cep-sdk`: the ES3-safe
 * ExtendScript host API (bridge registry, host abstraction, notifications, the
 * built-in host/headless events), plus the public types. `@tochii/cep/host`
 * re-exports this entry. It depends on no other `@tochii/*` workspace.
 */
/// <reference path="./types/adobe.d.ts" />
/// <reference path="./types/ae-extensions.d.ts" />
export * from './install.js';
export * from './lib/index.js';
export * from './modules/bridge/index.js';
export * from './modules/headless/index.js';
export * from './modules/host/index.js';
export type * from './types/index.js';
export * from './version.js';
