/** CEP Node-layer shim types. */

/** A CommonJS `require` (as exposed by CEP's Node layer). */
export type NodeRequire = (id: string) => unknown;

/**
 * The globals the Node shim probes: CEP with `--enable-nodejs` exposes `require`
 * (mixed context) and/or `window.cep_node.require`.
 */
export interface NodeScope {
    require?: NodeRequire;
    cep_node?: { require?: NodeRequire };
    [key: string]: unknown;
}
