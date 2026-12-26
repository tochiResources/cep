/** The `CSInterface` facade composing the modular CEP helpers. */

import type {
    ApiVersion,
    ContextMenu,
    CSEventLike,
    HostCapabilities,
    HostEnvironment,
} from '../../types/csinterface.js';
import { ColorType, CS_EVENTS, SystemPath, type SystemPathName } from './constants.js';
import * as env from './environment.js';
import * as evalNs from './eval.js';
import * as events from './events.js';
import * as fs from './fs.js';
import * as menus from './menus.js';
import * as system from './system.js';

export class CSInterface {
    static readonly THEME_COLOR_CHANGED_EVENT = CS_EVENTS.themeColorChanged;
    static readonly SystemPath = SystemPath;
    static readonly ColorType = ColorType;

    get hostEnvironment(): HostEnvironment | undefined {
        return env.getHostEnvironment();
    }

    getHostEnvironment(): HostEnvironment | undefined {
        return env.getHostEnvironment();
    }

    getHostCapabilities(): HostCapabilities | undefined {
        return env.getHostCapabilities();
    }

    getApplicationID(): string {
        return env.getApplicationID();
    }

    getExtensionID(): string {
        return env.getExtensionID();
    }

    getCurrentApiVersion(): ApiVersion | undefined {
        return env.getApiVersion();
    }

    getScaleFactor(): number {
        return env.getScaleFactor();
    }

    getOSInformation(): string {
        return env.getOSInformation();
    }

    getSystemPath(pathType: SystemPathName): string {
        return system.getSystemPath(pathType);
    }

    evalScript(script: string, callback: (result: string) => void): void {
        evalNs.evalScript(script, callback);
    }

    evalScriptPromise(script: string): Promise<string> {
        return evalNs.evalScriptPromise(script);
    }

    evalJson<T>(script: string): Promise<T | undefined> {
        return evalNs.evalJson<T>(script);
    }

    dispatchEvent(event: CSEventLike): void {
        events.dispatchEvent(event);
    }

    addEventListener(type: string, listener: (event: unknown) => void): void {
        events.addEventListener(type, listener);
    }

    removeEventListener(type: string, listener: (event: unknown) => void): void {
        events.removeEventListener(type, listener);
    }

    requestOpenExtension(extensionId: string, startupParams = ''): void {
        system.requestOpenExtension(extensionId, startupParams);
    }

    closeExtension(): void {
        system.closeExtension();
    }

    openURLInDefaultBrowser(url: string): number {
        return system.openURLInDefaultBrowser(url);
    }

    resizeContent(width: number, height: number): void {
        system.resizeContent(width, height);
    }

    setWindowTitle(title: string): void {
        system.setWindowTitle(title);
    }

    registerKeyEventsInterest(
        keyEvents: Array<{
            keyCode: number;
            ctrlKey: boolean;
            altKey: boolean;
            shiftKey: boolean;
            metaKey: boolean;
        }>
    ): void {
        system.registerKeyEventsInterest(keyEvents);
    }

    setPanelFlyoutMenu(menuXml: string): void {
        menus.setPanelFlyoutMenu(menuXml);
    }

    updatePanelMenuItem(label: string, enabled: boolean, checked: boolean): boolean {
        return menus.updatePanelMenuItem(label, enabled, checked);
    }

    setContextMenu(menu: ContextMenu, callback: (clickedId: string) => void): void {
        menus.setContextMenu(menu, callback);
    }

    readFile(path: string, encoding = 'utf8') {
        return fs.readFile(path, encoding);
    }

    writeFile(path: string, data: string, encoding = 'utf8') {
        return fs.writeFile(path, data, encoding);
    }

    showOpenDialog(options: fs.OpenDialogOptions = {}): string[] {
        return fs.showOpenDialog(options);
    }

    showSaveDialog(title = '', initialPath = '', fileTypes: string[] = []): string | undefined {
        return fs.showSaveDialog(title, initialPath, fileTypes);
    }
}
