#!/usr/bin/env node
/** `cep-install`: see `install-program.ts`. */

import { runProgram } from '../cli/program.js';
import { createInstallProgram } from './install-program.js';

await runProgram(createInstallProgram());
