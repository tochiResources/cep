/** CSInterface/CEP constants. */

/** `SystemPath` constants for `CSInterface.getSystemPath`. */
export const SystemPath = {
    USER_DATA: 'userData',
    COMMON_FILES: 'commonFiles',
    MY_DOCUMENTS: 'myDocuments',
    APPLICATION: 'application',
    EXTENSION: 'extension',
    HOST_APPLICATION: 'hostApplication',
} as const;

export type SystemPathName = (typeof SystemPath)[keyof typeof SystemPath];

/** `ColorType` constants. */
export const ColorType = { RGB: 'rgb', GRADIENT: 'gradient', NONE: 'none' } as const;

/** Well-known CEP event names. */
export const CS_EVENTS = {
    themeColorChanged: 'com.adobe.csxs.events.ThemeColorChanged',
    flyoutMenuClicked: 'com.adobe.csxs.events.flyoutMenuClicked',
    flyoutMenuOpened: 'com.adobe.csxs.events.flyoutMenuOpened',
    flyoutMenuClosed: 'com.adobe.csxs.events.flyoutMenuClosed',
    applicationActivate: 'com.adobe.csxs.events.ApplicationActivate',
    applicationInitialized: 'com.adobe.csxs.events.ApplicationInitialized',
    documentAfterActivate: 'com.adobe.csxs.events.DocumentAfterActivate',
    documentAfterDeactivate: 'com.adobe.csxs.events.DocumentAfterDeactivate',
} as const;

export type CSEventName = (typeof CS_EVENTS)[keyof typeof CS_EVENTS];
