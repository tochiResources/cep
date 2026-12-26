/**
 * Headless host ExtendScript entry, bundled to `dist/bin/headless.jsx`. It
 * installs the same bridge as the panel so the host API is available whenever
 * After Effects is running, even with the UI panel closed.
 *
 * ES3-safe: this file is bundled to ExtendScript.
 */
import { install } from '@tochii/cep/host';

install();
