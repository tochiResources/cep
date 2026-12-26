/**
 * Launcher ExtendScript entry. Bundled to
 * `dist/bin/scripts/launcherUtils.jsx`.
 */

import { install, JSX_VERSION } from '@tochii/cep-shared';

// Register the full event set (not just the launcher's), because the shared
// `cep_dispatch` global is overwritten by whichever extension loads last.
install(JSX_VERSION);
