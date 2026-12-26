/**
 * Encrypted sync WebSocket (panel-safe split).
 *
 * The server/client logic is bundler-safe (it takes the `ws` module injected), so
 * the panel Node layer can load `ws` via the CEP Node shim without Vite trying to
 * bundle it. `ws.ts` is the Node/test entry that injects the statically-imported
 * module. When a `crypto` key is configured every frame is a sealed envelope;
 * without one, frames are plaintext (crypto is opt-in).
 */

import type {
    SyncClient,
    SyncClientOptions,
    SyncServer,
    SyncServerOptions,
    SyncSocketMessage,
} from '@tochii/cep-shared/types/sync';
import type { WsModule, WsSocketLike } from '@tochii/cep-shared/types/ws';

import type { CryptoConfig, CryptoProvider } from '../../crypto.js';
import { createJsCryptoProvider, isCryptoEnvelope, open, seal } from '../../crypto.js';

function providerFor(crypto: CryptoConfig): CryptoProvider {
    return crypto.provider ?? createJsCryptoProvider();
}

function encodeMessage(crypto: CryptoConfig | undefined, message: unknown): string {
    const plaintext = typeof message === 'string' ? message : JSON.stringify(message);
    if (!crypto) return plaintext;
    return JSON.stringify(seal(providerFor(crypto), crypto.key, plaintext));
}

function decodeMessage(crypto: CryptoConfig | undefined, raw: string): unknown {
    let value: unknown;
    try {
        value = JSON.parse(raw);
    } catch {
        return raw;
    }
    if (!crypto || !isCryptoEnvelope(value)) return value;
    let plaintext: string;
    try {
        plaintext = open(providerFor(crypto), crypto.key, value);
    } catch {
        return undefined;
    }
    try {
        return JSON.parse(plaintext);
    } catch {
        return plaintext;
    }
}

/** Start the sync WebSocket server using an injected `ws` module. */
export function createSyncServerWith(
    options: SyncServerOptions & { ws: WsModule }
): Promise<SyncServer> {
    const server = new options.ws.WebSocketServer({
        port: options.port,
        host: options.host ?? '127.0.0.1',
    });
    let nextId = 1;

    server.on('connection', (...args: unknown[]) => {
        const socket = args[0] as WsSocketLike;
        const id = nextId++;
        socket.send(encodeMessage(options.crypto, { type: 'welcome', client: id }));
        options.onConnect?.(id);
        socket.on('message', (...messageArgs: unknown[]) => {
            const message = decodeMessage(options.crypto, String(messageArgs[0]));
            if (message && typeof message === 'object') {
                options.onMessage?.(message as SyncSocketMessage, id);
            }
        });
    });

    return new Promise<SyncServer>((resolve, reject) => {
        server.on('error', (...args: unknown[]) => reject(args[0]));
        server.on('listening', () => {
            const address = server.address();
            const port =
                typeof address === 'object' && address
                    ? (address as { port: number }).port
                    : options.port;
            resolve({
                port,
                get clientCount() {
                    return server.clients.size;
                },
                broadcast(message: unknown) {
                    const text = encodeMessage(options.crypto, message);
                    for (const client of server.clients) {
                        if (client.readyState === options.ws.WebSocket.OPEN) client.send(text);
                    }
                },
                close: () =>
                    new Promise<void>(done => {
                        for (const client of server.clients) client.close();
                        server.close(() => done());
                    }),
                forceClose() {
                    for (const client of server.clients) {
                        try {
                            if (typeof client.terminate === 'function') client.terminate();
                            else client.close();
                        } catch {
                            /* ignore */
                        }
                    }
                    try {
                        server.close();
                    } catch {
                        /* ignore */
                    }
                },
            });
        });
    });
}

/** Connect a sync client using an injected `ws` module. */
export function createSyncClientWith(
    options: SyncClientOptions & { ws: WsModule }
): Promise<SyncClient> {
    const socket = new options.ws.WebSocket(options.url);

    socket.on('message', (...args: unknown[]) => {
        const message = decodeMessage(options.crypto, String(args[0]));
        if (message && typeof message === 'object') {
            options.onMessage?.(message as SyncSocketMessage);
        }
    });

    return new Promise<SyncClient>((resolve, reject) => {
        socket.on('error', (...args: unknown[]) => reject(args[0]));
        socket.on('close', () => options.onClose?.());
        socket.on('open', () => {
            options.onOpen?.();
            resolve({
                send(message: unknown) {
                    socket.send(encodeMessage(options.crypto, message));
                },
                close() {
                    socket.close();
                },
                forceClose() {
                    try {
                        if (typeof socket.terminate === 'function') socket.terminate();
                        else socket.close();
                    } catch {
                        /* ignore */
                    }
                },
            });
        });
    });
}
