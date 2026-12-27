/**
 * Every `cep-*` program, keyed by bin name. The bins run one each; the CLI
 * reference is generated from all of them.
 */

import { createAssetsProgram } from '../assets/program.js';
import { createDevProgram } from '../dev/program.js';
import { createCepConfigProgram } from '../gen/program.js';
import { createLintEs3Program } from '../jsx/lint-program.js';
import { createJsxProgram } from '../jsx/program.js';
import { createManifestProgram } from '../manifest/program.js';
import { createMatrixProgram } from '../matrix/program.js';
import { createModulesProgram } from '../modules/program.js';
import { createInstallProgram } from '../package/install-program.js';
import { createPackageProgram } from '../package/program.js';
import { createReleaseProgram } from '../release/program.js';

/** The program factories, in the order the CLI reference lists them. */
export const CEP_CLI_PROGRAMS = {
    'cep-config': createCepConfigProgram,
    'cep-jsx': createJsxProgram,
    'cep-lint-es3': createLintEs3Program,
    'cep-manifest': createManifestProgram,
    'cep-modules': createModulesProgram,
    'cep-assets': createAssetsProgram,
    'cep-package': createPackageProgram,
    'cep-release': createReleaseProgram,
    'cep-install': createInstallProgram,
    'cep-dev': createDevProgram,
    'cep-matrix': createMatrixProgram,
} as const;
