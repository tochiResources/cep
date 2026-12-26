/**
 * CEP Node-layer shim.
 *
 * The panel's Chromium is newer than CEP's bundled Node, so `require()` is not
 * available to the bundler — but CEP with `--enable-nodejs` exposes a CommonJS
 * `require` on the panel global (`window.require` / `window.cep_node.require`).
 * This shim resolves it at runtime so Node-only modules (e.g. `ws`) can be loaded
 * without the bundler trying to bundle them.
 */

import type { NodeRequire, NodeScope } from '@tochii/cep-shared/types/node';

function defaultScope(): NodeScope {
    return globalThis as unknown as NodeScope;
}

/** Resolve CEP's `require`, or `undefined` when Node is unavailable. */
export function getNodeRequire(scope: NodeScope = defaultScope()): NodeRequire | undefined {
    const candidate = scope.require ?? scope.cep_node?.require;
    return typeof candidate === 'function' ? candidate : undefined;
}

/** True when the CEP Node layer (and its `require`) is available. */
export function isNodeAvailable(scope: NodeScope = defaultScope()): boolean {
    return getNodeRequire(scope) !== undefined;
}

/** `require` a module through the CEP Node layer, or throw a clear error. */
export function requireModule<T = unknown>(id: string, scope: NodeScope = defaultScope()): T {
    const nodeRequire = getNodeRequire(scope);
    if (!nodeRequire) {
        throw new Error(`requireModule: CEP Node is unavailable (module: ${id})`);
    }
    return nodeRequire(id) as T;
}
