/**
 * ExtendScript bridge: event registry + the dispatch global the CEP panel calls
 * via `evalScript`.
 *
 * The bridge itself is host-agnostic and unit-testable; {@link installBridge}
 * publishes it onto the ExtendScript global object.
 */

import {
    DEFAULT_DISPATCH_NAME,
    DEFAULT_HOST_NAMESPACE,
    DEFAULT_NOTIFY_NAME,
} from '../../lib/global-names.js';
import { getHost, globalScope } from '../../lib/host.js';
import { notifications } from '../../lib/notifications.js';
import { notify } from '../../lib/notify.js';
import { type BridgeResponse, type EventHandler, fail, normalize, ok } from './protocol.js';

let handlers: { [event: string]: EventHandler } = {};

/** Title used for the native alert raised when a handler throws. */
let bridgeErrorTitle = 'Cep error';

/** The namespace object name the bridge last published (default `Cep`). */
let activeNamespace = DEFAULT_HOST_NAMESPACE;

/**
 * The namespace object name the bridge is published under. Host modules that
 * read the namespace (e.g. `hostVersion`) use this so they follow whatever
 * {@link installBridge} was configured with.
 */
export function hostNamespace(): string {
    return activeNamespace;
}

/** Register (or replace) an event handler. */
export function register<T = unknown>(event: string, handler: (payload: T) => unknown): void {
    handlers[event] = handler as EventHandler;
}

/** True when an event is registered. */
export function hasEvent(event: string): boolean {
    return handlers[event] !== undefined;
}

/** List registered events (for diagnostics). */
export function listEvents(): string[] {
    const out: string[] = [];
    for (const event in handlers) {
        if (Object.hasOwn(handlers, event)) out.push(event);
    }
    return out;
}

/**
 * Dispatch an event. `payloadJson` is the JSON string the panel passes; returns a
 * JSON string so it survives the `evalScript` boundary.
 */
export function dispatch(event: string, payloadJson?: string): string {
    let response: BridgeResponse<unknown>;
    try {
        if (!event || !handlers[event]) {
            response = fail('unknown_event', 'No handler registered for event: ' + event);
        } else {
            let payload: unknown;
            if (payloadJson !== undefined && payloadJson !== null && payloadJson !== '') {
                payload = JSON.parse(payloadJson);
            }
            response = normalize(handlers[event](payload));
        }
    } catch (error) {
        const message =
            error && (error as Error).message ? (error as Error).message : String(error);
        response = fail('handler_error', event + ': ' + message);
        try {
            getHost().alert(message, bridgeErrorTitle);
        } catch (ignored) {}
    }
    return JSON.stringify(response);
}

/** Dispatch from an already-decoded payload (used by tests). */
export function dispatchPayload(event: string, payload?: unknown): BridgeResponse<unknown> {
    if (!event || !handlers[event]) {
        return fail('unknown_event', 'No handler registered for event: ' + event);
    }
    try {
        return normalize(handlers[event](payload));
    } catch (error) {
        const message =
            error && (error as Error).message ? (error as Error).message : String(error);
        return fail('handler_error', event + ': ' + message);
    }
}

/** Reset all handlers and the active namespace (tests). */
export function resetBridge(): void {
    handlers = {};
    activeNamespace = DEFAULT_HOST_NAMESPACE;
    bridgeErrorTitle = 'Cep error';
}

interface GlobalScope {
    [name: string]: unknown;
}

/** Options controlling the names the bridge publishes on the host global. */
export interface InstallBridgeOptions {
    /** Dispatch function name (default {@link DEFAULT_DISPATCH_NAME}). */
    dispatchName?: string;
    /** Notification dispatch function name (default {@link DEFAULT_NOTIFY_NAME}). */
    notifyName?: string;
    /** Namespace object name (default {@link DEFAULT_HOST_NAMESPACE}). */
    namespace?: string;
    /** Title for the native alert raised when a handler throws. */
    errorTitle?: string;
}

/**
 * Publish the bridge onto the host global scope as the dispatch function and a
 * namespace object. Call once from the JSX entry.
 */
export function installBridge(version: string, options: InstallBridgeOptions = {}): void {
    const dispatchName = options.dispatchName ?? DEFAULT_DISPATCH_NAME;
    const notifyName = options.notifyName ?? DEFAULT_NOTIFY_NAME;
    const namespace = options.namespace ?? DEFAULT_HOST_NAMESPACE;
    activeNamespace = namespace;
    if (options.errorTitle !== undefined) bridgeErrorTitle = options.errorTitle;
    const scope = globalScope() as GlobalScope;
    scope[dispatchName] = (event: string, payloadJson?: string): string =>
        dispatch(event, payloadJson);
    scope[notifyName] = (type: string, dataJson?: string): boolean => {
        let data: unknown;
        if (dataJson !== undefined && dataJson !== null && dataJson !== '') {
            try {
                data = JSON.parse(dataJson);
            } catch (error) {
                data = dataJson;
            }
        }
        return notify(type, data);
    };
    scope[namespace] = {
        dispatch: dispatch,
        listEvents: listEvents,
        notify: notify,
        version: version,
    };
    notify(notifications().ready, { version: version });
}

export { fail, ok };
