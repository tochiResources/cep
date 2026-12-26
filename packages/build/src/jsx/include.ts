import { existsSync, readFileSync } from 'node:fs';
import { dirname, isAbsolute, resolve } from 'node:path';

import type { ResolveIncludesOptions } from '../types/jsx.js';

/**
 * `@include` directive resolution for ExtendScript sources.
 *
 * ExtendScript's native `@include` preprocessor directive only understands paths
 * relative to the running script, which makes sharing code across the bundled
 * entries awkward. The bundler resolves these directives at build time instead,
 * inlining the referenced source (recursively, once) before Babel/esbuild run, so
 * a module can compose `.ts`/`.jsx` fragments with:
 *
 * ```ts
 * // @include "./shared/polyfills.ts"
 * ```
 *
 * Recognized forms: `// @include "x"`, `#include "x"` and `/* @include "x" *​/`.
 */

const INCLUDE_DIRECTIVE =
    /^[ \t]*(?:#include|\/\*[ \t]*@include|\/\/[ \t]*@include)[ \t]+["']([^"']+)["'][ \t]*(?:\*\/)?[ \t]*$/;

/**
 * Inline every `@include` directive in `source` (recursively, de-duplicated).
 *
 * @param source   The source text.
 * @param filePath Path of `source` (anchors relative includes).
 * @throws When an include target cannot be found.
 */
export function resolveIncludes(
    source: string,
    filePath: string,
    options: ResolveIncludesOptions = {},
    seen: Set<string> = new Set()
): string {
    const readFile = options.readFile ?? ((path: string) => readFileSync(path, 'utf8'));
    const fileExists = options.fileExists ?? existsSync;

    const absolute = resolve(filePath);
    if (seen.has(absolute)) return '';
    seen.add(absolute);

    const lines = source.split(/\r?\n/);
    const out: string[] = [];
    for (const line of lines) {
        const match = INCLUDE_DIRECTIVE.exec(line);
        if (!match) {
            out.push(line);
            continue;
        }
        const specifier = match[1] as string;
        const target = isAbsolute(specifier) ? specifier : resolve(dirname(absolute), specifier);
        if (!fileExists(target)) {
            throw new Error(`@include target not found: "${specifier}" (from ${filePath})`);
        }
        out.push(resolveIncludes(readFile(target), target, options, seen));
    }
    return out.join('\n');
}
