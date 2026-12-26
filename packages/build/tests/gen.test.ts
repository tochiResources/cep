import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, describe, expect, it } from 'vitest';

import {
    extractBundleId,
    extractEvents,
    extractPanels,
    generateCepTypes,
} from '../src/gen/codegen.js';

const EVENT_SOURCE = `import { defineCEPEvent, defineCEPEvents } from '@tochii/cep/config';

export default defineCEPEvents({
    'app.ready': defineCEPEvent<{ version: string }>({ description: 'ready' }),
    'files.changed': defineCEPEvent<{ path: string; kind: 'add' | 'remove' }>(),
    ping: defineCEPEvent(),
});
`;

const PANEL_SOURCE = `import { defineCEPPanel, defineCEPPanels } from '@tochii/cep/config';

export default defineCEPPanels([
    defineCEPPanel({ id: 'main', title: 'Main' }),
    defineCEPPanel({ id: 'launcher', title: 'Launcher', type: 'Panel' }),
]);
`;

const PROJECT_SOURCE = `import { defineCEP } from '@tochii/cep/config';

export default defineCEP({ bundleId: 'com.acme.ext', bundleName: 'Ext' });
`;

const INLINE_SOURCE = `import { defineCEP, defineCEPEvent, defineCEPPanel } from '@tochii/cep/config';

export default defineCEP({
    bundleId: 'com.acme.ext',
    panels: [defineCEPPanel({ id: 'main', title: 'Main' })],
    events: { 'app.ready': defineCEPEvent<{ version: string }>() },
});
`;

describe('extractEvents', () => {
    it('extracts names and verbatim payload types', () => {
        expect(extractEvents(EVENT_SOURCE)).toEqual([
            { name: 'app.ready', payload: '{ version: string }', description: 'ready' },
            { name: 'files.changed', payload: "{ path: string; kind: 'add' | 'remove' }" },
            { name: 'ping', payload: 'unknown' },
        ]);
    });

    it('supports a plain object default export with customEvent', () => {
        expect(extractEvents('export default { x: customEvent<number>() };')).toEqual([
            { name: 'x', payload: 'number' },
        ]);
    });
});

describe('extractPanels', () => {
    it('extracts panel ids', () => {
        expect(extractPanels(PANEL_SOURCE).map(panel => panel.id)).toEqual(['main', 'launcher']);
    });
});

describe('extractBundleId', () => {
    it('extracts the bundle id from defineCEP', () => {
        expect(extractBundleId(PROJECT_SOURCE)).toBe('com.acme.ext');
    });
});

describe('inline config (panels/events in cep.config)', () => {
    it('extracts panels, events and the bundle id', () => {
        expect(extractEvents(INLINE_SOURCE)).toEqual([
            { name: 'app.ready', payload: '{ version: string }' },
        ]);
        expect(extractPanels(INLINE_SOURCE).map(panel => panel.id)).toEqual(['main']);
        expect(extractBundleId(INLINE_SOURCE)).toBe('com.acme.ext');
    });
});

describe('generateCepTypes', () => {
    let dir: string | undefined;

    afterEach(() => {
        if (dir) rmSync(dir, { recursive: true, force: true });
        dir = undefined;
    });

    it('writes cep.types.gen.ts and cep.types.d.ts', () => {
        dir = mkdtempSync(join(tmpdir(), 'cep-gen-'));
        writeFileSync(join(dir, 'cep.event.config.ts'), EVENT_SOURCE);
        writeFileSync(join(dir, 'cep.panel.config.ts'), PANEL_SOURCE);
        writeFileSync(join(dir, 'cep.config.ts'), PROJECT_SOURCE);

        const result = generateCepTypes({ dir });
        expect(result.events).toHaveLength(3);
        expect(result.panels).toHaveLength(2);

        const gen = readFileSync(result.outFile, 'utf8');
        expect(gen).toContain("import { customEvent } from '@tochii/cep/panel';");
        expect(gen).toContain('/** ready */');
        expect(gen).toContain('"app.ready": customEvent<{ version: string }>(),');
        expect(gen).toContain('export type CepPanels = {');
        expect(gen).toContain('"main": CepPanelConfig &');
        expect(gen).toContain('export type CepPanelId = keyof CepPanels;');
        expect(gen).toContain('export type CepCustomEvents = typeof cepEvents;');
        expect(gen).toContain('export type CepConfig = Omit<CepProjectConfig');

        const env = readFileSync(result.envFile, 'utf8');
        expect(env).toContain('declare global {');
        expect(env).toContain('interface CepCustomEvents {');
        expect(env).toContain('/** ready */');
        expect(env).toContain('"app.ready": { version: string };');
        expect(env).toContain('type CepPanels = {');
        expect(env).toContain('"main": CepPanelConfig &');
        expect(env).toContain('type CepPanelId = keyof CepPanels;');
        expect(env).toContain('type CepBundleId = "com.acme.ext";');
        expect(env).toContain('type CepConfig = Omit<CepProjectConfig');
    });

    it('omits the customEvent import when there are no custom events', () => {
        dir = mkdtempSync(join(tmpdir(), 'cep-gen-noevents-'));
        writeFileSync(
            join(dir, 'cep.config.ts'),
            "import { defineCEP } from '@tochii/cep/config';\nexport default defineCEP({ bundleId: 'com.acme.ext', events: {} });\n"
        );

        const result = generateCepTypes({ dir });
        const gen = readFileSync(result.outFile, 'utf8');
        expect(gen).not.toContain('customEvent');
        expect(gen).toContain(
            "import type { CepPanelConfig, CepProjectConfig } from '@tochii/cep/config';"
        );
    });

    it('reads panels/events inlined in cep.config.ts', () => {
        dir = mkdtempSync(join(tmpdir(), 'cep-gen-inline-'));
        writeFileSync(join(dir, 'cep.config.ts'), INLINE_SOURCE);

        const result = generateCepTypes({ dir });
        expect(result.events).toEqual([{ name: 'app.ready', payload: '{ version: string }' }]);
        expect(result.panels.map(panel => panel.id)).toEqual(['main']);
        expect(readFileSync(result.envFile, 'utf8')).toContain(
            'type CepBundleId = "com.acme.ext";'
        );
    });

    it('resolves bundle fields from package.json when packageJson is enabled', () => {
        dir = mkdtempSync(join(tmpdir(), 'cep-gen-pkg-'));
        writeFileSync(
            join(dir, 'package.json'),
            JSON.stringify({ name: '@acme/my-ext', version: '1.2.3-beta' })
        );
        writeFileSync(
            join(dir, 'cep.config.ts'),
            "import { defineCEP } from '@tochii/cep/config';\nexport default defineCEP({ bundleName: 'My Ext', packageJson: true, events: {} });\n"
        );

        const result = generateCepTypes({ dir });
        const env = readFileSync(result.envFile, 'utf8');
        // `@acme/my-ext` → slugified + scope-stripped.
        expect(env).toContain('type CepBundleId = "my-ext";');
        expect(env).toContain('type CepBundleVersion = "1.2.3";');
        expect(env).toContain('type CepBundleName = "My Ext";');
        expect(env).toContain('type CepTag = "beta";');
    });
});
