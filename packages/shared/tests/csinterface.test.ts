import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import {
    CS_EVENTS,
    CSEvent,
    CSInterface,
    createCSEvent,
    createCSInterface,
    dispatchCSEvent,
    getAppBackgroundColor,
    getHostEnvironment,
    listen,
    showOpenDialog,
    showSaveDialog,
    SystemPath,
} from '../src/lib/csinterface/index.js';

let listeners: Record<string, Array<(event: unknown) => void>> = {};
let dispatched: unknown[] = [];

function skinColor(red: number, green: number, blue: number) {
    return { type: 1, antialiasLevel: 0, color: { red, green, blue, alpha: 255 } };
}

function installMockCep(): void {
    listeners = {};
    dispatched = [];
    const cep = {
        addEventListener: (type: string, l: (e: unknown) => void) => {
            if (!listeners[type]) listeners[type] = [];
            listeners[type].push(l);
        },
        removeEventListener: (type: string, l: (e: unknown) => void) => {
            listeners[type] = (listeners[type] ?? []).filter(item => item !== l);
        },
        dispatchEvent: (event: unknown) => {
            dispatched.push(event);
            const type = (event as { type: string }).type;
            for (const handler of listeners[type] ?? []) handler(event);
        },
        evalScript: (_script: string, callback: (result: string) => void) => callback('"ok"'),
        getHostEnvironment: () =>
            JSON.stringify({
                appName: 'After Effects',
                appVersion: '24.0',
                appLocale: 'en_US',
                appUILocale: 'en_US',
                appId: 'AEFT',
                isAppOnline: true,
                appSkinInfo: {
                    baseFontFamily: 'sans-serif',
                    baseFontSize: 11,
                    appBarBackgroundColor: skinColor(40, 40, 40),
                    panelBackgroundColor: skinColor(37, 37, 38),
                    appBarBackgroundColorSRGB: skinColor(40, 40, 40),
                    panelBackgroundColorSRGB: skinColor(37, 37, 38),
                    systemHighlightColor: { red: 1, green: 2, blue: 3, alpha: 255 },
                },
            }),
        getHostCapabilities: () => JSON.stringify({ EXTENDED_PANEL_MENU: true }),
        getCurrentApiVersion: () => JSON.stringify({ major: '9', minor: '0', micro: '0' }),
        getSystemPath: (pathType: string) => `C:/ext/${pathType}`,
        getApplicationID: () => 'AEFT',
        getExtensionId: () => 'com.tochiresources.cep',
        getScaleFactor: () => 1,
        getOSInformation: () => 'Windows 10',
        getExtensions: () => '[]',
        invokeSync: () => undefined,
        invokeAsync: () => undefined,
        requestOpenExtension: () => {},
        closeExtension: () => {},
        resizeContent: () => {},
        setScaleFactorChangedHandler: () => {},
        registerInvalidCertificateCallback: () => {},
        registerKeyEventsInterest: () => {},
        dumpInstallationInfo: () => '',
        initResourceBundle: () => '{}',
    };
    (globalThis as unknown as { window: unknown }).window = { __adobe_cep__: cep };
}

beforeEach(installMockCep);
afterEach(() => {
    delete (globalThis as unknown as { window?: unknown }).window;
});

describe('csinterface · constants + CSEvent', () => {
    it('exposes SystemPath constants', () => {
        expect(SystemPath.EXTENSION).toBe('extension');
        expect(CS_EVENTS.themeColorChanged).toBe('com.adobe.csxs.events.ThemeColorChanged');
    });

    it('builds a CSEvent with data', () => {
        const event = createCSEvent('my.event', { a: 1 }, { scope: 'GLOBAL' });
        expect(event).toBeInstanceOf(CSEvent);
        expect(event.type).toBe('my.event');
        expect(event.scope).toBe('GLOBAL');
        expect(event.data).toEqual({ a: 1 });
    });
});

describe('csinterface · environment', () => {
    it('parses the host environment', () => {
        expect(getHostEnvironment()?.appName).toBe('After Effects');
    });

    it('derives the host background color', () => {
        expect(getAppBackgroundColor()?.hex).toBe('#252526');
    });
});

describe('csinterface · events', () => {
    it('listens and dispatches CEP events', () => {
        const seen: unknown[] = [];
        const off = listen('cep.progress', data => seen.push(data));
        dispatchCSEvent('cep.progress', { percent: 50 });
        off();
        dispatchCSEvent('cep.progress', { percent: 99 });

        expect(seen).toEqual([{ percent: 50 }]);
        expect(dispatched).toHaveLength(2);
    });
});

describe('csinterface · CSInterface facade', () => {
    it('delegates identity + paths', () => {
        const csi = createCSInterface();
        expect(csi).toBeInstanceOf(CSInterface);
        expect(csi.getExtensionID()).toBe('com.tochiresources.cep');
        expect(csi.getSystemPath('extension')).toBe('C:/ext/extension');
        expect(csi.getHostCapabilities()?.EXTENDED_PANEL_MENU).toBe(true);
    });
});

describe('csinterface – native dialog path normalization', () => {
    it('accepts both string and array dialog results', () => {
        const scope = globalThis as unknown as { window: { cep?: unknown } };
        scope.window.cep = {
            fs: {
                showSaveDialogEx: () => ({ err: 0, data: 'C:\\Projects\\conic.aep' }),
                showOpenDialogEx: () => ({ err: 0, data: 'C:\\Projects\\Map' }),
            },
        };
        expect(showSaveDialog('Save', '', ['aep'])).toBe('C:\\Projects\\conic.aep');
        expect(showOpenDialog()).toEqual(['C:\\Projects\\Map']);

        scope.window.cep = {
            fs: {
                showSaveDialogEx: () => ({ err: 0, data: ['D:\\Projects\\conic.aep'] }),
                showOpenDialogEx: () => ({ err: 0, data: ['D:\\Projects\\Map'] }),
            },
        };
        expect(showSaveDialog('Save', '', ['aep'])).toBe('D:\\Projects\\conic.aep');
        expect(showOpenDialog()).toEqual(['D:\\Projects\\Map']);
    });
});
