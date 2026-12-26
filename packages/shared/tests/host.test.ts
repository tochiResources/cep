import { afterEach, describe, expect, it } from 'vitest';

import { dispatchPayload, installBridge, resetBridge } from '../src/modules/bridge/index.js';
import { hostVersion, registerHostEvents } from '../src/modules/host/index.js';
import { useMockHost } from './mock-ae.js';

const NAMES = ['x_dispatch', 'x_notify', 'CustomNs', 'cep_dispatch', 'cep_notify', 'Cep'];

function scope(): Record<string, unknown> {
    return Function('return this')() as Record<string, unknown>;
}

afterEach(() => {
    resetBridge();
    for (const name of NAMES) delete scope()[name];
});

describe('host · version', () => {
    it('is empty when no host is installed', () => {
        expect(hostVersion()).toBe('');
    });

    it('reads the namespace the bridge was installed under', () => {
        installBridge('1.2.3', {
            namespace: 'CustomNs',
            dispatchName: 'x_dispatch',
            notifyName: 'x_notify',
        });
        expect(hostVersion()).toBe('1.2.3');
    });

    it('defaults to the generic cep namespace', () => {
        installBridge('9.9.9');
        expect(hostVersion()).toBe('9.9.9');
    });
});

describe('host · events', () => {
    it('registers and dispatches host events', () => {
        useMockHost();
        registerHostEvents();

        const info = dispatchPayload('host.info');
        expect(info.ok).toBe(true);
        expect((info.data as { os: string }).os).toBe('Windows 10');

        const project = dispatchPayload('host.project');
        expect((project.data as { hasFile: boolean }).hasFile).toBe(false);

        expect(dispatchPayload('host.version').data).toBe('');
    });
});
