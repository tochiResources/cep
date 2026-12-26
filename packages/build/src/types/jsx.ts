/** ExtendScript bundling + ES3 lint types. */

/** esbuild entry map: output name → source path. */
export interface JsxEntryPoints {
    [name: string]: string;
}

export interface BuildJsxOptions {
    /** Entry scripts to bundle (output name → source path). */
    entryPoints: JsxEntryPoints;
    /** Output directory (default `dist/bin`). */
    outdir?: string;
    /** Override the prepended ES3 prelude. */
    banner?: string;
    /** Extra esbuild aliases (e.g. for shared runtime modules). */
    alias?: Record<string, string>;
    /**
     * Compile-time defines merged over the defaults. `__PACKAGE_VERSION__` is
     * always injected from the nearest `package.json` to the first entry.
     */
    define?: Record<string, string>;
}

export interface Es3Diagnostic {
    file: string;
    line: number;
    message: string;
}

/** Inject read/exists hooks when resolving `@include` directives (tests). */
export interface ResolveIncludesOptions {
    readFile?: (path: string) => string;
    fileExists?: (path: string) => boolean;
}

/** A running ExtendScript watcher (from `watchJsx`). */
export interface JsxWatch {
    /** Stop watching and release the esbuild context. */
    close(): Promise<void>;
}
