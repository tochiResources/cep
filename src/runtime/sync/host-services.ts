/**
 * Headless host sync services.
 *
 * Starts the always-on sync stack in the invisible host panel's Node layer — the
 * WebSocket server (single owner of the port), the sync hub and (via the hub's
 * options) webhooks — and reports the bound port back to the host so the UI
 * panel can discover it through `headless.ping`.
 *
 * Panel-safe: the `ws` module is injected (loaded via the CEP Node shim at
 * runtime), so Vite never bundles it.
 */

import type { CryptoConfig } from '@tochii/cep-shared/types/crypto';
import type { SyncHostStatus } from '@tochii/cep-shared/types/headless';
import type { PanelClient } from '@tochii/cep-shared/types/panel';
import type { SyncHub, SyncHubOptions } from '@tochii/cep-shared/types/sync';
import type { WsModule } from '@tochii/cep-shared/types/ws';

import { requireModule } from '../node.js';
import { createSyncHub } from './hub.js';
import { createSyncServerWith } from './server.js';

export interface HostSyncServicesOptions {
    /** The port to bind. */
    port: number;
    /** Report the running state to the host via `client.sync.report`. */
    client?: Pick<PanelClient, 'sync'>;
    /** Injected `ws` module; defaults to `requireModule('ws')`. */
    ws?: WsModule;
    /** Seal frames end-to-end (opt-in). */
    crypto?: CryptoConfig;
    /** Service names to report (default `['ws', 'webhooks']`). */
    services?: string[];
    /** Extra hub options (e.g. `webhooks`). `transport` is owned by this module. */
    hub?: Omit<SyncHubOptions, 'transport'>;
    now?(): Date;
}

export interface HostSyncServices {
    status: SyncHostStatus;
    hub: SyncHub;
    stop(): Promise<void>;
    /** Synchronously drop the server + clients (panel teardown). */
    forceClose(): void;
}

/** Start the host-owned sync stack and report its status to the host. */
export async function startHostSyncServices(
    options: HostSyncServicesOptions
): Promise<HostSyncServices> {
    const ws = options.ws ?? requireModule<WsModule>('ws');
    const server = await createSyncServerWith({ port: options.port, crypto: options.crypto, ws });
    const now = options.now ?? (() => new Date());
    const hub = createSyncHub({
        ...options.hub,
        now,
        transport: { broadcast: text => server.broadcast(text) },
    });
    hub.start();

    const status: SyncHostStatus = {
        role: 'host',
        port: server.port,
        services: options.services ?? ['ws', 'webhooks'],
        at: now().toISOString(),
    };
    await options.client?.sync.report(status);

    return {
        status,
        hub,
        async stop() {
            hub.stop();
            await server.close();
            await options.client?.sync.report({ role: 'host', port: server.port, services: [] });
        },
        forceClose() {
            server.forceClose();
        },
    };
}
