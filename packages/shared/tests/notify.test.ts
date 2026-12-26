import { afterEach, describe, expect, it } from 'vitest';

import {
    base64Encode,
    createJsCryptoProvider,
    isCryptoEnvelope,
    open,
} from '../src/lib/crypto/index.js';
import {
    configureNotifications,
    createHostNotifications,
    HOST_NOTIFICATIONS,
    resetNotifications,
} from '../src/lib/notifications.js';
import {
    installNotifier,
    notify,
    notifyError,
    notifyLog,
    notifyProgress,
    resetNotifier,
} from '../src/lib/notify.js';

interface Dispatch {
    type: string;
    data: unknown;
}

function makeEventClass(dispatched: Dispatch[]) {
    return function MockEvent(this: { type: string; data: unknown; dispatch(): void }) {
        this.type = '';
        this.data = null;
        this.dispatch = () => {
            dispatched.push({ type: this.type, data: this.data });
        };
    } as unknown as new () => { type: string; data: unknown; dispatch(): void };
}

function makeScope() {
    const dispatched: Dispatch[] = [];
    const scope: Record<string, unknown> = { CSXSEvent: makeEventClass(dispatched) };
    return { scope, dispatched };
}

afterEach(() => {
    resetNotifier();
    resetNotifications();
});

describe('cep notify · host push channel', () => {
    it('dispatches JSON-encoded events', () => {
        const { scope, dispatched } = makeScope();
        expect(installNotifier(scope)).toBe(true);
        expect(notify('cep.test', { a: 1 })).toBe(true);
        expect(dispatched).toEqual([{ type: 'cep.test', data: '{"a":1}' }]);
    });

    it('loads PlugPlugExternalObject when CSXSEvent is not yet defined', () => {
        const dispatched: Dispatch[] = [];
        const scope: Record<string, unknown> = {};
        scope.ExternalObject = function (this: unknown, lib: string) {
            if (lib !== 'lib:PlugPlugExternalObject') throw new Error(`unexpected lib: ${lib}`);
            scope.CSXSEvent = makeEventClass(dispatched);
        };
        expect(installNotifier(scope)).toBe(true);
        expect(notify(HOST_NOTIFICATIONS.progress, { percent: 50 })).toBe(true);
        expect(dispatched[0]).toEqual({ type: 'cep.progress', data: '{"percent":50}' });
    });

    it('is a no-op when the push channel is unavailable', () => {
        expect(installNotifier({})).toBe(false);
        expect(notify('x', 1)).toBe(false);
    });

    it('builds typed convenience payloads', () => {
        const { scope, dispatched } = makeScope();
        installNotifier(scope);
        notifyProgress(75, 'halfway');
        notifyLog('hello', 'warn');
        notifyError('boom', 'handler_error');
        expect(dispatched.map(item => item.type)).toEqual([
            HOST_NOTIFICATIONS.progress,
            HOST_NOTIFICATIONS.log,
            HOST_NOTIFICATIONS.error,
        ]);
        expect(JSON.parse(dispatched[0].data as string)).toEqual({
            percent: 75,
            message: 'halfway',
        });
        expect(JSON.parse(dispatched[2].data as string)).toEqual({
            message: 'boom',
            code: 'handler_error',
        });
    });

    it('seals payloads when a crypto key is configured', () => {
        const { scope, dispatched } = makeScope();
        const key = base64Encode(Array.from({ length: 32 }, (_, i) => i));
        installNotifier(scope, { key });

        notify('cep.test', { a: 1 });

        const envelope = JSON.parse(dispatched[0]?.data as string);
        expect(isCryptoEnvelope(envelope)).toBe(true);
        expect(open(createJsCryptoProvider(), key, envelope)).toBe('{"a":1}');
    });

    it('raises the configured namespace names', () => {
        const { scope, dispatched } = makeScope();
        installNotifier(scope);
        configureNotifications(createHostNotifications('aetoosb'));

        notifyProgress(50, 'halfway');
        expect(dispatched[0]).toEqual({
            type: 'aetoosb.progress',
            data: '{"percent":50,"message":"halfway"}',
        });

        resetNotifications();
        notifyProgress(10);
        expect(dispatched[1].type).toBe('cep.progress');
    });
});
