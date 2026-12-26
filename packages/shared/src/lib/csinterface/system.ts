/** System paths, app/extension identity, browser + extension launching. */

import type { Extension } from '../../types/csinterface.js';
import type { SystemPathName } from './constants.js';
import { adobeCep, cep } from './runtime.js';

export function getSystemPath(pathType: SystemPathName): string {
    return adobeCep()?.getSystemPath(pathType) ?? '';
}

/** The current extension's folder. */
export function getExtensionPath(): string {
    return getSystemPath('extension');
}

export function openURLInDefaultBrowser(url: string): number {
    const util = cep()?.util;
    if (util) return util.openURLInDefaultBrowser(url);
    return (adobeCep()?.invokeSync('openURLInDefaultBrowser', url) as number) ?? 0;
}

/** Load/activate another extension (e.g. open the main panel from the launcher). */
export function requestOpenExtension(extensionId: string, startupParams = ''): void {
    adobeCep()?.requestOpenExtension(extensionId, startupParams);
}

export function closeExtension(): void {
    adobeCep()?.closeExtension();
}

export function getExtensions(extensionIds?: string[]): Extension[] {
    const raw = adobeCep()?.getExtensions(extensionIds);
    return raw ? (JSON.parse(raw) as Extension[]) : [];
}

export function setWindowTitle(title: string): void {
    adobeCep()?.invokeSync('setWindowTitle', title);
}

export function resizeContent(width: number, height: number): void {
    adobeCep()?.resizeContent(width, height);
}

export function isWindowVisible(): boolean {
    return Boolean(adobeCep()?.invokeSync('isWindowVisible'));
}

export function setScaleFactorChangedHandler(handler: (factor: number) => void): void {
    adobeCep()?.setScaleFactorChangedHandler(handler);
}

export function registerInvalidCertificateCallback(callback: (event: unknown) => void): void {
    adobeCep()?.registerInvalidCertificateCallback(callback);
}

/** Register interest in key events (see CEP `registerKeyEventsInterest`). */
export function registerKeyEventsInterest(
    keyEvents: Array<{
        keyCode: number;
        ctrlKey: boolean;
        altKey: boolean;
        shiftKey: boolean;
        metaKey: boolean;
    }>
): void {
    adobeCep()?.registerKeyEventsInterest(JSON.stringify(keyEvents));
}
