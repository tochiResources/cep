/**
 * Delegated heavy tasks — panel side.
 *
 * Runs a task in a **separate Node process** (so a long CPU/IO job can't freeze
 * the CEP panel or the host application), communicating over the child-process
 * IPC channel. The worker is spawned lazily on the first task, exits after an
 * idle period, and is killed when the panel/AE closes (via {@link registerTeardown}).
 *
 * The process factory and teardown registrar are injectable so the lifecycle is
 * fully unit-testable without spawning a real process.
 *
 * Note: CEP does not ship a standalone `node` binary. The default factory forks
 * `process.execPath` (CEP's Node host); pass `execPath` to point at a bundled or
 * system Node when the host executable is not Node-capable.
 */

import { registerTeardown as defaultRegisterTeardown } from '../runtime/lifecycle.js';
import { getNodeRequire } from '../runtime/node.js';
import { type DelegateFromWorker, type DelegateToWorker, isWorkerMessage } from './protocol.js';

export type {
    DelegateErrorMessage,
    DelegateFromWorker,
    DelegateProgressMessage,
    DelegateResultMessage,
    DelegateShutdownMessage,
    DelegateTaskMessage,
    DelegateToWorker,
    WorkerContext,
    WorkerHandler,
} from './protocol.js';
export { isWorkerMessage } from './protocol.js';

/** The subset of a Node `ChildProcess` this module uses. */
export interface ChildProcessLike {
    pid?: number;
    connected?: boolean;
    send?(message: unknown): boolean;
    on(event: string, listener: (...args: unknown[]) => void): unknown;
    kill?(signal?: string): boolean;
    removeAllListeners?(event?: string): unknown;
}

export interface DelegateSpawnOptions {
    /** Absolute path to the worker script. */
    script: string;
    /** Extra argv passed to the worker. */
    args?: string[];
    /** Node executable to run the script with (defaults to `process.execPath`). */
    execPath?: string;
    /** Working directory for the worker. */
    cwd?: string;
    /** Extra environment variables merged over the parent's. */
    env?: Record<string, string>;
}

/** Creates the worker process. Injectable for tests. */
export type DelegateSpawn = (options: DelegateSpawnOptions) => ChildProcessLike;

export interface DelegateRunOptions {
    /** Called for each progress tick the worker emits. */
    onProgress?: (value: unknown) => void;
    /** Per-run timeout in ms (overrides the delegator default). */
    timeoutMs?: number;
}

export interface DelegatorOptions extends DelegateSpawnOptions {
    /** Kill the worker after this long with no pending work (0 = never). Default 30000. */
    idleTimeoutMs?: number;
    /** Default per-task timeout in ms (0 = none). Default 0. */
    taskTimeoutMs?: number;
    /** Injected process factory (tests). */
    spawn?: DelegateSpawn;
    /** Injected teardown registrar (tests). */
    registerTeardown?: (teardown: () => void) => () => void;
    /** Called when the worker errors/exits unexpectedly. */
    onError?: (error: Error) => void;
}

export interface Delegator {
    /** Run `task` in the worker and resolve with its result. */
    run<T = unknown>(task: string, payload?: unknown, options?: DelegateRunOptions): Promise<T>;
    /** Kill the worker and reject any pending tasks. */
    dispose(): void;
    /** True while a worker process is alive. */
    readonly running: boolean;
}

interface Pending {
    resolve: (value: unknown) => void;
    reject: (error: Error) => void;
    onProgress?: (value: unknown) => void;
    timer?: ReturnType<typeof setTimeout>;
}

interface NodeChildProcessModule {
    fork(
        modulePath: string,
        args?: readonly string[],
        options?: Record<string, unknown>
    ): ChildProcessLike;
}

interface NodeProcessModule {
    execPath?: string;
    env?: Record<string, string>;
}

/** Default factory: `child_process.fork` the worker, hidden and without a console. */
function defaultSpawn(options: DelegateSpawnOptions): ChildProcessLike {
    const nodeRequire = getNodeRequire();
    if (!nodeRequire) throw new Error('delegate: CEP Node is unavailable');
    const childProcess = nodeRequire('child_process') as NodeChildProcessModule;
    const processModule = (nodeRequire('process') as NodeProcessModule | undefined) ?? {};
    const execPath = options.execPath ?? processModule.execPath;
    if (!execPath) throw new Error('delegate: no Node execPath available');
    return childProcess.fork(options.script, options.args ?? [], {
        execPath,
        windowsHide: true,
        detached: false,
        // Pipe stdio so nothing pops a console and the worker can't inherit the UI.
        silent: true,
        cwd: options.cwd,
        env: options.env ? { ...processModule.env, ...options.env } : processModule.env,
    });
}

/**
 * Create a delegator that runs tasks in a dedicated Node process. The process is
 * spawned on first use, reused across tasks, and torn down on idle/panel close.
 */
export function createDelegator(options: DelegatorOptions): Delegator {
    const spawn = options.spawn ?? defaultSpawn;
    const register = options.registerTeardown ?? defaultRegisterTeardown;
    const idleTimeoutMs = options.idleTimeoutMs ?? 30_000;
    const taskTimeoutMs = options.taskTimeoutMs ?? 0;

    let child: ChildProcessLike | null = null;
    let connected = false;
    let disposed = false;
    let nextId = 0;
    let idleTimer: ReturnType<typeof setTimeout> | null = null;
    let unregister: (() => void) | null = null;
    const queue: DelegateToWorker[] = [];
    const pending = new Map<number, Pending>();

    function clearIdle(): void {
        if (idleTimer) {
            clearTimeout(idleTimer);
            idleTimer = null;
        }
    }

    function failPending(error: Error): void {
        for (const entry of pending.values()) {
            if (entry.timer) clearTimeout(entry.timer);
            entry.reject(error);
        }
        pending.clear();
    }

    function scheduleIdle(): void {
        clearIdle();
        if (disposed || idleTimeoutMs <= 0) return;
        if (pending.size > 0 || queue.length > 0) return;
        idleTimer = setTimeout(() => dispose(), idleTimeoutMs);
    }

    function handleMessage(raw: unknown): void {
        if (!isWorkerMessage(raw)) return;
        const message = raw as DelegateFromWorker;
        const entry = pending.get(message.id);
        if (!entry) return;
        if (message.kind === 'progress') {
            entry.onProgress?.(message.value);
            return;
        }
        if (entry.timer) clearTimeout(entry.timer);
        pending.delete(message.id);
        if (message.kind === 'result') {
            entry.resolve(message.data);
        } else {
            const error = new Error(message.message);
            if (message.code) (error as { code?: string }).code = message.code;
            entry.reject(error);
        }
        scheduleIdle();
    }

    function flush(): void {
        if (!child || !connected) return;
        while (queue.length > 0) {
            const message = queue[0]!;
            let sent = false;
            try {
                sent = child.send ? child.send(message) !== false : false;
            } catch {
                sent = false;
            }
            if (!sent) break;
            queue.shift();
        }
    }

    function reset(): void {
        child = null;
        connected = false;
        clearIdle();
    }

    function onWorkerGone(reason: string): void {
        const error = new Error(`delegate worker ${reason}`);
        options.onError?.(error);
        failPending(error);
        reset();
    }

    function ensureChild(): ChildProcessLike {
        if (child) return child;
        const spawned = spawn(options);
        child = spawned;
        connected = false;
        spawned.on('spawn', () => {
            connected = true;
            flush();
        });
        spawned.on('connect', () => {
            connected = true;
            flush();
        });
        spawned.on('message', (raw: unknown) => handleMessage(raw));
        spawned.on('error', (error: unknown) =>
            onWorkerGone(error instanceof Error ? `failed: ${error.message}` : 'failed')
        );
        spawned.on('exit', (code: unknown, signal: unknown) =>
            onWorkerGone(
                `exited (code ${String(code)}${signal ? `, signal ${String(signal)}` : ''})`
            )
        );
        unregister = register(() => dispose());
        return spawned;
    }

    function dispose(): void {
        if (disposed) return;
        disposed = true;
        clearIdle();
        if (unregister) {
            unregister();
            unregister = null;
        }
        const current = child;
        reset();
        failPending(new Error('delegate worker disposed'));
        if (current) {
            try {
                current.send?.({ kind: 'shutdown' } satisfies DelegateToWorker);
            } catch {
                /* channel already closed */
            }
            try {
                current.kill?.();
            } catch {
                /* already gone */
            }
            try {
                current.removeAllListeners?.();
            } catch {
                /* ignore */
            }
        }
    }

    function run<T>(
        task: string,
        payload?: unknown,
        runOptions: DelegateRunOptions = {}
    ): Promise<T> {
        if (disposed) return Promise.reject(new Error('delegate worker disposed'));
        clearIdle();
        const id = ++nextId;
        return new Promise<T>((resolve, reject) => {
            const entry: Pending = {
                resolve: resolve as (value: unknown) => void,
                reject,
                onProgress: runOptions.onProgress,
            };
            const timeout = runOptions.timeoutMs ?? taskTimeoutMs;
            if (timeout > 0) {
                entry.timer = setTimeout(() => {
                    pending.delete(id);
                    reject(new Error(`delegate task "${task}" timed out after ${timeout}ms`));
                    scheduleIdle();
                }, timeout);
            }
            pending.set(id, entry);
            queue.push({ kind: 'task', id, task, payload });
            ensureChild();
            flush();
        });
    }

    return {
        run,
        dispose,
        get running(): boolean {
            return child !== null && !disposed;
        },
    };
}
