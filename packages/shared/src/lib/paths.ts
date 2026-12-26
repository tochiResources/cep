/**
 * Project-relative path helper (the initiative-wide rule: never persist an
 * absolute path). The relativity guard is inlined here so the JSX and the rest of
 * the toolchain agree on what "relative" means without a core dependency.
 *
 * Deliberately ES3-safe (no classes / `for...of`).
 */

// NB: the `/` must be escaped — ExtendScript's old regex parser treats an
// unescaped `/` inside a character class as the end of the literal.
const WINDOWS_DRIVE = /^[a-zA-Z]:[\/\\]/;
const UNC = /^\\\\/;

/** True when `value` is an absolute path (POSIX, Windows drive, or UNC). */
export function isAbsolutePath(value: string): boolean {
    if (value.length === 0) return false;
    if (value.charAt(0) === '/' || value.charAt(0) === '\\') return true;
    if (WINDOWS_DRIVE.test(value)) return true;
    if (UNC.test(value)) return true;
    return false;
}

/** Normalise a relative path to forward slashes with no leading `./` or duplicate separators. */
export function normalizeRelativePath(value: string): string {
    return value
        .replace(/\\/g, '/')
        .replace(/^\.\//, '')
        .replace(/\/{2,}/g, '/');
}

/** Normalise to forward slashes without a trailing slash. */
function normalize(value: string): string {
    let normalized = normalizeRelativePath(value.replace(/\\/g, '/'));
    if (normalized.length > 1 && normalized.charAt(normalized.length - 1) === '/') {
        normalized = normalized.slice(0, -1);
    }
    return normalized;
}

/**
 * Convert an absolute path to one relative to `root`. Returns the basename when
 * the path is outside the root, so an absolute path is never persisted.
 */
export function toProjectRelative(root: string, absolute: string): string {
    if (!absolute) return '';
    const abs = normalize(absolute);
    const base = normalize(root);
    if (!isAbsolutePath(absolute) && abs.indexOf('..') !== 0) {
        // Already relative: trust it.
        return abs;
    }
    if (base && abs.indexOf(base + '/') === 0) {
        return abs.slice(base.length + 1);
    }
    // Outside the project root: keep only the file name (never the absolute path).
    const slash = abs.lastIndexOf('/');
    return slash === -1 ? abs : abs.slice(slash + 1);
}
