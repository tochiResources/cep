/**
 * Panel entry. Runs inside the CEP Chromium renderer and talks to the
 * ExtendScript host through the `@tochii/cep` bridge.
 */
import { evalScriptPromise, isCepAvailable } from '@tochii/cep/csinterface';
import { createPanelClient } from '@tochii/cep/panel';
import { installPanelTeardown } from '@tochii/cep/runtime/lifecycle';
import { installLogging } from '@tochii/cep/runtime/log';
import { applyCepPatches } from '@tochii/cep/runtime/patches';

import './theme.css';

// CEP integration: block file-drop/Backspace navigation, styled tooltips, file
// logging and a clean Node teardown when the panel closes.
applyCepPatches();
installPanelTeardown();
installLogging();

const client = createPanelClient({ evalScript: evalScriptPromise });

const out = document.querySelector<HTMLParagraphElement>('#out');
const input = document.querySelector<HTMLInputElement>('#name');

async function greet(): Promise<void> {
    if (!out) return;
    if (!isCepAvailable()) {
        out.textContent = 'After Effects is not available — open this panel inside AE.';
        return;
    }
    try {
        const result = await client.call<{ message: string }>('hello.greet', {
            name: input?.value || 'After Effects',
        });
        out.textContent = result.message;
    } catch (error) {
        out.textContent = error instanceof Error ? error.message : String(error);
    }
}

document.querySelector('#greet')?.addEventListener('click', () => void greet());

// Host → panel push notifications (see `HOST_NOTIFICATIONS` in @tochii/cep).
client.notifications.on('cep.ready', payload => console.log('host ready', payload));

void greet();
