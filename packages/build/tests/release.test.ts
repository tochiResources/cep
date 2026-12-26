import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import AdmZip from 'adm-zip';
import { describe, expect, it } from 'vitest';

import { buildExtension, defineCepConfig, loadCepConfig } from '../src/config.js';
import { buildRelease } from '../src/release/index.js';
import type { JsxbinCompiler } from '../src/types/jsxbin.js';
import type { ZxpExec } from '../src/types/zxp.js';

function makeProject(): string {
    const dir = mkdtempSync(join(tmpdir(), 'cep-release-'));
    mkdirSync(join(dir, 'dist', 'bin', 'scripts'), { recursive: true });
    writeFileSync(join(dir, 'dist', 'index.html'), '<html><div id="root"></div></html>');
    writeFileSync(join(dir, 'dist', 'launcher.html'), '<html></html>');
    writeFileSync(join(dir, 'dist', 'bin', 'index.jsx'), 'host();');
    writeFileSync(join(dir, 'dist', 'bin', 'scripts', 'launcherUtils.jsx'), 'launcher();');
    return dir;
}

const compiler: JsxbinCompiler = {
    compile: (source, target) => writeFileSync(target, `bin:${source}`),
};

const fakeSignExec: ZxpExec = (_cmd, args) => {
    // args = ['-sign', source, target, cert, password, ...]
    writeFileSync(args[2]!, 'signed');
};

function baseConfig() {
    return defineCepConfig({
        bundleId: 'com.test.ext',
        bundleName: 'TestExt',
        bundleVersion: '2.3.4',
        tag: 'beta',
        paths: { dist: 'dist', outRoot: 'out' },
    });
}

describe('defineCepConfig', () => {
    it('merges partial configs over the defaults', () => {
        const config = defineCepConfig({ bundleVersion: '9.9.9', host: { name: 'AEFT' } as never });
        expect(config.bundleId).toBe('com.example.cep');
        expect(config.bundleVersion).toBe('9.9.9');
        expect(config.host.version).toBe('12.0');
        expect(config.host.csxsVersion).toBe('5.0');
        expect(config.panels.length).toBe(3);
        expect(config.jsxbin).toBe('off');
    });
});

describe('buildExtension', () => {
    it('writes the manifest and packages the extension', () => {
        const dir = makeProject();
        try {
            const result = buildExtension(baseConfig(), { root: dir, cepInstall: false });
            // Version suffixing is off by default → named after the bundle id.
            expect(result.package.releaseName).toBe('com.test.ext');
            expect(existsSync(result.manifestPath)).toBe(true);
            const manifest = readFileSync(result.manifestPath, 'utf8');
            expect(manifest).toContain('ExtensionBundleId="com.test.ext"');
            expect(manifest).toContain('ExtensionBundleVersion="2.3.4"');
            expect(existsSync(result.package.zipPath)).toBe(true);
            expect(existsSync(result.package.zxpPath)).toBe(true);
            expect(result.package.signed).toBe(false);
        } finally {
            rmSync(dir, { recursive: true, force: true });
        }
    });

    it('suffixes the version/tag when enabled', () => {
        const dir = makeProject();
        try {
            const config = defineCepConfig({ ...baseConfig(), suffixVersion: true });
            const result = buildExtension(config, { root: dir, cepInstall: false });
            expect(result.package.releaseName).toBe('com.test.ext-2.3.4-beta');
        } finally {
            rmSync(dir, { recursive: true, force: true });
        }
    });

    it('compiles JSXBIN into the release copy only', () => {
        const dir = makeProject();
        try {
            const config = defineCepConfig({ ...baseConfig(), jsxbin: 'replace' });
            const result = buildExtension(config, {
                root: dir,
                jsxbinCompiler: compiler,
                cepInstall: false,
            });
            const release = result.package.releaseDir;
            expect(existsSync(join(release, 'bin', 'index.jsxbin'))).toBe(true);
            expect(existsSync(join(release, 'bin', 'index.jsx'))).toBe(false);
            // dist keeps the readable bundle
            expect(existsSync(join(dir, 'dist', 'bin', 'index.jsx'))).toBe(true);
            const manifest = readFileSync(join(release, 'CSXS', 'manifest.xml'), 'utf8');
            expect(manifest).toContain('index.jsxbin');
        } finally {
            rmSync(dir, { recursive: true, force: true });
        }
    });

    it('signs the zxp when a signer is configured', () => {
        const dir = makeProject();
        const signCmd = join(dir, 'ZXPSignCmd.exe');
        writeFileSync(signCmd, 'stub');
        try {
            const config = defineCepConfig({
                ...baseConfig(),
                zxp: { signCmd, cert: 'cert.p12', password: 'pw' },
            });
            const result = buildExtension(config, {
                root: dir,
                zxpExec: fakeSignExec,
                cepInstall: false,
            });
            expect(result.package.signed).toBe(true);
            expect(result.package.signing.tsa).toBe('http://timestamp.digicert.com');
        } finally {
            rmSync(dir, { recursive: true, force: true });
        }
    });
});

describe('buildRelease', () => {
    it('writes checksums and a combined release zip', () => {
        const dir = makeProject();
        try {
            const result = buildRelease({ config: baseConfig(), root: dir, cepInstall: false });
            expect(existsSync(result.checksumsPath)).toBe(true);
            const lines = readFileSync(result.checksumsPath, 'utf8').trim().split('\n');
            expect(lines).toHaveLength(2);
            // Paths are relative to the output dir (no absolute/drive prefix).
            expect(lines[0]).toMatch(/^[0-9a-f]{64} {2}[^\\/]+\.zip$/);
            expect(lines[1]).toMatch(/^[0-9a-f]{64} {2}[^\\/]+\.zxp$/);

            expect(result.releaseZipPath).toBeDefined();
            const zip = new AdmZip(result.releaseZipPath!);
            const entries = zip.getEntries().map(entry => entry.entryName);
            expect(entries).toContain('checksums.txt');
            expect(entries.some(name => name.endsWith('.zxp'))).toBe(true);
            expect(entries.some(name => name.endsWith('.zip'))).toBe(true);
        } finally {
            rmSync(dir, { recursive: true, force: true });
        }
    });
});

describe('loadCepConfig', () => {
    it('loads and merges a JSON config', async () => {
        const dir = mkdtempSync(join(tmpdir(), 'cep-config-'));
        const path = join(dir, 'cep.config.json');
        writeFileSync(
            path,
            JSON.stringify({
                bundleId: 'com.json.ext',
                bundleVersion: '1.2.3',
                paths: { dist: 'build' },
            })
        );
        try {
            const config = await loadCepConfig(path);
            expect(config.bundleId).toBe('com.json.ext');
            expect(config.bundleVersion).toBe('1.2.3');
            expect(config.paths.dist).toBe('build');
            expect(config.bundleName).toBe('CepExtension');
        } finally {
            rmSync(dir, { recursive: true, force: true });
        }
    });

    it('throws for a missing config', async () => {
        await expect(loadCepConfig('does-not-exist.json')).rejects.toThrow('not found');
    });
});
