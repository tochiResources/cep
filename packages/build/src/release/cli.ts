#!/usr/bin/env node
import { resolve } from 'node:path';
import { parseArgs } from 'node:util';

import { loadCepConfig } from '../config.js';
import { CONFIG_FILES, findConfigFile } from '../gen/config-files.js';
import { resolveCepConfig } from '../project/load.js';
import type { JsxbinMode } from '../types/jsxbin.js';
import { buildRelease } from './release.js';

/**
 * CLI: build a release from a typed CEP config.
 *
 * Resolves `cep.config.*` from the root automatically; pass `-c` to point at one.
 *
 * `cep-release [-c cep.config.ts] [-r .] [-v 1.0.0] [-t beta] \
 *   [-s|--suffix-version] [-j|--jsxbin off|copy|replace] [-o extensions] [-J|--json]`
 */
async function main(): Promise<void> {
    const { values } = parseArgs({
        args: process.argv.slice(2),
        options: {
            config: { type: 'string', short: 'c' },
            root: { type: 'string', short: 'r' },
            version: { type: 'string', short: 'v' },
            tag: { type: 'string', short: 't' },
            'suffix-version': { type: 'boolean', short: 's' },
            jsxbin: { type: 'string', short: 'j' },
            out: { type: 'string', short: 'o' },
            json: { type: 'boolean', short: 'J', default: false },
        },
        allowPositionals: false,
    });

    const root = resolve(values.root ?? process.cwd());
    const base = values.config
        ? await loadCepConfig(values.config)
        : findConfigFile(root, CONFIG_FILES.project)
          ? await resolveCepConfig(root)
          : undefined;
    const config =
        base && values.out ? { ...base, paths: { ...base.paths, outRoot: values.out } } : base;

    const result = buildRelease({
        config,
        root,
        version: values.version,
        tag: values.tag,
        suffixVersion: values['suffix-version'],
        jsxbin: values.jsxbin as JsxbinMode | undefined,
    });

    if (values.json) {
        console.log(
            JSON.stringify(
                {
                    releaseName: result.package.releaseName,
                    releaseDir: result.package.releaseDir,
                    zipPath: result.package.zipPath,
                    zxpPath: result.package.zxpPath,
                    signed: result.package.signed,
                    jsxbin: result.package.jsxbin,
                    checksumsPath: result.checksumsPath,
                    releaseZipPath: result.releaseZipPath,
                },
                null,
                2
            )
        );
        return;
    }

    console.log(`release: ${result.package.releaseName}`);
    console.log(`release: dir  ${result.package.releaseDir}`);
    console.log(`release: zip  ${result.package.zipPath}`);
    console.log(
        `release: zxp  ${result.package.zxpPath}${result.package.signed ? ' (signed)' : ' (unsigned)'}`
    );
    if (result.package.jsxbin.mode !== 'off') {
        const state = result.package.jsxbin.skipped ? 'skipped (no compiler)' : 'compiled';
        console.log(`release: jsxbin ${result.package.jsxbin.mode} — ${state}`);
    }
    console.log(`release: sums ${result.checksumsPath}`);
    if (result.releaseZipPath) console.log(`release: bundle ${result.releaseZipPath}`);
}

main().catch(error => {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
});
