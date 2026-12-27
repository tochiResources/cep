/**
 * `cep-assets`: copy static assets into the build, or zip sidecar files.
 *
 * Copy: `cep-assets -f src/assets -t dist [-i "fonts/**"] [-x "*.psd"]`
 * Zip:  `cep-assets -z out/release.zip -a ./LICENSE -a ./README.md:docs/README.md`
 */

import { describe, splitList, type CepCliContext } from '../cli/program.js';
import { assetsScope, cepCliEngine } from '../schema/index.js';
import type { ZipAssetEntry } from '../types/assets.js';
import { copyAssets } from './copy.js';
import { copyZipAssets } from './zip.js';

/**
 * `path` or `path:name-in-zip`. A colon at index 1 is a Windows drive letter
 * (`C:/x`), not a separator.
 */
function toZipAsset(value: string): string | ZipAssetEntry {
    const colon = value.lastIndexOf(':');
    if (colon <= 1) return value;
    return { source: value.slice(0, colon), target: value.slice(colon + 1) };
}

/** Build the `cep-assets` program (run it with `runProgram`). */
export function createAssetsProgram() {
const program = cepCliEngine.cli.program.create<CepCliContext>(
    cmd => [
        cmd('assets')
            .name('cep-assets')
            .description(describe(assetsScope))
            .run(({ config }) => {
                if (config.zip) {
                    const result = copyZipAssets({
                        zipPath: config.zip,
                        assets: (config.asset ?? []).map(toZipAsset),
                        baseDir: config.base,
                    });
                    console.log(`assets: zip ${result.zipPath} (+${result.added.length})`);
                    return;
                }
                if (config.from && config.to) {
                    const result = copyAssets({
                        from: config.from,
                        to: config.to,
                        include: splitList(config.include),
                        exclude: splitList(config.exclude),
                    });
                    console.log(
                        `assets: copied ${result.copied.length}, skipped ${result.skipped.length}`
                    );
                    return;
                }
                throw new Error('cep-assets: pass --from/--to (copy) or --zip/--asset (zip)');
            }),
    ],
    { name: 'cep-assets' }
);

    return program;
}

