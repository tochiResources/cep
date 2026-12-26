/** Dev-install types: CEP extension symlink, `.debug` file, dev-server redirect. */

export type DevScope = 'local' | 'global';

export interface ExtensionsDirOptions {
    /** `local` (per-user) or `global` (all users). Default `local`. */
    scope?: DevScope;
    /** Platform override (tests). Defaults to `process.platform`. */
    platform?: NodeJS.Platform;
    /** Home directory override (macOS/Linux tests). Defaults to `os.homedir()`. */
    home?: string;
    /** Environment override (tests). Defaults to `process.env`. */
    env?: Record<string, string | undefined>;
}

export interface LinkExtensionOptions extends ExtensionsDirOptions {
    /** Built extension directory to link (the symlink target). */
    distDir: string;
    /** Bundle id — the link name under the extensions folder. */
    bundleId: string;
    /** Explicit extensions folder (overrides {@link ExtensionsDirOptions.scope}). */
    extensionsDir?: string;
    /** Replace an existing link. Default `true`. */
    force?: boolean;
}

export interface LinkResult {
    /** `<extensionsDir>/<bundleId>`. */
    linkPath: string;
    /** Resolved `distDir`. */
    target: string;
    /** `true` when a link was newly created (vs replaced in place). */
    created: boolean;
    /** Link kind: a Windows junction, or a directory symlink elsewhere. */
    type: 'junction' | 'dir';
}

export interface DebugFileOptions {
    /** Extension ids to enable remote debugging for. */
    extensionIds?: string[];
    /** Host application name (default `AEFT`). */
    hostName?: string;
    /** Remote-debug port (default 8092). */
    port?: number;
}

export interface DebugFileResult {
    debugPath: string;
    port: number;
}

export interface DevRedirectOptions {
    /** Vite dev-server origin, e.g. `http://127.0.0.1:5173`. */
    devServer: string;
    /** HTML files to overwrite with a redirect (default `index.html` + `launcher.html`). */
    files?: string[];
}

export interface DevRedirectResult {
    /** The redirect files written. */
    files: string[];
}
