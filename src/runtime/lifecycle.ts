/**
 * Panel lifecycle / teardown.
 *
 * CEP runs each extension in its own `CEPHtmlEngine` process. When the UI panel
 * closes, the renderer is destroyed, but any live Node handles (e.g. the sync
 * WebSocket server/clients) keep its event loop alive — so the process lingers
 * and the host application waits a few seconds for it (a brief busy cursor).
 * Registering the handles here and force-closing them on `pagehide`/`unload`
 * lets the process exit immediately. The invisible `.host` extension is a
 * separate process, so it is unaffected and keeps the sync bridge alive.
 */

type Teardown = () => void;

const teardowns: Teardown[] = [];
let installed = false;

/** Register a synchronous teardown. Returns an unregister function. */
export function registerTeardown(teardown: Teardown): () => void {
    teardowns.push(teardown);
    return () => {
        const index = teardowns.indexOf(teardown);
        if (index !== -1) teardowns.splice(index, 1);
    };
}

/** Run every registered teardown (newest first, synchronously). Never throws. */
export function runTeardowns(): void {
    while (teardowns.length > 0) {
        const teardown = teardowns.pop();
        try {
            teardown?.();
        } catch {
            /* teardown must never throw */
        }
    }
}

/** The minimal `window` surface the installer needs. */
export interface TeardownTarget {
    addEventListener(type: string, listener: () => void): void;
}

/** Install the `pagehide`/`unload` handler that runs the teardowns. Idempotent. */
export function installPanelTeardown(target: TeardownTarget = window): void {
    if (installed) return;
    installed = true;
    const run = () => runTeardowns();
    target.addEventListener('pagehide', run);
    target.addEventListener('unload', run);
}
