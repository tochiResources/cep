import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import type { JsxbinCompiler, JsxbinMode, JsxbinOptions, JsxbinResult } from '../types/jsxbin.js';

/**
 * JSXBIN compilation.
 *
 * The ExtendScript host bundle is a readable `.jsx`; `jsxbin` compiles it to an
 * obfuscated/compressed `.jsxbin`. This module supports three modes — `off`,
 * `copy` and `replace` — and is compiler-injectable so it is testable without the
 * `jsxbin` binary installed. In `replace` mode it also rewrites the CEP manifest's
 * `ScriptPath`s to the compiled files.
 */

const MANIFEST_PATH = 'CSXS/manifest.xml';

/** The configured `jsxbin` binary (`JSXBIN_BIN`), if any. */
export function defaultJsxbinBinary(): string | undefined {
    return process.env.JSXBIN_BIN || undefined;
}

/** A compiler that shells out to the `jsxbin` CLI: `jsxbin <source> <target>`. */
export function createBinaryCompiler(binary: string): JsxbinCompiler {
    return {
        compile(source: string, target: string): void {
            execFileSync(binary, [source, target], { stdio: 'inherit' });
        },
    };
}

/** Resolve the compiler from an injected one or the configured binary. */
export function resolveJsxbinCompiler(
    options: Pick<JsxbinOptions, 'compiler' | 'binary'>
): JsxbinCompiler | undefined {
    if (options.compiler) return options.compiler;
    const binary = options.binary ?? defaultJsxbinBinary();
    return binary ? createBinaryCompiler(binary) : undefined;
}

function collectJsx(dir: string, out: string[] = []): string[] {
    if (!existsSync(dir)) return out;
    for (const entry of readdirSync(dir)) {
        const full = join(dir, entry);
        const stat = statSync(full);
        if (stat.isDirectory()) collectJsx(full, out);
        else if (full.endsWith('.jsx')) out.push(full);
    }
    return out;
}

/** Rewrite `<ScriptPath>…</ScriptPath>` from `.jsx` to `.jsxbin`. */
export function rewriteManifestScriptPaths(manifestPath: string): boolean {
    if (!existsSync(manifestPath)) return false;
    const xml = readFileSync(manifestPath, 'utf8');
    const next = xml.replace(/(<ScriptPath>[^<]*?)\.jsx(<\/ScriptPath>)/g, '$1.jsxbin$2');
    if (next === xml) return false;
    writeFileSync(manifestPath, next);
    return true;
}

/**
 * Compile every `.jsx` under `dir` according to the mode. Returns the produced
 * `.jsxbin` files, the removed `.jsx` files and whether the manifest was rewritten.
 */
export function applyJsxbin(options: JsxbinOptions): JsxbinResult {
    const mode: JsxbinMode = options.mode ?? 'off';
    const result: JsxbinResult = {
        mode,
        compiled: [],
        removed: [],
        manifestRewritten: false,
        skipped: false,
    };
    if (mode === 'off') return result;

    const compiler = resolveJsxbinCompiler(options);
    if (!compiler) {
        result.skipped = true;
        return result;
    }

    const files = collectJsx(options.dir);
    for (const source of files) {
        const target = `${source}bin`;
        compiler.compile(source, target);
        result.compiled.push(target);
    }

    if (mode === 'replace') {
        for (const source of files) {
            rmSync(source, { force: true });
            result.removed.push(source);
        }
        if (options.rewriteManifest !== false) {
            result.manifestRewritten = rewriteManifestScriptPaths(join(options.dir, MANIFEST_PATH));
        }
    }

    return result;
}
