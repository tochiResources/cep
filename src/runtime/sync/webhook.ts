/**
 * Webhook emitter.
 *
 * Fans a sync event out to every configured target as a JSON `POST`. Delivery is
 * best-effort: a failing target is reported in the result but never throws, so an
 * unreachable consumer cannot break an export.
 */

import type {
    WebhookDelivery,
    WebhookEmitter,
    WebhookEmitterOptions,
    WebhookFetch,
} from '@tochii/cep-shared/types/sync';

import { createJsCryptoProvider, seal } from '../../crypto.js';

const DEFAULT_HEADERS: Record<string, string> = { 'content-type': 'application/json' };

function globalFetch(): WebhookFetch {
    const candidate = (globalThis as unknown as { fetch?: WebhookFetch }).fetch;
    if (!candidate) {
        throw new Error('webhook: fetch is unavailable; inject a fetch implementation');
    }
    return candidate;
}

export function createWebhookEmitter(options: WebhookEmitterOptions): WebhookEmitter {
    const now = options.now ?? (() => new Date());
    let fetchImpl = options.fetch;
    const crypto = options.crypto;
    const provider = crypto ? (crypto.provider ?? createJsCryptoProvider()) : undefined;

    return {
        async emit(event, payload) {
            const plaintext = JSON.stringify({ event, at: now().toISOString(), payload });
            const body =
                crypto && provider
                    ? JSON.stringify(seal(provider, crypto.key, plaintext))
                    : plaintext;

            const headers: Record<string, string> = {
                ...DEFAULT_HEADERS,
                ...options.headers,
            };
            if (crypto && provider) headers['x-cep-encrypted'] = provider.algorithm;

            const deliveries: WebhookDelivery[] = [];

            for (const target of options.targets) {
                if (target.events && !target.events.includes(event)) continue;
                try {
                    fetchImpl ??= globalFetch();
                    const response = await fetchImpl(target.url, { method: 'POST', headers, body });
                    deliveries.push({ url: target.url, ok: response.ok, status: response.status });
                } catch (error) {
                    deliveries.push({
                        url: target.url,
                        ok: false,
                        error: error instanceof Error ? error.message : String(error),
                    });
                }
            }

            return deliveries;
        },
    };
}
