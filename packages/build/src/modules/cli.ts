#!/usr/bin/env node
import { parseArgs } from 'node:util';

import { installModules } from './install.js';

/**
 * CLI: install panel Node modules into an extension's `node_modules`.
 *
 * `cep-modules -s ./node_modules -t dist/node_modules -m ws [-m node-fetch] [--no-deps]`
 */
function main(): void {
    const { values } = parseArgs({
        args: process.argv.slice(2),
        options: {
            source: { type: 'string', short: 's', default: 'node_modules' },
            target: { type: 'string', short: 't', default: 'dist/node_modules' },
            module: { type: 'string', short: 'm', multiple: true },
            'no-deps': { type: 'boolean', default: false },
        },
        allowPositionals: false,
    });

    const modules = values.module ?? [];
    if (modules.length === 0) throw new Error('cep-modules: pass at least one --module <name>');

    const result = installModules({
        source: values.source,
        target: values.target,
        modules,
        dependencies: !values['no-deps'],
    });

    console.log(`modules: ${result.copied.length} installed into ${result.target}`);
    if (result.missing.length > 0) console.warn(`modules: missing ${result.missing.join(', ')}`);
}

main();
