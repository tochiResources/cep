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
import { DEFAULT_DISPATCH_NAME, LOAD_ERROR_NAME } from '@tochii/cep-shared/global-names';
import type { BridgeResponse } from '@tochii/cep-shared/types/bridge';
import type { CryptoConfig } from '@tochii/cep-shared/types/crypto';
import type { CustomNotificationMap } from '@tochii/cep-shared/types/notifications';
import type {
    PanelBridgeErrorDetails,
    PanelClient,
    PanelClientOptions,
    PanelEvalScript,
} from '@tochii/cep-shared/types/panel';

import { BridgeError } from './bridge-error.js';

export { BridgeError } from './bridge-error.js';
export type { BridgeErrorOptions } from './bridge-error.js';

export type { RowBatch, StreamBatch } from '@tochii/cep-shared/types/bridge';
export type { HeadlessStatus } from '@tochii/cep-shared/types/headless';
export type { HostAppInfo, HostProjectInfo } from '@tochii/cep-shared/types/host-info';
export type {
    CustomNotificationMap,
    NotificationName,
    NotificationPayload,
} from '@tochii/cep-shared/types/notifications';
export type {
    PanelBridgeErrorDetails,
    PanelClient,
    PanelClientOptions,
    PanelEvalScript,
} from '@tochii/cep-shared/types/panel';

function buildScript(dispatchName: string, event: string, payload: unknown): string {
    const payloadJson = payload === undefined ? '' : JSON.stringify(payload);
    return `${dispatchName}(${JSON.stringify(event)}, ${JSON.stringify(payloadJson)})`;
}

/** The outcome of checking the host script after an empty reply. */
type HostCheck =
    | { state: 'ok' | 'reloaded' }
    | { state: 'failed'; line?: number; message: string; fileName?: string; script?: string };

/** This extension's folder as a filesystem path (`getSystemPath` gives a `file:` URL). */
function extensionFolder(): string | undefined {
    let path = csSystem.getExtensionPath();
    if (!path) return undefined;
    path = path.replace(/^file:\/\//, '');
    if (/^\/[A-Za-z]:/.test(path)) path = path.slice(1);
    try {
        path = decodeURI(path);
    } catch {
        // Keep the raw path.
    }
    return path.replace(/\/+$/, '');
}

/** This extension's `ScriptPath`, read from `CSXS/manifest.xml`. */
function manifestScriptPath(folder: string): string | undefined {
    const manifest = csFs.readFile(`${folder}/CSXS/manifest.xml`);
    if (!manifest || manifest.err !== 0) return undefined;
    const id = new CSInterface().getExtensionID();
    if (!id) return undefined;
    const escaped = id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const block = new RegExp(`<Extension Id="${escaped}">([\\s\\S]*?)</Extension>`).exec(
        manifest.data
    );
    return block ? /<ScriptPath>\s*([^<]*?)\s*<\/ScriptPath>/.exec(block[1])?.[1] : undefined;
}

/** The absolute path of the host script to check, if it can be found. */
function resolveHostScript(hostScript: string | undefined): string | undefined {
    if (hostScript && /^([A-Za-z]:)?[\\/]/.test(hostScript)) return hostScript;
    const folder = extensionFolder();
    if (!folder) return undefined;
    const relative = hostScript ?? manifestScriptPath(folder);
    return relative ? `${folder}/${relative.replace(/^\.[\\/]/, '')}` : undefined;
}

/** Field separator in the probe's reply (the error message comes last). */
const PROBE_SEPARATOR = '\u001f';

/**
 * ES3 probe run after an empty reply: is the dispatch global defined? If not,
 * report the load error the host script recorded, or reload the script once and
 * report what it throws. Replies `ok`, `reloaded`, `missing` or
 * `failed<US>line<US>fileName<US>message`.
 */
function buildProbe(dispatchName: string, script: string | undefined): string {
    const defined = `(function () { try { return typeof ${dispatchName} === 'function'; } catch (x) { return false; } })()`;
    return [
        '(function () {',
        `    var g = $.global, e = g.${LOAD_ERROR_NAME};`,
        `    if (${defined}) return 'ok';`,
        `    var script = ${JSON.stringify(script ?? '')};`,
        '    if (!e && script) {',
        '        try { $.evalFile(File(script)); } catch (x) {',
        `            e = g.${LOAD_ERROR_NAME} || { line: x.line, message: x.message, fileName: x.fileName };`,
        '        }',
        `        if (!e && ${defined}) return 'reloaded';`,
        '    }',
        "    if (!e) return 'missing';",
        "    return ['failed', e.line, e.fileName, e.message].join(String.fromCharCode(31));",
        '})()',
    ].join('\n');
}

function defaultCreateError(message: string, details: PanelBridgeErrorDetails): Error {
    return new BridgeError(message, { code: 'bridge_failed', context: details });
}

/** Parse a host event payload, decrypting it first when a key is configured. */
function parseHostData(raw: unknown, crypto?: CryptoConfig): unknown {
    if (typeof raw !== 'string') return raw;
    let value: unknown;
    try {
        value = JSON.parse(raw);
    } catch {
        return raw;
    }
    if (crypto) {
        const provider = resolveProvider(crypto);
        if (provider && isCryptoEnvelope(value)) {
            try {
                return JSON.parse(open(provider, crypto.key, value));
            } catch {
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
    const dispatchName = options.dispatchName ?? DEFAULT_DISPATCH_NAME;
    const createError = options.createError ?? defaultCreateError;
    const diagnose = options.diagnose ?? true;
    let hostCheck: Promise<HostCheck> | undefined;

    async function checkHost(): Promise<HostCheck> {
        let script: string | undefined;
        try {
            script = resolveHostScript(options.hostScript);
        } catch (error) {
            // Outside CEP, or no manifest: probe without a reload.
            script = options.hostScript;
        }
        let reply: string;
        try {
            reply = String(await evaluate(buildProbe(dispatchName, script)));
        } catch (error) {
            return { state: 'ok' };
        }
        if (reply === 'reloaded') return { state: reply };
        if (reply === 'missing') {
            return {
                state: 'failed',
                message: `\`${dispatchName}\` is not defined: the host script did not load`,
                script,
            };
        }
        // `ok`, or a reply the probe cannot give (e.g. `EvalScript error.`): no diagnosis.
        if (!reply.startsWith(`failed${PROBE_SEPARATOR}`)) return { state: 'ok' };
        const [, line, fileName, ...message] = reply.split(PROBE_SEPARATOR);
        return {
            state: 'failed',
            line: line && !isNaN(Number(line)) ? Number(line) : undefined,
            message: message.join(PROBE_SEPARATOR) || 'unknown error',
            fileName: fileName || undefined,
            script,
        };
    }

    function isEmpty(raw: unknown): boolean {
        return raw === undefined || raw === null || raw === '';
    }

    async function dispatch<T = unknown>(
        event: string,
        payload?: unknown
    ): Promise<BridgeResponse<T>> {
        const script = buildScript(dispatchName, event, payload);
        let raw = await evaluate(script);
        if (isEmpty(raw) && diagnose) {
            hostCheck ??= checkHost();
            const check = await hostCheck;
            if (check.state === 'reloaded') {
                // The reload installed the bridge: later empty replies are plain ones.
                hostCheck = Promise.resolve({ state: 'ok' });
                raw = await evaluate(script);
            } else if (check.state === 'failed') {
                const { line, message, fileName, script: hostScript } = check;
                const cause = { line, message, fileName, script: hostScript };
                const at = line === undefined ? '' : ` (line ${line})`;
                throw createError(
                    `Bridge returned nothing for "${event}": the host script failed to load: ${message}${at}`,
                    { event, reason: 'host_script_failed', ...cause }
                );
            }
        }
        if (isEmpty(raw)) {
            throw createError(`Bridge returned nothing for "${event}"`, {
                event,
                reason: 'no_response',
            });
        }
        try {
            return JSON.parse(String(raw)) as BridgeResponse<T>;
        } catch (error) {
            // `evalScript` can return a non-JSON error string (e.g. when the host
            // script threw before installing the bridge) — surface it as a
            // BridgeError rather than a raw SyntaxError.
            throw createError(`Bridge returned an invalid response for "${event}"`, {
                event,
                reason: 'invalid_response',
                response: String(raw).slice(0, 200),
            });
        }
    }

    async function call<T = unknown>(event: string, payload?: unknown): Promise<T> {
        const response = await dispatch<T>(event, payload);
        if (!response.ok) {
            throw createError(response.error?.message ?? `Bridge error for "${event}"`, {
                event,
                reason: response.error?.code ?? 'unknown',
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
        resetHostCheck() {
            hostCheck = undefined;
        },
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
