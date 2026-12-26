/**
 * Panel sync layer: WebSocket broadcast hub, webhook emitter, ownership
 * coordinator and the panel-safe WS factories. The concrete `ws` module is
 * injected (loaded via the CEP Node shim in the panel; statically imported by
 * `ws.ts` in Node/tests), so this barrel stays bundler-safe.
 */

export { createSyncCoordinator, resolveSyncRole } from './coordinator.js';
export { SYNC_EVENTS } from '@tochii/cep-shared/sync-events';
export {
    type HostSyncServices,
    type HostSyncServicesOptions,
    startHostSyncServices,
} from './host-services.js';
export { createSyncHub } from './hub.js';
export { createSyncClientWith, createSyncServerWith } from './server.js';
export { createWebhookEmitter } from './webhook.js';
