import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { installCepExtension } from '../src/package/package.js';

describe('package · installCepExtension', () => {
    it('copies the built tree into extensions/<bundleId>', () => {
        const root = mkdtempSync(join(tmpdir(), 'cep-install-'));
        const dist = join(root, 'dist');
        const extensionsDir = join(root, 'extensions');
        mkdirSync(dist, { recursive: true });
        writeFileSync(join(dist, 'index.html'), '<html></html>');
        try {
            const target = installCepExtension({
                sourceDir: dist,
                bundleId: 'com.x',
                extensionsDir,
            });
            expect(target).toBe(join(extensionsDir, 'com.x'));
            expect(existsSync(join(target, 'index.html'))).toBe(true);
        } finally {
            rmSync(root, { recursive: true, force: true });
        }
    });

    it('replaces an existing install', () => {
        const root = mkdtempSync(join(tmpdir(), 'cep-install-'));
        const dist = join(root, 'dist');
        const extensionsDir = join(root, 'extensions');
        mkdirSync(join(extensionsDir, 'com.x'), { recursive: true });
        writeFileSync(join(extensionsDir, 'com.x', 'stale.html'), 'old');
        mkdirSync(dist, { recursive: true });
        writeFileSync(join(dist, 'index.html'), 'new');
        try {
            const target = installCepExtension({
                sourceDir: dist,
                bundleId: 'com.x',
                extensionsDir,
            });
            expect(existsSync(join(target, 'index.html'))).toBe(true);
            expect(existsSync(join(target, 'stale.html'))).toBe(false);
        } finally {
            rmSync(root, { recursive: true, force: true });
        }
    });

    it('throws when the source is missing', () => {
        const root = mkdtempSync(join(tmpdir(), 'cep-install-'));
        try {
            expect(() =>
                installCepExtension({
                    sourceDir: join(root, 'nope'),
                    bundleId: 'com.x',
                    extensionsDir: join(root, 'extensions'),
                })
            ).toThrow(/source directory not found/);
        } finally {
            rmSync(root, { recursive: true, force: true });
        }
    });
});
