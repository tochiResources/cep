import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { describe, expect, it, vi } from 'vitest';

import { checkDistArtifacts, readDistArtifacts } from '../src/matrix/artifacts.js';
import { runMatrix } from '../src/matrix/runner.js';
import { createStaticLauncher } from '../src/matrix/static.js';
import { DEFAULT_MATRIX_TARGETS, parseMatrixTargets } from '../src/matrix/targets.js';
import type { MatrixBrowser, MatrixLauncher } from '../src/types/matrix.js';

function makeFixture(): string {
    const dir = mkdtempSync(join(tmpdir(), 'cep-matrix-'));
    mkdirSync(join(dir, 'assets'), { recursive: true });
    writeFileSync(
        join(dir, 'index.html'),
        '<html><head><link rel="stylesheet" href="./assets/app.css"></head><body><div id="root"></div><script type="module" src="./assets/app.js"></script></body></html>'
    );
    writeFileSync(join(dir, 'launcher.html'), '<html><body><div id="root"></div></body></html>');
    writeFileSync(
        join(dir, 'assets', 'app.js'),
        'function boot(){requestAnimationFrame(function(){});new XMLHttpRequest();}"cep-fallback";"js.map-set";"js.symbol";'
    );
    writeFileSync(join(dir, 'assets', 'app.css'), '.a{color:#fff}');
    return dir;
}

describe('parseMatrixTargets', () => {
    it('parses source (s) and dist targets', () => {
        expect(parseMatrixTargets('120s,57s,49,41,37')).toEqual([
            { chrome: 120, mode: 'source' },
            { chrome: 57, mode: 'source' },
            { chrome: 49, mode: 'dist' },
            { chrome: 41, mode: 'dist' },
            { chrome: 37, mode: 'dist' },
        ]);
    });

    it('ignores junk tokens', () => {
        expect(parseMatrixTargets(' ,nope, 37 ')).toEqual([{ chrome: 37, mode: 'dist' }]);
    });

    it('exposes a standard matrix', () => {
        expect(DEFAULT_MATRIX_TARGETS.some(target => target.chrome === 37)).toBe(true);
        expect(DEFAULT_MATRIX_TARGETS.some(target => target.mode === 'source')).toBe(true);
    });
});

describe('dist artifacts', () => {
    it('reads the html and referenced assets', () => {
        const dir = makeFixture();
        try {
            const artifacts = readDistArtifacts(dir);
            expect(artifacts.indexHtml).toContain('id="root"');
            expect(artifacts.scripts).toEqual(['./assets/app.js']);
            expect(artifacts.styles).toEqual(['./assets/app.css']);
        } finally {
            rmSync(dir, { recursive: true, force: true });
        }
    });

    it('passes every check on a good build', () => {
        const dir = makeFixture();
        try {
            const checks = checkDistArtifacts(dir);
            expect(checks.every(check => check.ok)).toBe(true);
            expect(checks.map(check => check.name)).toContain('polyfills');
            expect(checks.map(check => check.name)).toContain('fallback');
        } finally {
            rmSync(dir, { recursive: true, force: true });
        }
    });

    it('fails on an empty dist', () => {
        const dir = mkdtempSync(join(tmpdir(), 'cep-matrix-empty-'));
        try {
            const checks = checkDistArtifacts(dir);
            expect(checks.every(check => check.ok)).toBe(false);
            expect(checks.find(check => check.name === 'index-html')?.ok).toBe(false);
        } finally {
            rmSync(dir, { recursive: true, force: true });
        }
    });
});

describe('runMatrix', () => {
    it('runs the static launcher over dist targets and skips source targets', async () => {
        const dir = makeFixture();
        try {
            const report = await runMatrix({
                dist: dir,
                targets: [
                    { chrome: 49, mode: 'dist' },
                    { chrome: 57, mode: 'source' },
                ],
            });
            expect(report.ok).toBe(true);
            expect(report.results).toHaveLength(2);
            expect(report.results[1]!.checks[0]!.name).toBe('source-skip');
        } finally {
            rmSync(dir, { recursive: true, force: true });
        }
    });

    it('reports failure when a check fails', async () => {
        const dir = mkdtempSync(join(tmpdir(), 'cep-matrix-empty2-'));
        try {
            const report = await runMatrix({ dist: dir, targets: [{ chrome: 37, mode: 'dist' }] });
            expect(report.ok).toBe(false);
        } finally {
            rmSync(dir, { recursive: true, force: true });
        }
    });

    it('uses an injected launcher and always closes it', async () => {
        const close = vi.fn(async () => {});
        const browser: MatrixBrowser = {
            run: async target => [{ name: `chrome-${target.chrome}`, ok: true }],
            close,
        };
        const launcher: MatrixLauncher = { launch: async () => browser };
        const report = await runMatrix({
            dist: 'ignored',
            targets: [{ chrome: 99, mode: 'source' }],
            launcher,
        });
        expect(report.ok).toBe(true);
        expect(report.results[0]!.checks[0]!.name).toBe('chrome-99');
        expect(close).toHaveBeenCalledTimes(1);
    });

    it('exposes the static launcher factory', async () => {
        const launcher = createStaticLauncher('missing');
        const browser = await launcher.launch();
        await browser.close();
        expect(typeof browser.run).toBe('function');
    });
});
