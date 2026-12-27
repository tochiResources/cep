#!/usr/bin/env node
/** `cep-assets`: see `program.ts`. */

import { runProgram } from '../cli/program.js';
import { createAssetsProgram } from './program.js';

await runProgram(createAssetsProgram());
