import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import {
    applyJsxbin,
    createBinaryCompiler,
    resolveJsxbinCompiler,
    rewriteManifestScriptPaths,
} from '../src/jsxbin/index.js';
import type { JsxbinCompiler } from '../src/types/jsxbin.js';

function makeDist(): string {
    const dir = mkdtempSync(join(tmpdir(), 'cep-jsxbin-'));
    mkdirSync(join(dir, 'bin', 'scripts'), { recursive: true });
    mkdirSync(join(dir, 'CSXS'), { recursive: true });
    writeFileSync(join(dir, 'bin', 'index.jsx'), 'host();');
    writeFileSync(join(dir, 'bin', 'scripts', 'launcherUtils.jsx'), 'launcher();');
    writeFileSync(
        join(dir, 'CSXS', 'manifest.xml'),
        '<MainPath>./index.html</MainPath><ScriptPath>./bin/index.jsx</ScriptPath><ScriptPath>./bin/scripts/launcherUtils.jsx</ScriptPath>'
    );
    return dir;
}

function recordingCompiler(): { compiler: JsxbinCompiler; calls: Array<[string, string]> } {
    const calls: Array<[string, string]> = [];
    return {
        calls,
        compiler: {
            compile: (source, target) => {
                calls.push([source, target]);
                writeFileSync(target, `bin:${source}`);
            },
        },
    };
}

describe('applyJsxbin', () => {
    it('does nothing in off mode', () => {
        const dir = makeDist();
        try {
            const result = applyJsxbin({ mode: 'off', dir });
            expect(result).toEqual({
                mode: 'off',
                compiled: [],
                removed: [],
                manifestRewritten: false,
                skipped: false,
            });
        } finally {
            rmSync(dir, { recursive: true, force: true });
        }
    });

    it('copies compiled files and keeps the .jsx in copy mode', () => {
        const dir = makeDist();
        const { compiler, calls } = recordingCompiler();
        try {
            const result = applyJsxbin({ mode: 'copy', dir, compiler });
            expect(result.compiled).toHaveLength(2);
            expect(result.removed).toEqual([]);
            expect(result.manifestRewritten).toBe(false);
            expect(calls.every(([, target]) => target.endsWith('.jsxbin'))).toBe(true);
            expect(existsSync(join(dir, 'bin', 'index.jsx'))).toBe(true);
            expect(existsSync(join(dir, 'bin', 'index.jsxbin'))).toBe(true);
        } finally {
            rmSync(dir, { recursive: true, force: true });
        }
    });

    it('replaces .jsx and rewrites the manifest in replace mode', () => {
        const dir = makeDist();
        const { compiler } = recordingCompiler();
        try {
            const result = applyJsxbin({ mode: 'replace', dir, compiler });
            expect(result.removed).toHaveLength(2);
            expect(result.manifestRewritten).toBe(true);
            expect(existsSync(join(dir, 'bin', 'index.jsx'))).toBe(false);
            expect(existsSync(join(dir, 'bin', 'index.jsxbin'))).toBe(true);
            const manifest = readFileSync(join(dir, 'CSXS', 'manifest.xml'), 'utf8');
            expect(manifest).toContain('./bin/index.jsxbin');
            expect(manifest).not.toContain('index.jsx<');
        } finally {
            rmSync(dir, { recursive: true, force: true });
        }
    });

    it('skips when no compiler is available', () => {
        const dir = makeDist();
        const previous = process.env.JSXBIN_BIN;
        delete process.env.JSXBIN_BIN;
        try {
            const result = applyJsxbin({ mode: 'replace', dir });
            expect(result.skipped).toBe(true);
            expect(result.compiled).toEqual([]);
            expect(existsSync(join(dir, 'bin', 'index.jsx'))).toBe(true);
        } finally {
            if (previous !== undefined) process.env.JSXBIN_BIN = previous;
            rmSync(dir, { recursive: true, force: true });
        }
    });
});

describe('jsxbin helpers', () => {
    it('resolves an injected compiler first', () => {
        const { compiler } = recordingCompiler();
        expect(resolveJsxbinCompiler({ compiler })).toBe(compiler);
    });

    it('resolves a binary compiler from an explicit path', () => {
        const resolved = resolveJsxbinCompiler({ binary: 'C:/tools/jsxbin' });
        expect(resolved).toBeDefined();
        expect(typeof resolved?.compile).toBe('function');
    });

    it('creates a binary compiler', () => {
        expect(typeof createBinaryCompiler('jsxbin').compile).toBe('function');
    });

    it('returns false when there is nothing to rewrite', () => {
        const dir = mkdtempSync(join(tmpdir(), 'cep-manifest-'));
        try {
            expect(rewriteManifestScriptPaths(join(dir, 'CSXS', 'manifest.xml'))).toBe(false);
        } finally {
            rmSync(dir, { recursive: true, force: true });
        }
    });
});
