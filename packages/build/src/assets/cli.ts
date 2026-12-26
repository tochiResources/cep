#!/usr/bin/env node
import { parseArgs } from 'node:util';

import { copyAssets } from './copy.js';
import { copyZipAssets } from './zip.js';

/**
 * CLI: static asset copy + sidecar delivery zip.
 *
 * Copy: `cep-assets -f src/assets -t dist [-i "fonts/**"] [-x "*.psd"]`
 * Zip:  `cep-assets -z out/release.zip -a ./LICENSE -a ./README.md:docs/README.md`
 */
function main(): void {
    const { values } = parseArgs({
        args: process.argv.slice(2),
        options: {
            from: { type: 'string', short: 'f' },
            to: { type: 'string', short: 't' },
            zip: { type: 'string', short: 'z' },
            base: { type: 'string', short: 'b' },
            include: { type: 'string', short: 'i', multiple: true },
            exclude: { type: 'string', short: 'x', multiple: true },
            asset: { type: 'string', short: 'a', multiple: true },
        },
        allowPositionals: false,
    });

    const split = (list: string[] | undefined): string[] =>
        (list ?? []).flatMap(value => value.split(',').filter(Boolean));

    const include = split(values.include);
    const exclude = split(values.exclude);
    const assets = values.asset ?? [];

    if (values.zip) {
        const result = copyZipAssets({ zipPath: values.zip, assets, baseDir: values.base });
        console.log(`assets: zip ${result.zipPath} (+${result.added.length})`);
        return;
    }
    if (values.from && values.to) {
        const result = copyAssets({ from: values.from, to: values.to, include, exclude });
        console.log(`assets: copied ${result.copied.length}, skipped ${result.skipped.length}`);
        return;
    }
    throw new Error('cep-assets: pass --from/--to (copy) or --zip/--asset (zip)');
}

main();
