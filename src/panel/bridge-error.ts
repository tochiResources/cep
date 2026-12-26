/** Error thrown by the panel client when a host bridge call fails. */

export interface BridgeErrorOptions {
    /** Stable error code (e.g. `bridge_failed`). */
    code?: string;
    /** Extra diagnostic context (event name, reason, ...). */
    context?: unknown;
}

/** A panel-side bridge failure. */
export class BridgeError extends Error {
    /** Stable error code, when known. */
    readonly code?: string;
    /** Extra diagnostic context, when known. */
    readonly context?: unknown;

    constructor(message: string, options: BridgeErrorOptions = {}) {
        super(message);
        this.name = 'BridgeError';
        this.code = options.code;
        this.context = options.context;
    }
}
