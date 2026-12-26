/**
 * Delegated-task protocol.
 *
 * The panel ({@link Delegator}) sends {@link DelegateToWorker} messages to a
 * separate Node worker process over the child-process IPC channel; the worker
 * (see `./worker`) replies with {@link DelegateFromWorker} messages. Pure data —
 * no code is ever sent, so the boundary stays declarative/safe.
 */

/** A unit of work the worker should run. */
export interface DelegateTaskMessage {
    kind: 'task';
    /** Monotonic id; the worker echoes it on every reply. */
    id: number;
    /** Registered handler name. */
    task: string;
    payload?: unknown;
}

/** Ask the worker to exit cleanly. */
export interface DelegateShutdownMessage {
    kind: 'shutdown';
}

export type DelegateToWorker = DelegateTaskMessage | DelegateShutdownMessage;

/** Mid-task progress tick. */
export interface DelegateProgressMessage {
    kind: 'progress';
    id: number;
    value: unknown;
}

/** Successful task result. */
export interface DelegateResultMessage {
    kind: 'result';
    id: number;
    data: unknown;
}

/** Failed task. */
export interface DelegateErrorMessage {
    kind: 'error';
    id: number;
    message: string;
    code?: string;
}

export type DelegateFromWorker =
    | DelegateProgressMessage
    | DelegateResultMessage
    | DelegateErrorMessage;

/** The context a worker handler uses to stream progress. */
export interface WorkerContext {
    report(value: unknown): void;
}

/** A worker task handler: sync or async, returns the result or throws. */
export type WorkerHandler<P = unknown, R = unknown> = (
    payload: P,
    context: WorkerContext
) => R | Promise<R>;

/** Narrow an untrusted IPC message to a {@link DelegateFromWorker}. */
export function isWorkerMessage(value: unknown): value is DelegateFromWorker {
    if (!value || typeof value !== 'object') return false;
    const kind = (value as { kind?: unknown }).kind;
    return kind === 'progress' || kind === 'result' || kind === 'error';
}
