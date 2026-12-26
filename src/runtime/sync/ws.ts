/**
 * Encrypted sync WebSocket — Node/test entry.
 *
 * Injects the statically-imported `ws` module into the panel-safe factories in
 * `server.ts`. The panel Node layer instead loads `ws` through the CEP Node shim
 * and calls `createSyncServerWith`/`createSyncClientWith` directly, so this
 * module is kept out of the panel barrel.
 */

import { WebSocket, WebSocketServer } from 'ws';

import type {
    SyncClient,
    SyncClientOptions,
    SyncServer,
    SyncServerOptions,
} from '@tochii/cep-shared/types/sync';

import { createSyncClientWith, createSyncServerWith } from './server.js';

const WS = { WebSocket, WebSocketServer };

/** Start the encrypted sync WebSocket server. */
export function createSyncServer(options: SyncServerOptions): Promise<SyncServer> {
    return createSyncServerWith({ ...options, ws: WS });
}

/** Connect an encrypted sync client to a provider's server. */
export function createSyncClient(options: SyncClientOptions): Promise<SyncClient> {
    return createSyncClientWith({ ...options, ws: WS });
}
