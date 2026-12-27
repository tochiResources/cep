#!/usr/bin/env node
/** `cep-lint-es3`: see `lint-program.ts`. */

import { runProgram } from '../cli/program.js';
import { createLintEs3Program } from './lint-program.js';

await runProgram(createLintEs3Program());
