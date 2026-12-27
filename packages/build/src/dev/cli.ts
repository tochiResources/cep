#!/usr/bin/env node
/** `cep-dev`: see `program.ts`. */

import { runProgram } from '../cli/program.js';
import { createDevProgram } from './program.js';

await runProgram(createDevProgram());
