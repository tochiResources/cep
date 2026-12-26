/**
 * Modular CSInterface / CSEvent / CEP implementation.
 *
 * Panel-side only (uses `window`, `Promise`); the ExtendScript bundle never imports
 * this folder. Prefer the barrel (`@tochii/cep`) or `createCSInterface()`.
 */

export type { CSEventName, SystemPathName } from './constants.js';
export { ColorType, CS_EVENTS, SystemPath } from './constants.js';
export type { CreateCSEventOptions } from './csevent.js';
export { CSEvent, createCSEvent } from './csevent.js';
export * from './environment.js';
export * from './eval.js';
export * from './events.js';
export * from './fs.js';
export { CSInterface } from './interface.js';
export * from './menus.js';
export { adobeCep, cep, cepNode, cepWindow, isCepAvailable } from './runtime.js';
export * from './system.js';

import { CSInterface } from './interface.js';

/** Create a `CSInterface` facade. */
export function createCSInterface(): CSInterface {
    return new CSInterface();
}
