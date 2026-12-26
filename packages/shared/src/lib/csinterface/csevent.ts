/** `CSEvent` — the CEP event object passed to `dispatchEvent`/listeners. */

import type { CSEventLike, CSEventScope } from '../../types/csinterface.js';

export class CSEvent implements CSEventLike {
    type: string;
    scope: CSEventScope;
    appId: string;
    extensionId: string;
    data: unknown;

    constructor(type: string, scope: CSEventScope = 'APPLICATION', appId = '', extensionId = '') {
        this.type = type;
        this.scope = scope;
        this.appId = appId;
        this.extensionId = extensionId;
        this.data = null;
    }
}

export interface CreateCSEventOptions {
    scope?: CSEventScope;
    appId?: string;
    extensionId?: string;
}

/** Build a `CSEvent` with `data`. */
export function createCSEvent(
    type: string,
    data: unknown,
    options: CreateCSEventOptions = {}
): CSEvent {
    const event = new CSEvent(
        type,
        options.scope ?? 'APPLICATION',
        options.appId ?? '',
        options.extensionId ?? ''
    );
    event.data = data;
    return event;
}
