/** Small array helpers ported from `bin/scripts/functions.jsx` (ES3-safe). */

/** True when `value` is present in `array`. */
export function arrayIncludes<T>(array: T[], value: T): boolean {
    for (let i = 0; i < array.length; i++) {
        if (array[i] === value) return true;
    }
    return false;
}

/** Remove duplicate primitives, preserving first-seen order. */
export function removeDuplicates<T>(arr: T[]): T[] {
    const out: T[] = [];
    for (let i = 0; i < arr.length; i++) {
        if (!arrayIncludes(out, arr[i])) out.push(arr[i]);
    }
    return out;
}

/** Group `items` by a key function, returning a key → items map. */
export function groupBy<T>(items: T[], key: (item: T) => string): { [key: string]: T[] } {
    const out: { [key: string]: T[] } = {};
    for (let i = 0; i < items.length; i++) {
        const k = key(items[i]);
        if (!out[k]) out[k] = [];
        out[k].push(items[i]);
    }
    return out;
}

/** A `Set`-like membership helper built on a plain object (ES3-safe). */
export function createStringSet(): { add(value: string): void; has(value: string): boolean } {
    const store: { [key: string]: boolean } = {};
    return {
        add(value: string) {
            store[value] = true;
        },
        has(value: string) {
            return store[value] === true;
        },
    };
}
