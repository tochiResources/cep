/**
 * Headless host events.
 *
 * The invisible `Custom` CEP extension (`<bundleId>.host`) starts on host events
 * and runs this script, so the ExtendScript bridge is installed even when the UI
 * panel is closed. `headless.ping` lets the panel confirm the host is alive.
 *
 * Projects extend the reported status by registering a provider (e.g. AeToOsb
 * surfaces its sync server state through `headless.ping`).
 */

import { getHost } from '../../lib/host.js';
import type { HeadlessStatus } from '../../types/headless.js';
import { register } from '../bridge/index.js';

/** The extra fields a status provider may merge into {@link headlessStatus}. */
export type HeadlessStatusExtra = Partial<Omit<HeadlessStatus, 'ready' | 'mode' | 'os'>>;

let statusProvider: (() => HeadlessStatusExtra) | null = null;

/**
 * Register a provider whose result is merged into {@link headlessStatus}. Pass
 * `null` to clear it. Used to surface project-specific state (e.g. the sync
 * server) through `headless.ping`.
 */
export function setHeadlessStatusProvider(provider: (() => HeadlessStatusExtra) | null): void {
    statusProvider = provider;
}

/** Whether the headless host is up, the host OS, and any provided extra state. */
export function headlessStatus(): HeadlessStatus {
    const status: HeadlessStatus = { ready: true, mode: 'headless', os: getHost().os };
    const extra = statusProvider ? statusProvider() : null;
    if (extra && extra.sync !== undefined) status.sync = extra.sync;
    return status;
}

/** Register the headless events on the bridge. */
export function registerHeadlessEvents(): void {
    register('headless.ping', () => headlessStatus());
}
