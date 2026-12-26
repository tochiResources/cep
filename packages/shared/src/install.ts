/**
 * Shared ExtendScript bootstrap.
 *
 * Registers the generic host + headless events on the bridge and installs it.
 * Both the main panel entry (`entry.ts`) and the headless host entry
 * (`headless-entry.ts`) call this, so the bridge is available whether or not the
 * UI panel is open.
 */

import { installNotifier } from './lib/notify.js';
import { installBridge } from './modules/bridge/index.js';
import { registerHeadlessEvents } from './modules/headless/index.js';
import { registerHostEvents } from './modules/host/index.js';
import { JSX_VERSION } from './version.js';

/** Register all events and install the bridge. Idempotent. */
export function install(version: string = JSX_VERSION): void {
    registerHostEvents();
    registerHeadlessEvents();
    // Every entry publishes the same shared dispatch global; whichever runs last
    // wins, so each entry must register the same full event set.
    installNotifier();
    installBridge(version);
}
