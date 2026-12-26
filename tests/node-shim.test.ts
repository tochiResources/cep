import { describe, expect, it, vi } from 'vitest';

import type { NodeScope } from '@tochii/cep-shared/types/node';

import { getNodeRequire, isNodeAvailable, requireModule } from '../src/runtime/node.js';

describe('CEP Node shim', () => {
    it('resolves window.require', () => {
        const require = vi.fn((id: string) => `module:${id}`);
        const scope = { require } as NodeScope;
        expect(getNodeRequire(scope)).toBe(require);
        expect(isNodeAvailable(scope)).toBe(true);
        expect(requireModule<string>('ws', scope)).toBe('module:ws');
    });

    it('falls back to cep_node.require', () => {
        const require = vi.fn((id: string) => id);
        const scope = { cep_node: { require } } as NodeScope;
        expect(getNodeRequire(scope)).toBe(require);
        expect(isNodeAvailable(scope)).toBe(true);
    });

    it('reports Node as unavailable', () => {
        const scope = {} as NodeScope;
        expect(getNodeRequire(scope)).toBeUndefined();
        expect(isNodeAvailable(scope)).toBe(false);
        expect(() => requireModule('ws', scope)).toThrow('CEP Node is unavailable');
    });
});
