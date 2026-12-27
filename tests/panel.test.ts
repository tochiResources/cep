import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { base64Encode, createJsCryptoProvider, seal } from '@tochii/cep-shared/crypto';

import { BridgeError, createPanelClient, customEvent } from '../src/panel/index.js';

let cepListeners: Record<string, Array<(event: unknown) => void>> = {};

function dispatchFromCep(type: string, data: unknown): void {
    for (const handler of cepListeners[type] ?? []) handler({ type, data });
}

beforeEach(() => {
    cepListeners = {};
    const cep = {
        addEventListener: (type: string, listener: (event: unknown) => void) => {
            if (!cepListeners[type]) cepListeners[type] = [];
            cepListeners[type].push(listener);
        },
        removeEventListener: (type: string, listener: (event: unknown) => void) => {
            cepListeners[type] = (cepListeners[type] ?? []).filter(item => item !== listener);
        },
        dispatchEvent: () => {},
    };
    (globalThis as unknown as { window: unknown }).window = { __adobe_cep__: cep };
});

afterEach(() => {
    delete (globalThis as unknown as { window?: unknown }).window;
});

describe('cep panel client', () => {
    it('builds a cep_dispatch script and unwraps data', async () => {
        const scripts: string[] = [];
        const client = createPanelClient({
            evalScript: async script => {
                scripts.push(script);
                return JSON.stringify({ ok: true, data: { pong: true } });
            },
        });

        const result = await client.call('ping');
        expect(result).toEqual({ pong: true });
        expect(scripts[0]).toContain('cep_dispatch("ping"');
    });

    it('serializes the payload as a JSON string', async () => {
        let captured = '';
        const client = createPanelClient({
            evalScript: async script => {
                captured = script;
                return JSON.stringify({ ok: true, data: {} });
            },
        });

        await client.call('custom.event', { origin: 'TopLeft' });
        expect(captured).toContain('origin');
        expect(captured).toContain('TopLeft');
    });

    it('throws on ok:false', async () => {
        const client = createPanelClient({
            evalScript: async () =>
                JSON.stringify({ ok: false, error: { code: 'x', message: 'boom' } }),
        });
        await expect(client.call('x')).rejects.toThrow('boom');
    });

    it('throws a BridgeError when the host returns a non-JSON string', async () => {
        const client = createPanelClient({
            evalScript: async () => 'EvalScript error: aetoosb_dispatch is undefined',
        });
        await expect(client.call('x')).rejects.toThrow(/invalid response/);
    });

    it('throws an exported BridgeError with the call details', async () => {
        const client = createPanelClient({
            evalScript: async () =>
                JSON.stringify({ ok: false, error: { code: 'not_found', message: 'nope' } }),
        });
        const error = await client.call('files.read').catch((caught: unknown) => caught);
        expect(error).toBeInstanceOf(BridgeError);
        expect(error).toMatchObject({
            code: 'bridge_failed',
            context: { event: 'files.read', reason: 'not_found' },
        });
    });

    it('calls a custom dispatch global', async () => {
        const scripts: string[] = [];
        const client = createPanelClient({
            dispatchName: 'acme_dispatch',
            evalScript: async script => {
                scripts.push(script);
                return JSON.stringify({ ok: true, data: 1 });
            },
        });

        await client.call('ping');
        await client.host.info();
        expect(scripts[0]).toContain('acme_dispatch("ping"');
        expect(scripts[1]).toContain('acme_dispatch("host.info"');
        expect(scripts.join('\n')).not.toContain('cep_dispatch');
    });

    it('throws the error built by createError', async () => {
        class AcmeError extends Error {}
        const seen: unknown[] = [];
        const client = createPanelClient({
            evalScript: async () => '',
            createError: (message, details) => {
                seen.push(details);
                return new AcmeError(message);
            },
        });

        await expect(client.call('ping')).rejects.toBeInstanceOf(AcmeError);
        expect(seen).toEqual([{ event: 'ping', reason: 'no_response' }]);
    });

    it('throws a BridgeError when the host returns nothing', async () => {
        const client = createPanelClient({ evalScript: async () => '' });
        await expect(client.call('x')).rejects.toThrow(/returned nothing/);
    });

    it('emits panel events', () => {
        const client = createPanelClient({ evalScript: async () => '' });
        const seen: unknown[] = [];
        const off = client.on('progress', payload => seen.push(payload));
        client.emit('progress', 50);
        off();
        client.emit('progress', 99);
        expect(seen).toEqual([50]);
    });

    it('exposes the CEP runtime + generic event namespaces', () => {
        const client = createPanelClient({
            evalScript: async () => JSON.stringify({ ok: true, data: {} }),
        });
        expect(typeof client.csInterface.getExtensionID).toBe('function');
        expect(typeof client.events.listen).toBe('function');
        expect(typeof client.system.requestOpenExtension).toBe('function');
        expect(typeof client.fs.showOpenDialog).toBe('function');
        expect(typeof client.menus.setPanelFlyoutMenu).toBe('function');
        expect(typeof client.environment.subscribeTheme).toBe('function');
        expect(typeof client.host.info).toBe('function');
        expect(typeof client.headless.ping).toBe('function');
        expect(typeof client.notifications.on).toBe('function');
    });

    it('parses typed host notifications from the CSEvent push channel', () => {
        const client = createPanelClient({ evalScript: async () => '' });
        const seen: unknown[] = [];
        const off = client.notifications.on('cep.progress', payload => seen.push(payload));
        dispatchFromCep('cep.progress', '{"percent":50}');
        off();
        dispatchFromCep('cep.progress', '{"percent":99}');
        expect(seen).toEqual([{ percent: 50 }]);
    });

    it('decrypts sealed host notifications when a key is configured', () => {
        const key = base64Encode(Array.from({ length: 32 }, (_, i) => i));
        const client = createPanelClient({ evalScript: async () => '', crypto: { key } });
        const seen: unknown[] = [];
        client.notifications.on('cep.progress', payload => seen.push(payload));

        const envelope = JSON.stringify(
            seal(createJsCryptoProvider(), key, JSON.stringify({ percent: 50 }))
        );
        dispatchFromCep('cep.progress', envelope);
        expect(seen).toEqual([{ percent: 50 }]);
    });

    it('registers custom notification names at init', () => {
        const client = createPanelClient({
            evalScript: async () => '',
            customEvents: { 'my.custom.event': customEvent<{ x: number }>() },
        });
        expect(client.customEvents).toEqual(['my.custom.event']);
        const seen: number[] = [];
        // `payload` is inferred from `customEvents`, so `payload.x` type-checks.
        client.notifications.on('my.custom.event', payload => seen.push(payload.x));
        dispatchFromCep('my.custom.event', '{"x":1}');
        expect(seen).toEqual([1]);
    });

    it('calls the typed host events', async () => {
        const scripts: string[] = [];
        const client = createPanelClient({
            evalScript: async script => {
                scripts.push(script);
                return JSON.stringify({ ok: true, data: { appVersion: '24.0' } });
            },
        });
        await expect(client.host.info()).resolves.toEqual({ appVersion: '24.0' });
        await client.host.alert('hi', 'Cep');
        expect(scripts[0]).toContain('cep_dispatch("host.info"');
        expect(scripts[1]).toContain('cep_dispatch("host.alert"');
    });

    it('wraps the headless host ping', async () => {
        const scripts: string[] = [];
        const client = createPanelClient({
            evalScript: async script => {
                scripts.push(script);
                return JSON.stringify({
                    ok: true,
                    data: { ready: true, mode: 'headless', os: 'Windows 10' },
                });
            },
        });
        await expect(client.headless.ping()).resolves.toEqual({
            ready: true,
            mode: 'headless',
            os: 'Windows 10',
        });
        expect(scripts[0]).toContain('cep_dispatch("headless.ping"');
    });
});

describe('cep panel client · host script diagnosis', () => {
    /** A host whose dispatch global is missing until `install()` runs. */
    function host(probeReply: (script: string) => string) {
        const scripts: string[] = [];
        let installed = false;
        const evalScript = async (script: string) => {
            scripts.push(script);
            if (script.startsWith('cep_dispatch(')) {
                return installed ? JSON.stringify({ ok: true, data: 'pong' }) : '';
            }
            return probeReply(script);
        };
        return { scripts, evalScript, install: () => (installed = true) };
    }

    it('reports the load error the host script recorded', async () => {
        const { evalScript } = host(() =>
            [
                'failed',
                '1327',
                '/ext/bin/index.jsx',
                'Function Object.defineProperty is undefined',
            ].join('\u001f')
        );
        const seen: unknown[] = [];
        const client = createPanelClient({
            evalScript,
            createError: (message, details) => {
                seen.push(details);
                return new Error(message);
            },
        });
        await expect(client.call('ping')).rejects.toThrow(
            /host script failed to load: Function Object\.defineProperty is undefined \(line 1327\)/
        );
        expect(seen).toEqual([
            {
                event: 'ping',
                reason: 'host_script_failed',
                line: 1327,
                message: 'Function Object.defineProperty is undefined',
                fileName: '/ext/bin/index.jsx',
                script: undefined,
            },
        ]);
    });

    it('retries the call once when the reload installs the bridge', async () => {
        const fake = host(() => {
            fake.install();
            return 'reloaded';
        });
        const client = createPanelClient({ evalScript: fake.evalScript });
        await expect(client.call('ping')).resolves.toBe('pong');
        expect(fake.scripts.filter(script => script.startsWith('cep_dispatch('))).toHaveLength(2);
    });

    it('caches the check until resetHostCheck()', async () => {
        const fake = host(() => 'missing');
        const client = createPanelClient({
            evalScript: fake.evalScript,
            hostScript: 'C:/ext/bin/index.jsx',
        });
        const probes = () =>
            fake.scripts.filter(script => !script.startsWith('cep_dispatch(')).length;
        await expect(client.call('a')).rejects.toMatchObject({
            context: { reason: 'host_script_failed', script: 'C:/ext/bin/index.jsx' },
        });
        await expect(client.call('b')).rejects.toThrow(/host script/);
        expect(probes()).toBe(1);
        client.resetHostCheck();
        await expect(client.call('c')).rejects.toThrow(/host script/);
        expect(probes()).toBe(2);
        expect(fake.scripts[1]).toContain('$.evalFile(File(script))');
        expect(fake.scripts[1]).toContain('"C:/ext/bin/index.jsx"');
    });

    it('reads the script from the manifest when hostScript is not given', async () => {
        const manifest = [
            '<ExtensionList><Extension Id="com.acme.main" Version="1.0"/></ExtensionList>',
            '<DispatchInfoList><Extension Id="com.acme.main"><DispatchInfo><Resources>',
            '<MainPath>./index.html</MainPath><ScriptPath>./bin/index.jsx</ScriptPath>',
            '</Resources></DispatchInfo></Extension></DispatchInfoList>',
        ].join('');
        const win = (globalThis as unknown as { window: Record<string, unknown> }).window;
        (win.__adobe_cep__ as Record<string, unknown>).getSystemPath = () =>
            'file:///C:/Program%20Files/CEP/com.acme';
        (win.__adobe_cep__ as Record<string, unknown>).getExtensionId = () => 'com.acme.main';
        win.cep = {
            fs: {
                readFile: (path: string) => ({
                    err: path.endsWith('/CSXS/manifest.xml') ? 0 : 1,
                    data: manifest,
                }),
            },
        };

        const fake = host(() => 'missing');
        const client = createPanelClient({ evalScript: fake.evalScript, diagnose: true });
        await expect(client.call('ping')).rejects.toMatchObject({
            context: { script: 'C:/Program Files/CEP/com.acme/bin/index.jsx' },
        });
    });

    it('skips the check with diagnose: false', async () => {
        const fake = host(() => 'missing');
        const client = createPanelClient({ evalScript: fake.evalScript, diagnose: false });
        await expect(client.call('ping')).rejects.toMatchObject({
            context: { reason: 'no_response' },
        });
        expect(fake.scripts).toHaveLength(1);
    });
});
