#!/usr/bin/env node
import { parseArgs } from 'node:util';

import { DEFAULT_DEBUG_PORT, writeDebugFile } from '../dev/debug.js';
import { installCepExtension } from './package.js';

/**
 * CLI: install a built extension into the local Adobe CEP `extensions` folder and
 * write its `.debug` file (remote-debug port).
 *
 * `cep-install -d dist -i com.example.cep \
 *   [--extensions-dir <dir>] [-p 8092] [--no-debug]`
 */
function main(): void {
    const { values } = parseArgs({
        args: process.argv.slice(2),
        options: {
            dist: { type: 'string', short: 'd', default: 'dist' },
            id: { type: 'string', short: 'i', default: 'com.example.cep' },
            'extensions-dir': { type: 'string' },
            port: { type: 'string', short: 'p' },
            'no-debug': { type: 'boolean', default: false },
        },
        allowPositionals: false,
    });

    const bundleId = values.id;
    const cepPath = installCepExtension({
        sourceDir: values.dist,
        bundleId,
        extensionsDir: values['extensions-dir'],
    });
    console.log(`install: cep ${cepPath}`);

    if (!values['no-debug']) {
        const port = Number(values.port ?? DEFAULT_DEBUG_PORT);
        const result = writeDebugFile(cepPath, { extensionIds: [`${bundleId}.panel`], port });
        console.log(`install: debug ${result.debugPath} (port ${result.port})`);
    }
}

main();
