import { readFileSync } from 'node:fs';

/**
 * Parse `--custom-property: value;` pairs from CSS. The **first** occurrence wins,
 * so the default (dark) theme values are used for inlining on the Chromium 37 floor.
 */
export function parseCustomProperties(css: string): Record<string, string> {
    const map: Record<string, string> = {};
    const pattern = /(--[\w-]+)\s*:\s*([^;{}]+);/g;
    let match: RegExpExecArray | null;
    while ((match = pattern.exec(css)) !== null) {
        const name = match[1]!;
        if (!(name in map)) map[name] = match[2]!.trim();
    }
    return map;
}

/** Load theme tokens from a CSS file for the CEP CSS pipeline. */
export function loadThemeTokens(path: string): Record<string, string> {
    return parseCustomProperties(readFileSync(path, 'utf8'));
}
