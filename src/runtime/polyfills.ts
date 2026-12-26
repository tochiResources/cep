/**
 * Chromium-37 polyfills + Node guards.
 *
 * The CEP floor ships Chromium 37, which lacks `requestAnimationFrame`, `fetch`
 * and `matchMedia`. `installPolyfills` closes those gaps before React mounts;
 * `safeWatch` guards `fs.watch` (absent or partial in CEP's Node) with a polling
 * fallback. Everything is scope-injectable so tests never touch real globals.
 */

import type { FeatureScope } from '@tochii/cep-shared/types/features';
import type {
    FetchInitLike,
    FetchLike,
    FetchResponseLike,
    FsWatchLike,
    WatchHandle,
} from '@tochii/cep-shared/types/polyfills';

function hasFn(value: unknown): boolean {
    return typeof value === 'function';
}

/** Install a `setTimeout`-backed `requestAnimationFrame`/`cancelAnimationFrame`. */
export function installRequestAnimationFrame(scope: FeatureScope): boolean {
    if (hasFn(scope.requestAnimationFrame)) return false;
    const schedule = scope.setTimeout as
        | ((handler: () => void, timeout: number) => number)
        | undefined;
    const cancel = scope.clearTimeout as ((handle: number) => void) | undefined;
    if (typeof schedule !== 'function') return false;

    scope.requestAnimationFrame = callback => schedule(() => callback(Date.now()), 16);
    scope.cancelAnimationFrame = handle => {
        if (typeof cancel === 'function') cancel(handle);
    };
    return true;
}

/** Install a minimal `matchMedia` stub (always non-matching). */
export function installMatchMedia(scope: FeatureScope): boolean {
    if (hasFn(scope.matchMedia)) return false;
    scope.matchMedia = query => ({
        matches: false,
        media: query,
        onchange: null,
        addListener: () => {},
        removeListener: () => {},
        addEventListener: () => {},
        removeEventListener: () => {},
        dispatchEvent: () => false,
    });
    return true;
}

/** Install an XHR-backed `fetch` shim (Chromium 37 has no native `fetch`). */
export function installFetch(scope: FeatureScope): boolean {
    if (hasFn(scope.fetch)) return false;
    const Xhr = scope.XMLHttpRequest as (new () => XMLHttpRequest) | undefined;
    if (typeof Xhr !== 'function') return false;

    const fetchImpl: FetchLike = (url, init) =>
        new Promise<FetchResponseLike>((resolve, reject) => {
            const xhr = new Xhr();
            xhr.open((init as FetchInitLike | undefined)?.method ?? 'GET', url, true);
            const headers = (init as FetchInitLike | undefined)?.headers ?? {};
            for (const key in headers) {
                if (Object.hasOwn(headers, key)) {
                    xhr.setRequestHeader(key, headers[key]!);
                }
            }
            xhr.onload = () =>
                resolve({
                    ok: xhr.status >= 200 && xhr.status < 300,
                    status: xhr.status,
                    statusText: xhr.statusText,
                    text: () => Promise.resolve(xhr.responseText),
                    json: () => Promise.resolve(JSON.parse(xhr.responseText)),
                    headers: { get: name => xhr.getResponseHeader(name) },
                });
            xhr.onerror = () => reject(new Error('fetch: network request failed'));
            xhr.ontimeout = () => reject(new Error('fetch: request timed out'));
            xhr.send(((init as FetchInitLike | undefined)?.body as string | null) ?? null);
        });

    scope.fetch = fetchImpl;
    return true;
}

/** Install every polyfill and return the names actually installed. */
export function installPolyfills(scope: FeatureScope = globalThis): string[] {
    const installed: string[] = [];
    if (installRequestAnimationFrame(scope)) installed.push('requestAnimationFrame');
    if (installMatchMedia(scope)) installed.push('matchMedia');
    if (installFetch(scope)) installed.push('fetch');
    return installed;
}

/**
 * A guarded `fs.watch`: uses `fs.watch` when present, falls back to
 * `fs.watchFile` polling, and otherwise returns a no-op handle. Never throws.
 */
export function safeWatch(
    fs: FsWatchLike | undefined,
    path: string,
    listener: (...args: unknown[]) => void,
    interval = 1000
): WatchHandle {
    if (fs && hasFn(fs.watch)) {
        const watcher = fs.watch!(path, listener);
        return {
            close: () => {
                try {
                    watcher.close();
                } catch {
                    // ignore
                }
            },
        };
    }
    if (fs && hasFn(fs.watchFile)) {
        const poll = () => listener('change', path);
        fs.watchFile!(path, { interval }, poll);
        return {
            close: () => {
                try {
                    fs.unwatchFile?.(path, poll);
                } catch {
                    // ignore
                }
            },
        };
    }
    return { close: () => {} };
}
