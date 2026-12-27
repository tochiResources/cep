#!/usr/bin/env node
/** `cep-jsx`: see `program.ts`. */

import { runProgram } from '../cli/program.js';
import { createJsxProgram } from './program.js';

await runProgram(createJsxProgram());
