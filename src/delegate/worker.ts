/**
 * Delegated heavy tasks — worker side.
 *
 * A worker script (run in its own Node process by the panel {@link Delegator})
 * imports this, registers task handlers and lets {@link defineWorker} drive the
 * IPC loop. The worker exits on `shutdown`, when the parent IPC channel closes
 * (panel / host application closed), after a one-shot task, or on idle.
 *
 * Node-only (never bundled into the ExtendScript host or the browser panel).
 */

import type { DelegateFromWorker, DelegateToWorker, WorkerHandler } from './protocol.js';

export type { WorkerContext, WorkerHandler } from './protocol.js';

interface NodeProcessLike {
    send?(message: unknown): boolean;
    on(event: string, listener: (...args: unknown[]) => void): void;
    disconnect?(): void;
    exit(code?: number): void;
}

export interface WorkerRuntimeOptions {
    /** Exit after the first task completes (default false). */
    oneShot?: boolean;
    /** Exit when the parent IPC channel closes (default true). */
    exitOnDisconnect?: boolean;
    /** Exit after this many ms with no in-flight tasks (default 0 = never). */
    idleTimeoutMs?: number;
}

/**
 * Wire a set of task handlers to the parent process and keep the event loop
 * alive until a shutdown/disconnect/idle condition. Never returns (it keeps the
 * process alive by holding the IPC channel).
 */
export function defineWorker(
    handlers: { [task: string]: WorkerHandler },
    options: WorkerRuntimeOptions = {}
): void {
    const proc = (globalThis as { process?: NodeProcessLike }).process;
    if (!proc || typeof proc.on !== 'function') {
        throw new Error('defineWorker: must run inside a Node worker process');
    }
    const oneShot = options.oneShot === true;
    const exitOnDisconnect = options.exitOnDisconnect !== false;
    const idleTimeoutMs = options.idleTimeoutMs ?? 0;

    let idleTimer: ReturnType<typeof setTimeout> | null = null;
    let inFlight = 0;

    function clearIdle(): void {
        if (idleTimer) {
            clearTimeout(idleTimer);
            idleTimer = null;
        }
    }

    function shutdown(): void {
        clearIdle();
        try {
            proc?.disconnect?.();
        } catch {
            /* channel already closed */
        }
        proc?.exit(0);
    }

    function scheduleIdle(): void {
        clearIdle();
        if (idleTimeoutMs <= 0 || inFlight > 0) return;
        idleTimer = setTimeout(() => shutdown(), idleTimeoutMs);
    }

    function send(message: DelegateFromWorker): void {
        try {
            proc?.send?.(message);
        } catch {
            /* parent gone */
        }
    }

    proc.on('message', (raw: unknown) => {
        const message = raw as DelegateToWorker;
        if (!message || typeof message !== 'object') return;
        if (message.kind === 'shutdown') {
            shutdown();
            return;
        }
        if (message.kind !== 'task') return;

        const handler = handlers[message.task];
        if (!handler) {
            send({
                kind: 'error',
                id: message.id,
                message: `unknown task: ${message.task}`,
                code: 'unknown_task',
            });
            return;
        }

        clearIdle();
        inFlight++;
        Promise.resolve()
            .then(() =>
                handler(message.payload, {
                    report: value => send({ kind: 'progress', id: message.id, value }),
                })
            )
            .then(
                data => send({ kind: 'result', id: message.id, data }),
                (error: unknown) =>
                    send({
                        kind: 'error',
                        id: message.id,
                        message: error instanceof Error ? error.message : String(error),
                        code: (error as { code?: string } | null)?.code,
                    })
            )
            .then(() => {
                inFlight--;
                if (oneShot) shutdown();
                else scheduleIdle();
            });
    });

    if (exitOnDisconnect) proc.on('disconnect', () => shutdown());
    scheduleIdle();
}
