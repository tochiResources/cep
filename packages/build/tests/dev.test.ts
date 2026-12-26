import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { buildDebugXml, removeDebugFile, writeDebugFile } from '../src/dev/debug.js';
import { resolveExtensionsDir } from '../src/dev/paths.js';
import { writeDevRedirect } from '../src/dev/redirect.js';
import { linkExtension, unlinkExtension } from '../src/dev/symlink.js';

describe('dev · extensions dir', () => {
    it('resolves the local + global folders per platform', () => {
        expect(
            resolveExtensionsDir({
                platform: 'win32',
                scope: 'local',
                env: { APPDATA: 'C:/Users/x/AppData/Roaming' },
            })
        ).toBe(join('C:/Users/x/AppData/Roaming', 'Adobe', 'CEP', 'extensions'));
        expect(
            resolveExtensionsDir({
                platform: 'win32',
                scope: 'global',
                env: { 'ProgramFiles(x86)': 'C:/PF' },
            })
        ).toBe(join('C:/PF', 'Common Files', 'Adobe', 'CEP', 'extensions'));
        expect(resolveExtensionsDir({ platform: 'darwin', scope: 'local', home: '/Users/x' })).toBe(
            join('/Users/x', 'Library', 'Application Support', 'Adobe', 'CEP', 'extensions')
        );
        expect(resolveExtensionsDir({ platform: 'darwin', scope: 'global' })).toBe(
            '/Library/Application Support/Adobe/CEP/extensions'
        );
    });
});

describe('dev · .debug file', () => {
    it('builds the debug XML', () => {
        const xml = buildDebugXml({ extensionIds: ['com.x.panel'], port: 8092 });
        expect(xml).toContain('<Extension Id="com.x.panel">');
        expect(xml).toContain('<Host Name="AEFT" Port="8092" />');
    });

    it('writes and removes the file', () => {
        const dir = mkdtempSync(join(tmpdir(), 'cep-debug-'));
        try {
            const result = writeDebugFile(dir, { port: 9000 });
            expect(result.debugPath).toBe(join(dir, '.debug'));
            expect(existsSync(result.debugPath)).toBe(true);
            expect(removeDebugFile(dir)).toBe(true);
            expect(removeDebugFile(dir)).toBe(false);
        } finally {
            rmSync(dir, { recursive: true, force: true });
        }
    });
});

describe('dev · redirect', () => {
    it('writes an HTML redirect to the dev server', () => {
        const dir = mkdtempSync(join(tmpdir(), 'cep-redirect-'));
        try {
            const result = writeDevRedirect(dir, {
                devServer: 'http://127.0.0.1:5173',
                files: ['index.html'],
            });
            expect(result.files).toHaveLength(1);
            expect(readFileSync(result.files[0] as string, 'utf8')).toContain(
                'location.replace("http://127.0.0.1:5173/index.html")'
            );
        } finally {
            rmSync(dir, { recursive: true, force: true });
        }
    });
});

describe('dev · symlink', () => {
    it('links dist into the extensions folder and unlinks it', () => {
        const root = mkdtempSync(join(tmpdir(), 'cep-link-'));
        const dist = join(root, 'dist');
        const extensionsDir = join(root, 'extensions');
        mkdirSync(dist, { recursive: true });
        writeFileSync(join(dist, 'index.html'), '<html></html>');
        try {
            const result = linkExtension({ distDir: dist, bundleId: 'com.x', extensionsDir });
            expect(result.linkPath).toBe(join(extensionsDir, 'com.x'));
            expect(existsSync(join(result.linkPath, 'index.html'))).toBe(true);
            expect(unlinkExtension({ distDir: dist, bundleId: 'com.x', extensionsDir })).toBe(true);
            expect(existsSync(result.linkPath)).toBe(false);
        } finally {
            rmSync(root, { recursive: true, force: true });
        }
    });
});
