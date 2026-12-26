/**
 * Main panel ExtendScript entry.
 *
 * Bundled to `dist/bin/index.jsx` and loaded as the panel's `ScriptPath`. It
 * registers every feature module's events on the bridge and publishes
 * `cep_dispatch` for the CEP panel.
 */

import { install } from '@tochii/cep-shared';

export { install, JSX_VERSION } from '@tochii/cep-shared';

install();
