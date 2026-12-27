#!/usr/bin/env node
/** `cep-release`: see `program.ts`. */

import { runProgram } from '../cli/program.js';
import { createReleaseProgram } from './program.js';

await runProgram(createReleaseProgram());
