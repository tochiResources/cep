import postcss from 'postcss';
import { describe, expect, it } from 'vitest';

import { cepCss } from '../src/css/cep-css.js';

async function run(css: string, options: Parameters<typeof cepCss>[0] = {}): Promise<string> {
    const result = await postcss([cepCss(options)]).process(css, { from: undefined });
    return result.css;
}

describe('cepCss', () => {
    it('inlines custom properties for the chrome 37 floor', async () => {
        const output = await run(':root { --brand: #ff0000; }\n.a { color: var(--brand); }');
        expect(output).toContain('color: #ff0000;');
        expect(output).not.toContain('var(--brand)');
    });

    it('resolves var() fallbacks and external custom properties', async () => {
        expect(await run('.a { color: var(--missing, #00ff00); }')).toContain('color: #00ff00;');
        expect(
            await run('.a { color: var(--brand); }', { customProperties: { '--brand': 'blue' } })
        ).toContain('color: blue;');
    });

    it('guards unsupported features with @supports and a fallback', async () => {
        const output = await run('.grid { display: grid; }');
        expect(output).toContain('display: flex;');
        expect(output).toContain('@supports (display: grid)');
        expect(output).toContain('display: grid;');
    });

    it('guards position: sticky', async () => {
        expect(await run('.a { position: sticky; }')).toContain('@supports (position: sticky)');
    });

    it('leaves supported declarations untouched', async () => {
        const output = await run('.a { color: red; display: block; }');
        expect(output).toContain('color: red;');
        expect(output).not.toContain('@supports');
    });

    it('keeps supported declarations while guarding unsupported ones', async () => {
        const output = await run('.a { color: red; display: grid; }');
        expect(output).toContain('color: red;');
        expect(output).toContain('@supports (display: grid)');
    });

    it('honours a custom floor', async () => {
        expect(await run('.grid { display: grid; }', { chromeFloor: 120 })).not.toContain(
            '@supports'
        );
    });
});
