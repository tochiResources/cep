#!/usr/bin/env node
/** `cep-config`: see `program.ts`. */

import { runProgram } from '../cli/program.js';
import { createCepConfigProgram } from './program.js';

// `cep-config` without a subcommand runs `types`, as it always has.
const argv = process.argv.slice(2);
const first = argv[0];
if (first === undefined || (first.startsWith('-') && first !== '--help' && first !== '-H')) {
    process.argv.splice(2, 0, 'types');
}
await runProgram(createCepConfigProgram());
