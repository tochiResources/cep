import { afterEach, describe, expect, it } from 'vitest';

import { installBridge } from '../src/modules/bridge/index.js';

const NAMES = ['custom_dispatch', 'custom_notify', 'CustomNs', 'cep_dispatch', 'cep_notify', 'Cep'];

function scope(): Record<string, unknown> {
    return Function('return this')() as Record<string, unknown>;
}

afterEach(() => {
    for (const name of NAMES) delete scope()[name];
});

describe('installBridge · configurable names', () => {
    it('publishes under the configured names', () => {
        installBridge('1.2.3', {
            dispatchName: 'custom_dispatch',
            notifyName: 'custom_notify',
            namespace: 'CustomNs',
            errorTitle: 'Custom error',
        });

        expect(typeof scope().custom_dispatch).toBe('function');
        expect(typeof scope().custom_notify).toBe('function');
        const ns = scope().CustomNs as { dispatch: unknown; listEvents: unknown; version: string };
        expect(ns.version).toBe('1.2.3');
        expect(typeof ns.dispatch).toBe('function');

        const dispatch = scope().custom_dispatch as (event: string, payload?: string) => string;
        expect(dispatch('nope')).toContain('unknown_event');
    });

    it('defaults to the generic cep names', () => {
        installBridge('0.0.1');
        expect(typeof scope().cep_dispatch).toBe('function');
        expect(typeof scope().cep_notify).toBe('function');
        expect((scope().Cep as { version: string }).version).toBe('0.0.1');
    });
});
