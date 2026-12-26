/**
 * Sync hub.
 *
 * The single place the panel publishes change/export events. It broadcasts each
 * event to external apps over the injected {@link SyncTransport} (the panel Node
 * WebSocket server), notifies local subscribers, and fans out webhooks.
 */

import type { SyncEnvelope, SyncHub, SyncHubOptions } from '@tochii/cep-shared/types/sync';

export function createSyncHub(options: SyncHubOptions = {}): SyncHub {
    const now = options.now ?? (() => new Date());
    const subscribers = new Set<(envelope: SyncEnvelope) => void>();
    let running = false;

    return {
        status() {
            return running ? 'running' : 'stopped';
        },

        start() {
            running = true;
        },

        stop() {
            running = false;
            options.transport?.close?.();
        },

        subscribe(handler) {
            subscribers.add(handler);
            return () => {
                subscribers.delete(handler);
            };
        },

        async publish(event, payload) {
            const envelope: SyncEnvelope = { event, at: now().toISOString(), payload };

            options.transport?.broadcast(JSON.stringify(envelope));
            for (const handler of subscribers) {
                try {
                    handler(envelope);
                } catch {
                    /* a broken subscriber must not stop delivery */
                }
            }

            return options.webhooks ? options.webhooks.emit(event, payload) : [];
        },
    };
}
