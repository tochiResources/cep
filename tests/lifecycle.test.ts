import { describe, expect, it, vi } from 'vitest';

import {
    installPanelTeardown,
    registerTeardown,
    runTeardowns,
    type TeardownTarget,
} from '../src/runtime/lifecycle.js';

describe('panel lifecycle', () => {
    it('runs registered teardowns newest first', () => {
        const order: number[] = [];
        const off1 = registerTeardown(() => order.push(1));
        const off2 = registerTeardown(() => order.push(2));
        runTeardowns();
        expect(order).toEqual([2, 1]);
        off1();
        off2();
    });

    it('unregisters a teardown', () => {
        const fn = vi.fn();
        const off = registerTeardown(fn);
        off();
        runTeardowns();
        expect(fn).not.toHaveBeenCalled();
    });

    it('keeps going when a teardown throws', () => {
        const later = vi.fn();
        const offBad = registerTeardown(() => {
            throw new Error('boom');
        });
        const offGood = registerTeardown(later);
        expect(() => runTeardowns()).not.toThrow();
        expect(later).toHaveBeenCalled();
        offBad();
        offGood();
    });

    it('installs a pagehide/unload handler that runs the teardowns', () => {
        const listeners: Record<string, () => void> = {};
        const target: TeardownTarget = {
            addEventListener(type, handler) {
                listeners[type] = handler;
            },
        };
        installPanelTeardown(target);
        const fn = vi.fn();
        const off = registerTeardown(fn);
        listeners.pagehide?.();
        expect(fn).toHaveBeenCalled();
        off();
    });
});
