#!/usr/bin/env node
/** `cep-matrix`: see `program.ts`. */

import { runProgram } from '../cli/program.js';
import { createMatrixProgram } from './program.js';

await runProgram(createMatrixProgram());
