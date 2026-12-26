/**
 * Headless host ExtendScript entry.
 *
 * Bundled to `dist/bin/headless.jsx` and loaded as the invisible host panel's
 * `ScriptPath`. It installs the same bridge as the UI panel so the host API is
 * available whenever After Effects is running.
 */

import { install, JSX_VERSION } from '@tochii/cep-shared';

install(JSX_VERSION);
