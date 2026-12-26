/** Build-toolkit asset types: static copy + sidecar delivery zip. */

export interface CopyAssetsOptions {
    /** Source directory (e.g. the app's `assets/`). */
    from: string;
    /** Destination directory (e.g. the extension `dist/`). */
    to: string;
    /** Only copy entries whose relative path matches one of these globs (default: all). */
    include?: string[];
    /** Skip entries whose relative path matches one of these globs. */
    exclude?: string[];
    /** Overwrite existing files (default `true`). */
    overwrite?: boolean;
}

export interface CopyAssetsResult {
    /** Relative paths copied, in walk order. */
    copied: string[];
    /** Relative paths skipped (filtered out or already present). */
    skipped: string[];
}

export interface ZipAssetEntry {
    /** Absolute (or cwd-relative) source file. */
    source: string;
    /** Path inside the zip (default: `basename(source)`). */
    target?: string;
}

export interface CopyZipAssetsOptions {
    /** Delivery zip path (next to the `.zxp`); created or updated. */
    zipPath: string;
    /** Files to bundle: a source path, or `{ source, target }`. */
    assets: Array<string | ZipAssetEntry>;
    /** Base directory used to derive targets for plain source paths. */
    baseDir?: string;
}

export interface CopyZipAssetsResult {
    zipPath: string;
    /** Targets added to the zip, in order. */
    added: string[];
}
