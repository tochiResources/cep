/**
 * Sync ownership coordinator.
 *
 * The invisible host panel is the single owner of the sync port; the UI panel
 * checks `headless.ping` and **connects** to the running server instead of
 * binding a second one (no double-binding). If the host is unavailable the panel
 * falls back to hosting its own server. This module is transport-agnostic and
 * fully injectable so the host/client decision is unit-testable.
 */

import type {
    SyncCoordinator,
    SyncCoordinatorOptions,
    SyncCoordinatorStatus,
    SyncPanelRole,
} from '@tochii/cep-shared/types/sync';

/**
 * Pick the role: `client` when the headless host is up **and has reported a
 * running sync server**, else `host` (the panel binds as a fallback). A `ready`
 * host with no `sync` means the bridge is loaded but nobody owns the port yet.
 */
export async function resolveSyncRole(
    ping: () => Promise<{ ready: boolean; sync?: unknown }>
): Promise<SyncPanelRole> {
    try {
        const status = await ping();
        return status.ready && status.sync ? 'client' : 'host';
    } catch {
        return 'host';
    }
}

/** Create a coordinator that hosts or connects based on the headless host. */
export function createSyncCoordinator(options: SyncCoordinatorOptions): SyncCoordinator {
    let role: SyncPanelRole | undefined;
    let port = options.port;
    let running = false;

    return {
        async start(): Promise<SyncCoordinatorStatus> {
            role = await resolveSyncRole(options.ping);
            if (role === 'host') {
                const server = await options.startServer();
                port = server.port;
                options.onServer?.(server);
            } else {
                await options.connect?.(port);
            }
            running = true;
            return { role, port, running };
        },

        async stop(): Promise<void> {
            if (role === 'host') await options.stopServer?.();
            else await options.disconnect?.();
            running = false;
        },

        status(): SyncCoordinatorStatus {
            return { role, port, running };
        },
    };
}
