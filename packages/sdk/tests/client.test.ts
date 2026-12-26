import { describe, expect, it } from 'vitest';

import { createSdkClient } from '../src/index.js';

describe('createSdkClient', () => {
    it('exposes the generic host API', () => {
        const client = createSdkClient({ version: '1.2.3' });
        expect(client.version).toBe('1.2.3');
        expect(typeof client.host.info).toBe('function');
        expect(typeof client.host.register).toBe('function');
        expect(typeof client.headless.status).toBe('function');
        expect(typeof client.bridge.register).toBe('function');
        expect(typeof client.notify.notify).toBe('function');
        expect(typeof client.globalConstructors).toBe('function');
        expect(typeof client.getLayerKind).toBe('function');
    });

    it('is a plain, extensible object', () => {
        const extended = { ...createSdkClient(), ping: () => 'pong' };
        expect(extended.ping()).toBe('pong');
        expect(typeof extended.host.project).toBe('function');
    });
});
