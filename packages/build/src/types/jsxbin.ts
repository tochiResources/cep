/** JSXBIN compilation types. */

/**
 * How to handle the ExtendScript bundle:
 * - `off` — ship the readable `.jsx`;
 * - `copy` — emit a `.jsxbin` next to each `.jsx` (both shipped);
 * - `replace` — emit `.jsxbin`, delete the `.jsx`, and rewrite the manifest
 *   `ScriptPath`s to the binary.
 */
export type JsxbinMode = 'off' | 'copy' | 'replace';

/** Compiles one `.jsx` file into a `.jsxbin` file. */
export interface JsxbinCompiler {
    compile(source: string, target: string): void;
}

export interface JsxbinOptions {
    /** Compilation mode (default `off`). */
    mode?: JsxbinMode;
    /** Directory to scan recursively for `.jsx` files. */
    dir: string;
    /** Path to a `jsxbin` CLI (falls back to `JSXBIN_BIN`). */
    binary?: string;
    /** Injectable compiler (overrides `binary`; used by tests). */
    compiler?: JsxbinCompiler;
    /** Rewrite `CSXS/manifest.xml` `ScriptPath`s when replacing (default true). */
    rewriteManifest?: boolean;
}

export interface JsxbinResult {
    mode: JsxbinMode;
    /** `.jsxbin` files produced. */
    compiled: string[];
    /** `.jsx` files removed (replace mode). */
    removed: string[];
    /** Whether the manifest was rewritten to `.jsxbin` script paths. */
    manifestRewritten: boolean;
    /** True when compilation was requested but no compiler was available. */
    skipped: boolean;
}
