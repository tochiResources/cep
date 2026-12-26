import postcss from 'postcss';
import { describe, expect, it } from 'vitest';

import { cepCss } from '../src/css/cep-css.js';
import { parseCustomProperties } from '../src/css/tokens.js';

async function processCss(
    css: string,
    options: Parameters<typeof cepCss>[0] = {}
): Promise<string> {
    const result = await postcss([cepCss(options)]).process(css, { from: undefined });
    return result.css;
}

const TOKENS = `:root {
    --cep-color-panel: #252526;
    --cep-color-accent: #ffcc00;
}`;

const PANEL = `.panel {
    display: grid;
    position: sticky;
    color: var(--cep-color-panel);
}`;

describe('CEP CSS pipeline', () => {
    it('inlines theme tokens and guards above-floor layout features', async () => {
        const output = await processCss(`${TOKENS}\n${PANEL}`);
        expect(output).not.toContain('var(--cep-color-panel)');
        expect(output).toContain('#252526');
        expect(output).toContain('@supports (display: grid)');
        expect(output).toContain('@supports (position: sticky)');
        expect(output).toContain('display: flex;');
    });

    it('inlines cross-file tokens when supplied explicitly (build style)', async () => {
        const output = await processCss(PANEL, { customProperties: parseCustomProperties(TOKENS) });
        expect(output).not.toContain('var(--cep-color-panel)');
        expect(output).toContain('#252526');
        expect(output).toContain('@supports (display: grid)');
    });
});
