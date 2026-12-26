/**
 * `@tochii/cep/sdk` — the generic, extendable After Effects host SDK.
 *
 * `createSdkClient` returns a plain object of the framework's host-side API
 * (host/headless introspection, the bridge registry, the notifier and the AE
 * constructors + layer classification). Projects extend it by spreading it and
 * adding their own modules — e.g. `{ ...createSdkClient(), ...myModules }`.
 */

import type { Host } from '@tochii/cep-shared';
import {
    alertHost,
    dispatch,
    dispatchPayload,
    getHost,
    globalScope,
    headlessStatus,
    hostInfo,
    hostProject,
    hostVersion,
    listEvents,
    notify,
    notifyError,
    notifyLog,
    notifyMessage,
    notifyProgress,
    register,
    registerHeadlessEvents,
    registerHostEvents,
    setHost,
} from '@tochii/cep-shared';

import { globalConstructors } from './lib/ctors.js';
import {
    fileExt,
    fileName,
    getItemKind,
    getLayerKind,
    getLayerType,
    layerTypeSplit,
} from './lib/layers.js';

export interface CepSdkClientOptions {
    /** Bind a host (installs it globally); defaults to the active host. */
    host?: Host;
    /** The installed host-script version (surfaced as `client.version`). */
    version?: string;
}

/**
 * The generic CEP SDK object. Spread it to extend with project-specific helpers:
 *
 * ```ts
 * import { createSdkClient as createCepSdkClient } from '@tochii/cep/sdk';
 * export function createSdkClient(options = {}) {
 *     return { ...createCepSdkClient(options), ...myModules };
 * }
 * ```
 */
export interface CepSdkClient {
    /** Installed host-script version. */
    readonly version: string;
    /** Host/app introspection + native alerts. */
    host: {
        info: typeof hostInfo;
        project: typeof hostProject;
        version: typeof hostVersion;
        events: typeof listEvents;
        alert: typeof alertHost;
        register: typeof registerHostEvents;
    };
    /** The invisible host panel. */
    headless: { status: typeof headlessStatus; register: typeof registerHeadlessEvents };
    /** The bridge event registry. */
    bridge: {
        register: typeof register;
        dispatch: typeof dispatch;
        dispatchPayload: typeof dispatchPayload;
        listEvents: typeof listEvents;
    };
    /** The host→panel notifier. */
    notify: {
        notify: typeof notify;
        progress: typeof notifyProgress;
        log: typeof notifyLog;
        error: typeof notifyError;
        message: typeof notifyMessage;
    };
    /** Read the AE constructor globals. */
    globalConstructors: typeof globalConstructors;
    /** Layer/project-item classification. */
    getLayerKind: typeof getLayerKind;
    getLayerType: typeof getLayerType;
    getItemKind: typeof getItemKind;
    layerTypeSplit: typeof layerTypeSplit;
    fileExt: typeof fileExt;
    fileName: typeof fileName;
    globalScope: typeof globalScope;
    getHost: typeof getHost;
    setHost: typeof setHost;
}

/** Create the generic CEP SDK object. */
export function createSdkClient(options: CepSdkClientOptions = {}): CepSdkClient {
    if (options.host) setHost(options.host);
    return {
        version: options.version ?? '',
        host: {
            info: hostInfo,
            project: hostProject,
            version: hostVersion,
            events: listEvents,
            alert: alertHost,
            register: registerHostEvents,
        },
        headless: { status: headlessStatus, register: registerHeadlessEvents },
        bridge: { register, dispatch, dispatchPayload, listEvents },
        notify: {
            notify,
            progress: notifyProgress,
            log: notifyLog,
            error: notifyError,
            message: notifyMessage,
        },
        globalConstructors,
        getLayerKind,
        getLayerType,
        getItemKind,
        layerTypeSplit,
        fileExt,
        fileName,
        globalScope,
        getHost,
        setHost,
    };
}
