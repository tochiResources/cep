import type { MatrixTarget } from '../types/matrix.js';

/**
 * The standard browser test matrix: Chromium ≥57 runs the source panel;
 * the built `dist` bundle is smoked down to the CEP 5 floor (Chromium 37).
 */
export const DEFAULT_MATRIX_TARGETS: readonly MatrixTarget[] = [
    { chrome: 120, mode: 'source' },
    { chrome: 57, mode: 'source' },
    { chrome: 49, mode: 'dist' },
    { chrome: 41, mode: 'dist' },
    { chrome: 37, mode: 'dist' },
];

/**
 * Parse a target spec like `120s,57s,49,41,37` into targets. A trailing `s`
 * marks a source-mode target; otherwise it is a built `dist` target.
 */
export function parseMatrixTargets(spec: string): MatrixTarget[] {
    const out: MatrixTarget[] = [];
    for (const raw of spec.split(',')) {
        const token = raw.trim();
        if (!token) continue;
        const source = /s$/i.test(token);
        const chrome = Number.parseInt(source ? token.slice(0, -1) : token, 10);
        if (Number.isNaN(chrome)) continue;
        out.push({ chrome, mode: source ? 'source' : 'dist' });
    }
    return out;
}
