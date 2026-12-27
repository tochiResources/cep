#!/usr/bin/env node
/** `cep-modules`: see `program.ts`. */

import { runProgram } from '../cli/program.js';
import { createModulesProgram } from './program.js';

await runProgram(createModulesProgram());
