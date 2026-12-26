/** Minimal glob matching for asset include/exclude patterns (`*`, `**`). */

export function globToRegExp(pattern: string): RegExp {
    const normalized = pattern.replace(/\\/g, '/');
    let out = '';
    for (let i = 0; i < normalized.length; i++) {
        const char = normalized[i] as string;
        if (char === '*') {
            if (normalized[i + 1] === '*') {
                out += '.*';
                i++;
            } else {
                out += '[^/]*';
            }
        } else if ('.+^${}()|[]\\'.includes(char)) {
            out += `\\${char}`;
        } else {
            out += char;
        }
    }
    return new RegExp(`^${out}$`);
}

/** True when `path` matches any of the patterns. */
export function matchesAny(path: string, patterns: readonly RegExp[]): boolean {
    return patterns.some(pattern => pattern.test(path));
}
