import { copyFileSync, existsSync, mkdirSync, readdirSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';

import type { CopyAssetsOptions, CopyAssetsResult } from '../types/assets.js';
import { globToRegExp, matchesAny } from './glob.js';

/**
 * Copy static files into the built extension (bundler-untouched).
 *
 * Used for fonts/logos/sfx and any other file the panel loads by relative URL but
 * that Vite does not process. Directory structure is preserved; `include`/
 * `exclude` globs filter relative paths.
 */
export function copyAssets(options: CopyAssetsOptions): CopyAssetsResult {
    const from = resolve(options.from);
    if (!existsSync(from)) {
        throw new Error(`copyAssets: source not found: ${from}`);
    }
    const to = resolve(options.to);
    const overwrite = options.overwrite ?? true;
    const include = (options.include ?? []).map(globToRegExp);
    const exclude = (options.exclude ?? []).map(globToRegExp);

    const copied: string[] = [];
    const skipped: string[] = [];

    const walk = (dir: string): void => {
        for (const entry of readdirSync(dir, { withFileTypes: true })) {
            const full = join(dir, entry.name);
            if (entry.isDirectory()) {
                walk(full);
                continue;
            }
            const rel = relative(from, full).replace(/\\/g, '/');
            if ((include.length > 0 && !matchesAny(rel, include)) || matchesAny(rel, exclude)) {
                skipped.push(rel);
                continue;
            }
            const target = join(to, rel);
            if (!overwrite && existsSync(target)) {
                skipped.push(rel);
                continue;
            }
            mkdirSync(dirname(target), { recursive: true });
            copyFileSync(full, target);
            copied.push(rel);
        }
    };

    walk(from);
    return { copied, skipped };
}
