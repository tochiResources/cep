#!/usr/bin/env node
import { parseArgs } from 'node:util';

import type { JsxEntryPoints } from '../types/jsx.js';
import { buildJsx, watchJsx } from './build.js';

/**
 * CLI: bundle ExtendScript host scripts.
 *
 * `cep-jsx -e index=src/entry.ts -e scripts/launcherUtils=src/launcher-entry.ts \
 *   [-o dist/bin] [-w|--watch]`
 */
async function main(): Promise<void> {
    const { values } = parseArgs({
        args: process.argv.slice(2),
        options: {
            entry: { type: 'string', short: 'e', multiple: true },
            outdir: { type: 'string', short: 'o', default: 'dist/bin' },
            alias: { type: 'string', multiple: true },
            watch: { type: 'boolean', short: 'w', default: false },
        },
        allowPositionals: false,
    });

    const entryPoints: JsxEntryPoints = {};
    for (const value of values.entry ?? []) {
        const equals = value.indexOf('=');
        if (equals === -1) throw new Error(`--entry expects name=path, got "${value}"`);
        entryPoints[value.slice(0, equals)] = value.slice(equals + 1);
    }
    if (Object.keys(entryPoints).length === 0) {
        entryPoints.index = 'src/entry.ts';
    }

    const alias: Record<string, string> = {};
    for (const value of values.alias ?? []) {
        const equals = value.indexOf('=');
        if (equals === -1) throw new Error(`--alias expects name=path, got "${value}"`);
        alias[value.slice(0, equals)] = value.slice(equals + 1);
    }

    const outdir = values.outdir;

    if (values.watch) {
        await watchJsx({ entryPoints, outdir, alias }, () => console.log('jsx: rebuilt'));
        console.log('jsx: watching for changes (Ctrl+C to stop)…');
        return;
    }

    const { files } = await buildJsx({ entryPoints, outdir, alias });
    for (const file of files) console.log(`jsx: wrote ${file}`);
}

main().catch(error => {
    console.error(error);
    process.exitCode = 1;
});
