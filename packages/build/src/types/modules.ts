/** Panel Node-module installation types. */

export interface InstallModulesOptions {
    /** Source `node_modules` directory to copy from. */
    source: string;
    /** Destination `node_modules` directory (e.g. `<dist>/node_modules`). */
    target: string;
    /** Module names to install (e.g. `['ws']`). */
    modules: readonly string[];
    /**
     * Also install each module's transitive `dependencies` (default `true`).
     * `devDependencies`/`peerDependencies` are never followed.
     */
    dependencies?: boolean;
}

export interface InstallModulesResult {
    /** Destination `node_modules` directory. */
    target: string;
    /** Top-level modules requested that were installed. */
    installed: string[];
    /** Every package copied (requested + transitive), in copy order. */
    copied: string[];
    /** Requested modules that were missing from the source. */
    missing: string[];
}
