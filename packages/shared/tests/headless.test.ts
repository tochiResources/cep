import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { dispatchPayload, resetBridge } from '../src/modules/bridge/index.js';
import {
    headlessStatus,
    registerHeadlessEvents,
    setHeadlessStatusProvider,
} from '../src/modules/headless/index.js';
import { useMockHost } from './mock-ae.js';

beforeEach(() => {
    resetBridge();
});

afterEach(() => {
    setHeadlessStatusProvider(null);
});

describe('headless host', () => {
    it('reports readiness + the host OS', () => {
        useMockHost();
        expect(headlessStatus()).toEqual({ ready: true, mode: 'headless', os: 'Windows 10' });
    });

    it('registers a headless.ping event', () => {
        useMockHost();
        registerHeadlessEvents();
        const response = dispatchPayload('headless.ping');
        expect(response.ok).toBe(true);
        expect(response.data).toEqual({ ready: true, mode: 'headless', os: 'Windows 10' });
    });

    it('merges a registered status provider into the report', () => {
        useMockHost();
        registerHeadlessEvents();
        setHeadlessStatusProvider(() => ({ sync: { role: 'host', port: 57321 } }));

        const response = dispatchPayload('headless.ping');
        expect((response.data as { sync?: unknown }).sync).toEqual({ role: 'host', port: 57321 });
    });
});
