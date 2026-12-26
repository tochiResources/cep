/**
 * Panel-side (CEP) client.
 *
 * The CEP panel cannot call the host modules directly — it has `evalScript` (pull)
 * and CSEvents (push). `createPanelClient` bundles the CEP runtime
 * (CSInterface/CSEvent/fs/menus/theme) with typed event wrappers over the host
 * dispatch function, so the frontend uses only this client for host interaction.
 */

import { isCryptoEnvelope, open, resolveProvider } from '@tochii/cep-shared/crypto';
import * as csEnv from '@tochii/cep-shared/csinterface/environment';
import * as csEvents from '@tochii/cep-shared/csinterface/events';
import * as csFs from '@tochii/cep-shared/csinterface/fs';
import { CSInterface } from '@tochii/cep-shared/csinterface/interface';
import * as csMenus from '@tochii/cep-shared/csinterface/menus';
import * as csSystem from '@tochii/cep-shared/csinterface/system';
import { DEFAULT_DISPATCH_NAME } from '@tochii/cep-shared/global-names';
import type { BridgeResponse } from '@tochii/cep-shared/types/bridge';
import type { CryptoConfig } from '@tochii/cep-shared/types/crypto';
import type { CustomNotificationMap } from '@tochii/cep-shared/types/notifications';
import type {
    PanelClient,
    PanelClientOptions,
    PanelEvalScript,
} from '@tochii/cep-shared/types/panel';

import { BridgeError } from './bridge-error.js';

export type { RowBatch, StreamBatch } from '@tochii/cep-shared/types/bridge';
export type { HeadlessStatus } from '@tochii/cep-shared/types/headless';
export type { HostAppInfo, HostProjectInfo } from '@tochii/cep-shared/types/host-info';
export type {
    CustomNotificationMap,
    NotificationName,
    NotificationPayload,
} from '@tochii/cep-shared/types/notifications';
export type {
    PanelClient,
    PanelClientOptions,
    PanelEvalScript,
} from '@tochii/cep-shared/types/panel';

function buildScript(event: string, payload: unknown): string {
    const payloadJson = payload === undefined ? '' : JSON.stringify(payload);
    return `${DEFAULT_DISPATCH_NAME}(${JSON.stringify(event)}, ${JSON.stringify(payloadJson)})`;
}

/** Parse a host event payload, decrypting it first when a key is configured. */
function parseHostData(raw: unknown, crypto?: CryptoConfig): unknown {
    if (typeof raw !== 'string') return raw;
    let value: unknown;
    try {
        value = JSON.parse(raw);
    } catch (error) {
        return raw;
    }
    if (crypto) {
        const provider = resolveProvider(crypto);
        if (provider && isCryptoEnvelope(value)) {
            try {
                return JSON.parse(open(provider, crypto.key, value));
            } catch (error) {
                return undefined;
            }
        }
    }
    return value;
}

/**
 * Declare a custom host→panel event's payload type. The runtime value is
 * ignored; it only carries the type into `PanelClientOptions.customEvents`.
 */
export function customEvent<T>(): T {
    return undefined as unknown as T;
}

function resolveCustomEvents<TCustom extends CustomNotificationMap>(
    value: TCustom | (() => TCustom) | undefined
): CustomNotificationMap {
    if (typeof value === 'function') return value();
    return value ?? {};
}

/** Create a panel client bound to an ExtendScript evaluator. */
export function createPanelClient<
    TCustom extends CustomNotificationMap = CustomNotificationMap,
    P extends string = 'cep',
>(options: PanelClientOptions<TCustom>): PanelClient<TCustom, P> {
    const evaluate: PanelEvalScript = options.evalScript;
    const customEvents = Object.keys(resolveCustomEvents(options.customEvents));
    const crypto = options.crypto;

    async function dispatch<T = unknown>(
        event: string,
        payload?: unknown
    ): Promise<BridgeResponse<T>> {
        const raw = await evaluate(buildScript(event, payload));
        if (raw === undefined || raw === null || raw === '') {
            throw new BridgeError(`Bridge returned nothing for "${event}"`, {
                code: 'bridge_failed',
                context: { event, reason: 'no_response' },
            });
        }
        try {
            return JSON.parse(String(raw)) as BridgeResponse<T>;
        } catch (error) {
            // `evalScript` can return a non-JSON error string (e.g. when the host
            // script threw before installing the bridge) — surface it as a
            // BridgeError rather than a raw SyntaxError.
            throw new BridgeError(`Bridge returned an invalid response for "${event}"`, {
                code: 'bridge_failed',
                context: { event, reason: 'invalid_response', response: String(raw).slice(0, 200) },
            });
        }
    }

    async function call<T = unknown>(event: string, payload?: unknown): Promise<T> {
        const response = await dispatch<T>(event, payload);
        if (!response.ok) {
            throw new BridgeError(response.error?.message ?? `Bridge error for "${event}"`, {
                code: 'bridge_failed',
                context: { event, reason: response.error?.code ?? 'unknown' },
            });
        }
        return response.data as T;
    }

    const listeners: { [event: string]: Array<(payload: unknown) => void> } = {};

    return {
        evalScript: evaluate,
        customEvents,
        dispatch,
        call,
        async evalJson<T = unknown>(script: string): Promise<T | undefined> {
            const raw = await evaluate(script);
            return raw ? (JSON.parse(String(raw)) as T) : undefined;
        },
        on(event, handler) {
            if (!listeners[event]) listeners[event] = [];
            listeners[event].push(handler);
            return () => {
                listeners[event] = (listeners[event] ?? []).filter(item => item !== handler);
            };
        },
        emit(event, payload) {
            const handlers = listeners[event] ?? [];
            for (let i = 0; i < handlers.length; i++) handlers[i](payload);
        },

        notifications: {
            on(type, handler) {
                return csEvents.listen(type, raw =>
                    (handler as (payload: unknown) => void)(parseHostData(raw, crypto))
                );
            },
            once(type, handler) {
                let off: () => void = () => {};
                off = csEvents.listen(type, raw => {
                    off();
                    (handler as (payload: unknown) => void)(parseHostData(raw, crypto));
                });
                return off;
            },
        },
        host: {
            info: () => call('host.info'),
            project: () => call('host.project'),
            version: () => call('host.version'),
            events: () => call('host.events'),
            alert: (message, title) => call('host.alert', { message, title }),
        },
        headless: { ping: () => call('headless.ping') },

        sync: {
            start: payload => call('sync.start', payload),
            stop: payload => call('sync.stop', payload),
            status: payload => call('sync.status', payload),
            notify: payload => call('sync.notify', payload),
            report: payload => call('sync.report', payload),
        },

        csInterface: new CSInterface(),
        events: { listen: csEvents.listen, dispatch: csEvents.dispatchCSEvent },
        system: {
            getSystemPath: csSystem.getSystemPath,
            getExtensionPath: csSystem.getExtensionPath,
            openURLInDefaultBrowser: csSystem.openURLInDefaultBrowser,
            requestOpenExtension: csSystem.requestOpenExtension,
            closeExtension: csSystem.closeExtension,
            setWindowTitle: csSystem.setWindowTitle,
            resizeContent: csSystem.resizeContent,
            registerKeyEventsInterest: csSystem.registerKeyEventsInterest,
        },
        fs: {
            readFile: csFs.readFile,
            writeFile: csFs.writeFile,
            makedir: csFs.makedir,
            readdir: csFs.readdir,
            stat: csFs.stat,
            rename: csFs.rename,
            deleteFile: csFs.deleteFile,
            showOpenDialog: csFs.showOpenDialog,
            showSaveDialog: csFs.showSaveDialog,
        },
        menus: {
            setPanelFlyoutMenu: csMenus.setPanelFlyoutMenu,
            updatePanelMenuItem: csMenus.updatePanelMenuItem,
            setContextMenu: csMenus.setContextMenu,
            onFlyoutMenuClicked: csMenus.onFlyoutMenuClicked,
        },
        environment: {
            host: csEnv.getHostEnvironment,
            capabilities: csEnv.getHostCapabilities,
            theme: csEnv.getAppBackgroundColor,
            subscribeTheme: csEnv.subscribeThemeColor,
        },
    };
}
