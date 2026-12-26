#!/usr/bin/env node
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { parseArgs } from 'node:util';

import { DEFAULT_CEP_CONFIG } from '../config.js';
import { CONFIG_FILES, findConfigFile } from '../gen/config-files.js';
import { resolveCepConfig } from '../project/load.js';
import { buildManifest } from './manifest.js';

/**
 * CLI: writes `CSXS/manifest.xml`.
 *
 * The extension config (`cep.config.*`) is resolved from the root automatically
 * (bundle id/name/version + panels, reading the `package.json` when enabled);
 * pass `--no-manifest` / `manifest.generate: false` to skip generation.
 *
 * `cep-manifest [outPath] [-r|--root .]`
 */
async function main(): Promise<void> {
    const { values, positionals } = parseArgs({
        args: process.argv.slice(2),
        options: {
            root: { type: 'string', short: 'r' },
            'no-manifest': { type: 'boolean', default: false },
        },
        allowPositionals: true,
    });

    const root = resolve(values.root ?? process.cwd());
    const project = findConfigFile(root, CONFIG_FILES.project)
        ? await resolveCepConfig(root)
        : undefined;

    if (values['no-manifest'] || project?.manifest?.generate === false) {
        console.log('manifest: generation disabled');
        return;
    }

    const out = resolve(positionals[0] ?? join(root, 'CSXS', 'manifest.xml'));
    const manifest = buildManifest({
        bundleId: project?.bundleId ?? DEFAULT_CEP_CONFIG.bundleId,
        bundleName: project?.bundleName ?? DEFAULT_CEP_CONFIG.bundleName,
        bundleVersion: project?.bundleVersion ?? DEFAULT_CEP_CONFIG.bundleVersion,
        csxsVersion: project?.host.csxsVersion,
        hostName: project?.host.name,
        hostVersion: project?.host.version,
        extensions: project?.panels,
    });

    await mkdir(dirname(out), { recursive: true });
    await writeFile(out, manifest, 'utf8');
    console.log(`manifest: wrote ${out}`);
}

main().catch(error => {
    console.error(error);
    process.exitCode = 1;
});
