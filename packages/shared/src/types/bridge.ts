/**
 * Panel ↔ ExtendScript message protocol types.
 *
 * The CEP panel talks to the host script over the one-way `evalScript` channel,
 * so the bridge is pull-based: the panel calls an event and receives a JSON reply.
 * Long operations (export) are split into sessions the panel drains batch by
 * batch, which keeps each `evalScript` call short and lets the panel persist rows
 * incrementally.
 */

/** A single event invocation. */
export interface BridgeRequest {
    event: string;
    payload?: unknown;
}

/** The envelope every event returns (serialized as JSON over `evalScript`). */
export interface BridgeResponse<T = unknown> {
    ok: boolean;
    data?: T;
    error?: BridgeError;
}

export interface BridgeError {
    code: string;
    message: string;
}

/** One table's worth of rows inside a streamed batch. */
export interface RowBatch {
    table: string;
    rows: unknown[];
}

/** A streamed chunk of an export/analysis session. */
export interface StreamBatch {
    session: string;
    done: boolean;
    /** 0–100. */
    progress: number;
    batches: RowBatch[];
}

/** An event handler: receives the decoded payload and returns data or a response. */
export type EventHandler = (payload: unknown) => unknown;
