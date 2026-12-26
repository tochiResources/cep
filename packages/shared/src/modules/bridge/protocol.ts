/**
 * Bridge helpers. The protocol types live in `../../types/bridge.js`.
 */

import type { BridgeResponse } from '../../types/bridge.js';

export type {
    BridgeError,
    BridgeRequest,
    BridgeResponse,
    EventHandler,
    RowBatch,
    StreamBatch,
} from '../../types/bridge.js';

export function ok<T>(data: T): BridgeResponse<T> {
    return { ok: true, data: data };
}

export function fail(code: string, message: string): BridgeResponse<never> {
    return { ok: false, error: { code: code, message: message } };
}

/** Coerce a handler result into a {@link BridgeResponse}. */
export function normalize(result: unknown): BridgeResponse<unknown> {
    if (result && typeof result === 'object' && 'ok' in (result as object)) {
        return result as BridgeResponse<unknown>;
    }
    return ok(result);
}
