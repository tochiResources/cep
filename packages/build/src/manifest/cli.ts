#!/usr/bin/env node
/** `cep-manifest`: see `program.ts`. */

import { runProgram } from '../cli/program.js';
import { createManifestProgram } from './program.js';

await runProgram(createManifestProgram());
