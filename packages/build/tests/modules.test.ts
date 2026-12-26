import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { installModules, moduleDir, resolveModuleClosure } from '../src/modules/install.js';

function writePackage(root: string, name: string, pkg: object): void {
    const dir = moduleDir(root, name);
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, 'package.json'), JSON.stringify(pkg));
    writeFileSync(join(dir, 'index.js'), `module.exports = ${JSON.stringify(name)};`);
}

function makeSource(): string {
    const source = mkdtempSync(join(tmpdir(), 'cep-modules-'));
    writePackage(source, 'ws', { name: 'ws', version: '1.0.0', dependencies: { 'dep-a': '^1' } });
    writePackage(source, 'dep-a', { name: 'dep-a', dependencies: { 'dep-b': '^1' } });
    writePackage(source, 'dep-b', { name: 'dep-b' });
    writePackage(source, '@scope/pkg', { name: '@scope/pkg', dependencies: { 'dep-b': '^1' } });
    // A nested node_modules inside a package must not be copied.
    mkdirSync(join(source, 'ws', 'node_modules', 'nested'), { recursive: true });
    writeFileSync(join(source, 'ws', 'node_modules', 'nested', 'index.js'), '');
    return source;
}

describe('moduleDir', () => {
    it('handles scoped names', () => {
        expect(moduleDir('nm', 'ws')).toBe(join('nm', 'ws'));
        expect(moduleDir('nm', '@scope/pkg')).toBe(join('nm', '@scope', 'pkg'));
    });
});

describe('resolveModuleClosure', () => {
    it('resolves transitive dependencies in dependency order', () => {
        const source = makeSource();
        try {
            expect(resolveModuleClosure(source, ['ws'])).toEqual(['dep-b', 'dep-a', 'ws']);
        } finally {
            rmSync(source, { recursive: true, force: true });
        }
    });

    it('can skip dependencies', () => {
        const source = makeSource();
        try {
            expect(resolveModuleClosure(source, ['ws'], false)).toEqual(['ws']);
        } finally {
            rmSync(source, { recursive: true, force: true });
        }
    });
});

describe('installModules', () => {
    it('copies the requested modules + transitive deps', () => {
        const source = makeSource();
        const target = join(mkdtempSync(join(tmpdir(), 'cep-target-')), 'node_modules');
        try {
            const result = installModules({ source, target, modules: ['ws'] });
            expect(result.installed).toEqual(['ws']);
            expect(result.copied).toEqual(['dep-b', 'dep-a', 'ws']);
            expect(result.missing).toEqual([]);
            expect(existsSync(join(target, 'ws', 'index.js'))).toBe(true);
            expect(existsSync(join(target, 'dep-a', 'index.js'))).toBe(true);
            // Nested node_modules are skipped.
            expect(existsSync(join(target, 'ws', 'node_modules'))).toBe(false);
        } finally {
            rmSync(source, { recursive: true, force: true });
        }
    });

    it('installs a scoped module', () => {
        const source = makeSource();
        const target = join(mkdtempSync(join(tmpdir(), 'cep-target-')), 'node_modules');
        try {
            const result = installModules({ source, target, modules: ['@scope/pkg'] });
            expect(result.copied).toEqual(['dep-b', '@scope/pkg']);
            expect(existsSync(join(target, '@scope', 'pkg', 'index.js'))).toBe(true);
        } finally {
            rmSync(source, { recursive: true, force: true });
        }
    });

    it('reports missing modules', () => {
        const source = makeSource();
        const target = join(mkdtempSync(join(tmpdir(), 'cep-target-')), 'node_modules');
        try {
            const result = installModules({ source, target, modules: ['nope'] });
            expect(result.missing).toEqual(['nope']);
            expect(result.installed).toEqual([]);
        } finally {
            rmSync(source, { recursive: true, force: true });
        }
    });

    it('skips dependencies when disabled', () => {
        const source = makeSource();
        const target = join(mkdtempSync(join(tmpdir(), 'cep-target-')), 'node_modules');
        try {
            const result = installModules({ source, target, modules: ['ws'], dependencies: false });
            expect(result.copied).toEqual(['ws']);
        } finally {
            rmSync(source, { recursive: true, force: true });
        }
    });
});
