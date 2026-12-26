import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import type { MatrixCheck } from '../types/matrix.js';

/** The pieces of the built panel the smoke harness inspects. */
export interface DistArtifacts {
    indexHtml: string;
    launcherHtml: string;
    scripts: string[];
    styles: string[];
}

const SCRIPT_PATTERN = /<script[^>]+src=["']([^"']+)["']/gi;
const STYLE_PATTERN = /<link[^>]+rel=["']stylesheet["'][^>]*href=["']([^"']+)["']/gi;
const PRELOAD_PATTERN = /<link[^>]+rel=["']modulepreload["'][^>]*href=["']([^"']+)["']/gi;

function readIfExists(path: string): string {
    return existsSync(path) ? readFileSync(path, 'utf8') : '';
}

function collect(html: string, pattern: RegExp): string[] {
    const out: string[] = [];
    let match: RegExpExecArray | null;
    pattern.lastIndex = 0;
    while ((match = pattern.exec(html)) !== null) out.push(match[1]!);
    return out;
}

/** Read the built HTML + the asset files it references. */
export function readDistArtifacts(distDir: string): DistArtifacts {
    const indexHtml = readIfExists(join(distDir, 'index.html'));
    const launcherHtml = readIfExists(join(distDir, 'launcher.html'));
    // Vite splits shared code into a chunk linked with `modulepreload`, so the
    // polyfills/dataset may live outside the entry `<script>`.
    const scripts = [...collect(indexHtml, SCRIPT_PATTERN), ...collect(indexHtml, PRELOAD_PATTERN)];
    const styles = collect(indexHtml, STYLE_PATTERN);
    return { indexHtml, launcherHtml, scripts, styles };
}

function assetText(distDir: string, refs: string[]): string {
    let text = '';
    for (const ref of refs) {
        const clean = ref.replace(/^\.?\//, '');
        const path = join(distDir, clean);
        if (existsSync(path)) text += readFileSync(path, 'utf8');
    }
    return text;
}

/**
 * Static `dist` smoke checks: the built panel must exist, ship the
 * Chromium-37 polyfills + non-React fallback, and have its CSS custom properties
 * inlined for the floor. This is the browserless half of the matrix.
 */
export function checkDistArtifacts(distDir: string): MatrixCheck[] {
    const artifacts = readDistArtifacts(distDir);
    const scripts = assetText(distDir, artifacts.scripts);
    const css = assetText(distDir, artifacts.styles);

    const checks: MatrixCheck[] = [
        { name: 'index-html', ok: artifacts.indexHtml.length > 0, detail: 'dist/index.html' },
        {
            name: 'launcher-html',
            ok: artifacts.launcherHtml.length > 0,
            detail: 'dist/launcher.html',
        },
        {
            name: 'bundle',
            ok: artifacts.scripts.length > 0,
            detail: `${artifacts.scripts.length} script(s)`,
        },
        {
            name: 'styles',
            ok: artifacts.styles.length > 0,
            detail: `${artifacts.styles.length} stylesheet(s)`,
        },
        {
            name: 'polyfills',
            ok: scripts.includes('requestAnimationFrame') && scripts.includes('XMLHttpRequest'),
            detail: 'requestAnimationFrame + fetch shim',
        },
        { name: 'fallback', ok: scripts.includes('cep-fallback'), detail: 'non-React fallback' },
        {
            name: 'feature-dataset',
            ok: scripts.includes('js.map-set') && scripts.includes('js.symbol'),
            detail: 'capability dataset bundled',
        },
        {
            name: 'css-inlined',
            ok: css.length > 0 && !css.includes('var('),
            detail: 'no unresolved var() for the Chromium floor',
        },
    ];

    return checks;
}
