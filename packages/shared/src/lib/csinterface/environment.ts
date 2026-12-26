/** Host environment, capabilities, API version, app/extension ids and theme. */

import type { ApiVersion, HostCapabilities, HostEnvironment } from '../../types/csinterface.js';
import { CS_EVENTS } from './constants.js';
import { adobeCep } from './runtime.js';

export function getHostEnvironment(): HostEnvironment | undefined {
    const raw = adobeCep()?.getHostEnvironment();
    return raw ? (JSON.parse(raw) as HostEnvironment) : undefined;
}

export function getHostCapabilities(): HostCapabilities | undefined {
    const raw = adobeCep()?.getHostCapabilities();
    return raw ? (JSON.parse(raw) as HostCapabilities) : undefined;
}

export function getApiVersion(): ApiVersion | undefined {
    const raw = adobeCep()?.getCurrentApiVersion();
    return raw ? (JSON.parse(raw) as ApiVersion) : undefined;
}

export function getApplicationID(): string {
    return adobeCep()?.getApplicationID() ?? '';
}

export function getExtensionID(): string {
    return adobeCep()?.getExtensionId() ?? '';
}

export function getScaleFactor(): number {
    return adobeCep()?.getScaleFactor() ?? 1;
}

export function getOSInformation(): string {
    return adobeCep()?.getOSInformation() ?? '';
}

/** The host panel background color. */
export interface HostTheme {
    rgb: { r: number; g: number; b: number };
    hex: string;
}

function toHex(value: number): string {
    const hex = Math.round(value).toString(16);
    return hex.length === 1 ? `0${hex}` : hex;
}

export function getAppBackgroundColor(): HostTheme | undefined {
    const color = getHostEnvironment()?.appSkinInfo?.panelBackgroundColor?.color;
    if (!color) return undefined;
    const { red: r, green: g, blue: b } = color;
    return { rgb: { r, g, b }, hex: `#${toHex(r)}${toHex(g)}${toHex(b)}` };
}

/** Subscribe to host theme-color changes. Returns an unsubscribe function. */
export function subscribeThemeColor(callback: (theme: HostTheme) => void): () => void {
    const initial = getAppBackgroundColor();
    if (initial) callback(initial);

    const runtime = adobeCep();
    if (!runtime) return () => {};

    const handler = () => {
        const next = getAppBackgroundColor();
        if (next) callback(next);
    };
    runtime.addEventListener(CS_EVENTS.themeColorChanged, handler);
    return () => runtime.removeEventListener(CS_EVENTS.themeColorChanged, handler);
}
