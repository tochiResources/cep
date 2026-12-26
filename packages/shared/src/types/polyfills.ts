/** Panel polyfill/guard types. */

/** The subset of a `fetch` response the panel relies on. */
export interface FetchResponseLike {
    ok: boolean;
    status: number;
    statusText: string;
    text(): Promise<string>;
    json(): Promise<unknown>;
    headers: { get(name: string): string | null };
}

export interface FetchInitLike {
    method?: string;
    headers?: Record<string, string>;
    body?: unknown;
}

/** A `fetch`-shaped function (matches the webhook emitter's `WebhookFetch`). */
export type FetchLike = (url: string, init?: FetchInitLike) => Promise<FetchResponseLike>;

/** A handle to a watcher (matches `fs.watch`'s return shape). */
export interface WatchHandle {
    close(): void;
}

/** The subset of `fs` the watcher guard uses. */
export interface FsWatchLike {
    watch?(path: string, listener: (...args: unknown[]) => void): { close(): void };
    watchFile?(path: string, options: { interval: number }, listener: () => void): unknown;
    unwatchFile?(path: string, listener?: () => void): void;
}
