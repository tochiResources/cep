import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, describe, expect, it } from 'vitest';

import { buildManifest } from '../src/build.js';
import {
    defineCEP,
    defineCEPEvent,
    defineCEPEvents,
    defineCEPPanel,
    defineCEPPanels,
    loadCepConfig,
    loadCepEventConfig,
    loadCepPanelConfig,
    resolveCepConfig,
    toManifestExtensions,
} from '../src/config/index.js';

const PANEL = {
    id: 'main',
    title: 'Main',
    type: 'Panel',
    main: './main.html',
    size: { width: 100, height: 200 },
} as const;

describe('defineCEP', () => {
    it('maps panels to manifest extensions', () => {
        const config = defineCEP({
            bundleId: 'com.acme.ext',
            bundleName: 'Ext',
            bundleVersion: '1.0.0',
            panels: defineCEPPanels([PANEL]),
        });

        expect(config.bundleId).toBe('com.acme.ext');
        expect(config.panels).toHaveLength(1);
        expect(config.panels[0]).toMatchObject({
            id: 'com.acme.ext.main',
            mainPath: './main.html',
            scriptPath: './bin/index.jsx',
            menu: 'Main',
            size: { width: 100, height: 200 },
        });
        expect(config.panelConfigs).toHaveLength(1);
    });

    it('defaults the panels when none are given', () => {
        const config = defineCEP({
            bundleId: 'com.acme.ext',
            bundleName: 'Ext',
            bundleVersion: '1.0.0',
        });
        expect(config.panels.length).toBeGreaterThan(0);
    });

    it('allows omitting bundleName/bundleVersion when packageJson is enabled', () => {
        const config = defineCEP({ bundleId: 'com.acme.ext', packageJson: true });
        expect(config.bundleName).toBeUndefined();
        expect(config.bundleVersion).toBeUndefined();
    });

    it('carries the event map', () => {
        const events = defineCEPEvents({
            'app.ready': defineCEPEvent<{ version: string }>({ description: 'ready' }),
        });
        const config = defineCEP({
            bundleId: 'com.acme.ext',
            bundleName: 'Ext',
            bundleVersion: '1.0.0',
            events,
        });
        expect(Object.keys(config.events)).toEqual(['app.ready']);
    });
});

describe('toManifestExtensions', () => {
    it('applies the panel defaults', () => {
        const [extension] = toManifestExtensions('com.acme', [
            defineCEPPanel({
                id: 'p',
                title: 'P',
                type: 'Panel',
                main: './p.html',
                size: { width: 1, height: 2 },
            }),
        ]);
        expect(extension).toEqual({
            id: 'com.acme.p',
            mainPath: './p.html',
            scriptPath: './bin/index.jsx',
            type: 'Panel',
            menu: 'P',
            size: { width: 1, height: 2 },
            lifecycle: undefined,
        });
    });

    it('gives Custom panels no menu and leaves an omitted size to the emitter', () => {
        const extensions = toManifestExtensions('com.acme', [
            { id: 'host', title: 'Host', type: 'Custom', main: './host.html' },
        ]);
        expect(extensions[0]!.menu).toBeUndefined();
        expect(extensions[0]!.size).toBeUndefined();

        // CEP rejects a Custom extension without geometry, so the manifest
        // emitter fills in its hidden default size.
        const xml = buildManifest({ bundleId: 'com.acme', extensions });
        expect(xml).toContain('<Type>Custom</Type>');
        expect(xml).toContain('<Geometry>');
        expect(xml).not.toContain('<Menu>');
    });

    it('keeps an explicit size for Custom panels', () => {
        const [extension] = toManifestExtensions('com.acme', [
            {
                id: 'host',
                title: 'Host',
                type: 'Custom',
                main: './host.html',
                size: { width: 200, height: 100 },
            },
        ]);
        expect(extension!.size).toEqual({ width: 200, height: 100 });
        expect(extension!.menu).toBeUndefined();
    });
});

describe('config loaders', () => {
    let dir: string | undefined;

    afterEach(() => {
        if (dir) rmSync(dir, { recursive: true, force: true });
        dir = undefined;
    });

    it('loads JSON configs and resolves them together', async () => {
        dir = mkdtempSync(join(tmpdir(), 'cep-config-'));
        writeFileSync(
            join(dir, 'cep.panel.config.json'),
            JSON.stringify([{ id: 'main', title: 'Main' }])
        );
        writeFileSync(join(dir, 'cep.event.config.json'), JSON.stringify({ 'app.ready': null }));
        writeFileSync(join(dir, 'cep.config.json'), JSON.stringify({ bundleId: 'com.acme.ext' }));

        await expect(loadCepPanelConfig(dir)).resolves.toEqual([{ id: 'main', title: 'Main' }]);
        await expect(loadCepEventConfig(dir)).resolves.toEqual({ 'app.ready': null });
        await expect(loadCepConfig(dir)).resolves.toMatchObject({ bundleId: 'com.acme.ext' });

        const resolved = await resolveCepConfig(dir);
        expect(resolved.bundleId).toBe('com.acme.ext');
        expect(resolved.panels[0]?.id).toBe('com.acme.ext.main');
        expect(Object.keys(resolved.events)).toEqual(['app.ready']);
    });

    it('returns undefined when no config files exist', async () => {
        dir = mkdtempSync(join(tmpdir(), 'cep-config-empty-'));
        await expect(loadCepConfig(dir)).resolves.toBeUndefined();
        await expect(loadCepPanelConfig(dir)).resolves.toBeUndefined();
        await expect(loadCepEventConfig(dir)).resolves.toBeUndefined();
    });
});
