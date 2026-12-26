/** CEP event listen/dispatch (the ExtendScript → panel push channel). */

import type { CSEventLike, CSEventScope } from '../../types/csinterface.js';
import { createCSEvent } from './csevent.js';
import { getApplicationID, getExtensionID } from './environment.js';
import { adobeCep } from './runtime.js';

export function addEventListener(type: string, listener: (event: unknown) => void): void {
    adobeCep()?.addEventListener(type, listener);
}

export function removeEventListener(type: string, listener: (event: unknown) => void): void {
    adobeCep()?.removeEventListener(type, listener);
}

export function dispatchEvent(event: CSEventLike): void {
    adobeCep()?.dispatchEvent(event);
}

/** Listen for a CEP event, unwrapping `event.data`. Returns an unsubscribe function. */
export function listen<T = unknown>(type: string, callback: (data: T) => void): () => void {
    const handler = (event: unknown) => callback((event as { data: T }).data);
    addEventListener(type, handler);
    return () => removeEventListener(type, handler);
}

/** Dispatch a CEP event with `data`. */
export function dispatchCSEvent<T = unknown>(
    type: string,
    data: T,
    scope: CSEventScope = 'APPLICATION',
    appId = getApplicationID(),
    extensionId = getExtensionID()
): void {
    dispatchEvent(createCSEvent(type, data, { scope, appId, extensionId }));
}
