#!/usr/bin/env node
import { parseArgs } from 'node:util';

import type { DevScope } from '../types/dev.js';
import { DEFAULT_DEBUG_PORT, removeDebugFile, writeDebugFile } from './debug.js';
import { writeDevRedirect } from './redirect.js';
import { linkExtension, unlinkExtension } from './symlink.js';

/**
 * CLI: install a built CEP extension for local development.
 *
 * `cep-dev -d dist -i com.example.cep [-s local|global] \
 *   [--extensions-dir <dir>] [-p 8092] [--debug-id <extensionId>] \
 *   [-u|--dev-server http://127.0.0.1:5173] [--no-link] [--no-debug] [--unlink]`
 */
function main(): void {
    const { values } = parseArgs({
        args: process.argv.slice(2),
        options: {
            dist: { type: 'string', short: 'd', default: 'dist' },
            id: { type: 'string', short: 'i', default: 'com.example.cep' },
            scope: { type: 'string', short: 's', default: 'local' },
            'extensions-dir': { type: 'string' },
            port: { type: 'string', short: 'p' },
            'debug-id': { type: 'string' },
            'dev-server': { type: 'string', short: 'u' },
            'no-link': { type: 'boolean', default: false },
            'no-debug': { type: 'boolean', default: false },
            unlink: { type: 'boolean', default: false },
        },
        allowPositionals: false,
    });

    const distDir = values.dist;
    const bundleId = values.id;
    if (values.scope !== 'local' && values.scope !== 'global') {
        console.error(`cep-dev: --scope must be "local" or "global" (got "${values.scope}")`);
        process.exitCode = 1;
        return;
    }
    const scope: DevScope = values.scope;
    const extensionsDir = values['extensions-dir'];
    const port = Number(values.port ?? DEFAULT_DEBUG_PORT);
    const debugId = values['debug-id'];
    const devServer = values['dev-server'];
    const link = !values['no-link'];
    const debug = !values['no-debug'];

    if (values.unlink) {
        const removed = unlinkExtension({ distDir, bundleId, scope, extensionsDir });
        removeDebugFile(distDir);
        console.log(`dev: ${removed ? 'unlinked' : 'no link'} ${bundleId}`);
        return;
    }

    if (link) {
        const result = linkExtension({ distDir, bundleId, scope, extensionsDir });
        console.log(`dev: ${result.type} ${result.linkPath} -> ${result.target}`);
    }

    if (debug) {
        const result = writeDebugFile(distDir, {
            extensionIds: [debugId ?? `${bundleId}.panel`],
            port,
        });
        console.log(`dev: debug ${result.debugPath} (port ${result.port})`);
    }

    if (devServer) {
        const result = writeDevRedirect(distDir, { devServer });
        console.log(`dev: redirect ${result.files.join(', ')} -> ${devServer}`);
    }
}

main();
