import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { describe, expect, it } from 'vitest';

import { generateReference } from '../src/cli/reference.js';

const root = resolve(import.meta.dirname, '../../..');

describe('generated reference', () => {
    it('matches the schemas (run `yarn gen:reference` after changing them)', async () => {
        for (const [path, content] of Object.entries(await generateReference())) {
            expect(readFileSync(resolve(root, path), 'utf8').replace(/\r\n/g, '\n'), path).toBe(
                content
            );
        }
    });
});
