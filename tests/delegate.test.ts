import { describe, expect, it, vi } from 'vitest';

import {
    type ChildProcessLike,
    createDelegator,
    type DelegateSpawnOptions,
    isWorkerMessage,
} from '../src/delegate/index.js';
import { defineWorker } from '../src/delegate/worker.js';

/** A controllable fake child process that records what the panel sent it. */
class FakeChild implements ChildProcessLike {
    connected = true;
    pid = 1234;
    sent: unknown[] = [];
    killed = false;
    removed = false;
    private listeners: { [event: string]: Array<(...args: unknown[]) => void> } = {};

    send(message: unknown): boolean {
        this.sent.push(message);
        return true;
    }

    on(event: string, listener: (...args: unknown[]) => void): this {
        (this.listeners[event] ??= []).push(listener);
        return this;
    }

    kill(): boolean {
        this.killed = true;
        return true;
    }

    removeAllListeners(): this {
        this.removed = true;
        this.listeners = {};
        return this;
    }

    emit(event: string, ...args: unknown[]): void {
        for (const listener of this.listeners[event] ?? []) listener(...args);
    }
}

function setup() {
    const child = new FakeChild();
    let spawnCount = 0;
    let lastSpawn: DelegateSpawnOptions | null = null;
    const teardowns: Array<() => void> = [];
    const delegator = createDelegator({
        script: '/worker.cjs',
        spawn: options => {
            spawnCount++;
            lastSpawn = options;
            return child;
        },
        registerTeardown: teardown => {
            teardowns.push(teardown);
            return () => {
                const index = teardowns.indexOf(teardown);
                if (index !== -1) teardowns.splice(index, 1);
            };
        },
        idleTimeoutMs: 0,
    });
    return {
        child,
        delegator,
        teardowns,
        spawnCount: () => spawnCount,
        lastSpawn: () => lastSpawn,
    };
}

const tick = () => new Promise<void>(resolve => setTimeout(resolve, 0));

describe('createDelegator', () => {
    it('forks the worker once and reuses it across tasks', async () => {
        const { child, delegator, spawnCount } = setup();
        const first = delegator.run('ping', { n: 1 });
        child.emit('spawn');
        await tick();
        expect(spawnCount()).toBe(1);
        expect(child.sent[0]).toEqual({ kind: 'task', id: 1, task: 'ping', payload: { n: 1 } });
        child.emit('message', { kind: 'result', id: 1, data: 'pong' });
        await expect(first).resolves.toBe('pong');

        const second = delegator.run('ping');
        await tick();
        expect(spawnCount()).toBe(1);
        child.emit('message', { kind: 'result', id: 2, data: 'again' });
        await expect(second).resolves.toBe('again');
    });

    it('streams progress and rejects on worker errors', async () => {
        const { child, delegator } = setup();
        const progress: unknown[] = [];
        const promise = delegator.run('work', undefined, {
            onProgress: value => progress.push(value),
        });
        child.emit('spawn');
        await tick();
        child.emit('message', { kind: 'progress', id: 1, value: 50 });
        child.emit('message', { kind: 'error', id: 1, message: 'boom', code: 'E_BOOM' });
        await expect(promise).rejects.toThrow('boom');
        expect(progress).toEqual([50]);
    });

    it('rejects pending tasks when the worker exits', async () => {
        const { child, delegator } = setup();
        const promise = delegator.run('work');
        child.emit('spawn');
        await tick();
        child.emit('exit', 1, null);
        await expect(promise).rejects.toThrow(/exited/);
        expect(delegator.running).toBe(false);
    });

    it('kills the worker on teardown (panel/AE closed)', async () => {
        const { child, delegator, teardowns } = setup();
        void delegator.run('work').catch(() => undefined);
        child.emit('spawn');
        await tick();
        expect(teardowns).toHaveLength(1);
        teardowns[0]!();
        expect(child.killed).toBe(true);
        expect(delegator.running).toBe(false);
    });

    it('exits the worker after the idle timeout', async () => {
        vi.useFakeTimers();
        try {
            const child = new FakeChild();
            const delegator = createDelegator({
                script: '/worker.cjs',
                spawn: () => child,
                registerTeardown: () => () => {},
                idleTimeoutMs: 1000,
            });
            const promise = delegator.run('work');
            child.emit('spawn');
            child.emit('message', { kind: 'result', id: 1, data: null });
            await promise;
            expect(delegator.running).toBe(true);
            vi.advanceTimersByTime(1000);
            expect(child.killed).toBe(true);
            expect(delegator.running).toBe(false);
        } finally {
            vi.useRealTimers();
        }
    });

    it('validates IPC messages', () => {
        expect(isWorkerMessage({ kind: 'result', id: 1, data: 1 })).toBe(true);
        expect(isWorkerMessage({ kind: 'nope' })).toBe(false);
        expect(isWorkerMessage(null)).toBe(false);
    });
});

/** A fake Node `process` for the worker runtime. */
class FakeProcess {
    sent: unknown[] = [];
    exited: number | null = null;
    disconnected = false;
    private listeners: { [event: string]: Array<(...args: unknown[]) => void> } = {};

    send(message: unknown): boolean {
        this.sent.push(message);
        return true;
    }

    on(event: string, listener: (...args: unknown[]) => void): void {
        (this.listeners[event] ??= []).push(listener);
    }

    disconnect(): void {
        this.disconnected = true;
    }

    exit(code?: number): void {
        this.exited = code ?? 0;
    }

    emit(event: string, ...args: unknown[]): void {
        for (const listener of this.listeners[event] ?? []) listener(...args);
    }
}

describe('defineWorker', () => {
    it('runs handlers and replies with the result', async () => {
        const proc = new FakeProcess();
        (globalThis as { process?: unknown }).process = proc;
        try {
            defineWorker({ add: payload => (payload as { a: number; b: number }).a + 1 });
            proc.emit('message', { kind: 'task', id: 7, task: 'add', payload: { a: 41, b: 0 } });
            await tick();
            expect(proc.sent).toEqual([{ kind: 'result', id: 7, data: 42 }]);
        } finally {
            delete (globalThis as { process?: unknown }).process;
        }
    });

    it('reports unknown tasks and exits on shutdown', async () => {
        const proc = new FakeProcess();
        (globalThis as { process?: unknown }).process = proc;
        try {
            defineWorker({});
            proc.emit('message', { kind: 'task', id: 1, task: 'missing' });
            await tick();
            expect(proc.sent[0]).toMatchObject({ kind: 'error', id: 1, code: 'unknown_task' });
            proc.emit('message', { kind: 'shutdown' });
            expect(proc.exited).toBe(0);
        } finally {
            delete (globalThis as { process?: unknown }).process;
        }
    });

    it('exits when the parent disconnects', () => {
        const proc = new FakeProcess();
        (globalThis as { process?: unknown }).process = proc;
        try {
            defineWorker({});
            proc.emit('disconnect');
            expect(proc.exited).toBe(0);
        } finally {
            delete (globalThis as { process?: unknown }).process;
        }
    });
});
