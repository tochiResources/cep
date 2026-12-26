#!/usr/bin/env node
import { resolve } from 'node:path';
import { parseArgs } from 'node:util';

import { lintEs3Files } from './lint.js';

/**
 * CLI: lint ES3 compatibility for the ExtendScript-bound sources.
 * `cep-lint-es3 -p <file|dir> [-p <file|dir> ...] [-x <substring> ...]`
 */
function main(): void {
    const { values } = parseArgs({
        args: process.argv.slice(2),
        options: {
            path: { type: 'string', short: 'p', multiple: true },
            dir: { type: 'string', short: 'd', multiple: true },
            exclude: { type: 'string', short: 'x', multiple: true },
        },
        allowPositionals: false,
    });

    const paths = [...(values.path ?? []), ...(values.dir ?? [])].map(path => resolve(path));
    if (paths.length === 0) paths.push(resolve(process.cwd(), 'src/jsx'));
    const excludes = values.exclude ?? [];

    const diagnostics = lintEs3Files(paths, excludes);
    if (diagnostics.length === 0) {
        console.log(`lint:es3 — ${paths.length} path(s), no ES3 issues`);
        return;
    }
    for (const diagnostic of diagnostics) {
        console.error(`${diagnostic.file}:${diagnostic.line}  ${diagnostic.message}`);
    }
    console.error(`\nlint:es3 — ${diagnostics.length} ES3 issue(s) found`);
    process.exitCode = 1;
}

main();
