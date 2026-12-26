/**
 * ExtendScript host entry, bundled to `dist/bin/index.jsx` and loaded as the
 * panel's `ScriptPath`. It registers custom bridge events and installs the
 * `@tochii/cep` bridge (`cep_dispatch`) so the panel can call it.
 *
 * ES3-safe: this file is bundled to ExtendScript.
 */
import { install, register } from '@tochii/cep/host';

register<{ name?: string }>('hello.greet', payload => ({
    message:
        'Hello, ' + (payload && payload.name ? payload.name : 'world') + '! (from After Effects)',
}));

install();
