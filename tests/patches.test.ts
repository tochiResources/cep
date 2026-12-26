import { describe, expect, it } from 'vitest';

import { applyCepPatches } from '../src/runtime/patches.js';

interface FakeDocument {
    listeners: Record<string, Array<(event: Event) => void>>;
}

function createFakeDocument(): Document & FakeDocument {
    const listeners: Record<string, Array<(event: Event) => void>> = {};
    return {
        listeners,
        addEventListener(type: string, handler: (event: Event) => void) {
            (listeners[type] ??= []).push(handler);
        },
    } as unknown as Document & FakeDocument;
}

function fire(doc: Document & FakeDocument, type: string, event: Record<string, unknown>): void {
    for (const handler of doc.listeners[type] ?? []) handler(event as unknown as Event);
}

describe('CEP integration patches', () => {
    it('registers the drop / navigation guards', () => {
        const doc = createFakeDocument();
        applyCepPatches(doc);
        expect(Object.keys(doc.listeners)).toEqual(
            expect.arrayContaining(['dragover', 'drop', 'contextmenu', 'keydown'])
        );
    });

    it('prevents file-drop navigation', () => {
        const doc = createFakeDocument();
        applyCepPatches(doc);
        let prevented = 0;
        fire(doc, 'drop', { preventDefault: () => prevented++ });
        expect(prevented).toBe(1);
    });

    it('prevents Backspace outside an editable field but allows it inside', () => {
        const doc = createFakeDocument();
        applyCepPatches(doc);
        let prevented = 0;
        const preventDefault = () => prevented++;

        fire(doc, 'keydown', { key: 'Backspace', target: { tagName: 'DIV' }, preventDefault });
        expect(prevented).toBe(1);

        fire(doc, 'keydown', { key: 'Backspace', target: { tagName: 'INPUT' }, preventDefault });
        expect(prevented).toBe(1);
    });

    it('prevents Cmd/Ctrl+[ / ] history navigation', () => {
        const doc = createFakeDocument();
        applyCepPatches(doc);
        let prevented = 0;
        fire(doc, 'keydown', {
            key: '[',
            metaKey: true,
            target: { tagName: 'DIV' },
            preventDefault: () => prevented++,
        });
        expect(prevented).toBe(1);
    });

    it('is a no-op without a document', () => {
        expect(() => applyCepPatches(undefined)).not.toThrow();
    });
});
