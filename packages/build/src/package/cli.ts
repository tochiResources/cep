#!/usr/bin/env node
/** `cep-package`: see `program.ts`. */

import { runProgram } from '../cli/program.js';
import { createPackageProgram } from './program.js';

await runProgram(createPackageProgram());
