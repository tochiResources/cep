/**
 * Invisible headless host panel (a `Custom` CEP extension). It keeps the
 * ExtendScript bridge installed while the UI panel is closed and can own the
 * always-on services (e.g. the sync WebSocket). Here it simply confirms the
 * bridge is reachable.
 */
import { evalScriptPromise, isCepAvailable } from '@tochii/cep/csinterface';
import { createPanelClient } from '@tochii/cep/panel';

if (isCepAvailable()) {
    const client = createPanelClient({ evalScript: evalScriptPromise });
    client.headless
        .ping()
        .then(status => console.log('{{name}}: headless host ready', status))
        .catch(error => console.warn('{{name}}: headless host unreachable', error));
}
