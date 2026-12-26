import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import AdmZip from 'adm-zip';
import { describe, expect, it } from 'vitest';

import { copyAssets } from '../src/assets/copy.js';
import { globToRegExp } from '../src/assets/glob.js';
import { copyZipAssets } from '../src/assets/zip.js';

function tempDir(prefix: string): string {
    return mkdtempSync(join(tmpdir(), prefix));
}

describe('copyAssets', () => {
    it('copies files preserving structure and honours exclude globs', () => {
        const root = tempDir('cep-assets-');
        const from = join(root, 'from');
        mkdirSync(join(from, 'fonts'), { recursive: true });
        mkdirSync(join(from, 'raw'), { recursive: true });
        writeFileSync(join(from, 'logo.png'), 'png');
        writeFileSync(join(from, 'fonts', 'main.woff2'), 'font');
        writeFileSync(join(from, 'raw', 'source.psd'), 'psd');
        try {
            const result = copyAssets({ from, to: join(root, 'to'), exclude: ['**/*.psd'] });
            expect(result.copied.sort()).toEqual(['fonts/main.woff2', 'logo.png']);
            expect(result.skipped).toEqual(['raw/source.psd']);
            expect(readFileSync(join(root, 'to', 'fonts', 'main.woff2'), 'utf8')).toBe('font');
        } finally {
            rmSync(root, { recursive: true, force: true });
        }
    });

    it('honours include globs', () => {
        const root = tempDir('cep-assets-');
        const from = join(root, 'from');
        mkdirSync(join(from, 'fonts'), { recursive: true });
        writeFileSync(join(from, 'logo.png'), 'x');
        writeFileSync(join(from, 'fonts', 'a.woff2'), 'y');
        try {
            const result = copyAssets({ from, to: join(root, 'to'), include: ['fonts/**'] });
            expect(result.copied).toEqual(['fonts/a.woff2']);
        } finally {
            rmSync(root, { recursive: true, force: true });
        }
    });
});

describe('copyZipAssets', () => {
    it('bundles sidecar files into a delivery zip', () => {
        const root = tempDir('cep-zip-');
        const license = join(root, 'LICENSE');
        const readme = join(root, 'README.md');
        writeFileSync(license, 'MIT');
        writeFileSync(readme, '# readme');
        const zipPath = join(root, 'delivery.zip');
        try {
            const result = copyZipAssets({
                zipPath,
                assets: [license, { source: readme, target: 'docs/README.md' }],
            });
            expect(result.added).toEqual(['LICENSE', 'docs/README.md']);
            const names = new AdmZip(zipPath)
                .getEntries()
                .map(entry => entry.entryName)
                .sort();
            expect(names).toEqual(['LICENSE', 'docs/README.md']);
        } finally {
            rmSync(root, { recursive: true, force: true });
        }
    });
});

describe('globToRegExp', () => {
    it('supports * and **', () => {
        expect(globToRegExp('**/*.psd').test('a/b/c.psd')).toBe(true);
        expect(globToRegExp('*.png').test('a/b.png')).toBe(false);
        expect(globToRegExp('*.png').test('logo.png')).toBe(true);
    });
});
