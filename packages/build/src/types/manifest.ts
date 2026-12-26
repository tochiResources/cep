/** CEP manifest types. */

/** CEP extension UI type. `Custom` is the headless/invisible host panel. */
export type ManifestExtensionType = 'Panel' | 'Modeless' | 'ModalDialog' | 'Custom';

/** The CEP `<StartOn>` lifecycle events a manifest extension can start on. */
export const CEP_START_ON_EVENTS = [
    'applicationActivate',
    'applicationDeactivate',
    'applicationBeforeQuit',
    'documentOpen',
    'documentActivate',
    'documentAfterActivate',
    'documentDeactivate',
    'documentBeforeClose',
    'documentAfterClose',
    'documentBeforeSave',
    'documentAfterSave',
    'com.adobe.csxs.events.AppOnline',
    'com.adobe.csxs.events.ApplicationInitialized',
    'com.adobe.csxs.events.ApplicationActivate',
    'com.adobe.csxs.events.ApplicationDeactivate',
    'com.adobe.csxs.events.ApplicationBeforeQuit',
    'com.adobe.csxs.events.DocumentAfterActivate',
    'com.adobe.csxs.events.DocumentActivate',
    'com.adobe.csxs.events.DocumentDeactivate',
    'com.adobe.csxs.events.DocumentBeforeClose',
    'com.adobe.csxs.events.DocumentAfterClose',
    'com.adobe.csxs.events.DocumentBeforeSave',
    'com.adobe.csxs.events.DocumentAfterSave',
    'com.adobe.csxs.events.ThemeColorChanged',
] as const;
export type CepStartOnEvent = (typeof CEP_START_ON_EVENTS)[number];

/** CEP lifecycle: auto-visibility + the host events that start the extension. */
export interface ManifestLifecycle {
    /** Emit `<AutoVisible>`; defaults to `true` for panels and `false` for `Custom`. */
    autoVisible?: boolean;
    /** CEP `<StartOn>` events, using short or fully-qualified event names. */
    startOn?: readonly CepStartOnEvent[];
}

export interface ManifestExtension {
    /** Extension id, e.g. `com.example.cep.panel`. */
    id: string;
    /** `MainPath` (panel HTML). */
    mainPath: string;
    /** `ScriptPath` (ExtendScript entry). */
    scriptPath: string;
    /** UI type (default `Panel`; `Custom` = headless host). */
    type?: ManifestExtensionType;
    /** Panel menu label (omitted when `undefined`). */
    menu?: string;
    /** Panel size in pixels (hidden geometry for `Custom` panels). */
    size?: { width: number; height: number };
    /** Lifecycle (auto-visibility + start events). */
    lifecycle?: ManifestLifecycle;
}

export interface ManifestOptions {
    bundleId?: string;
    bundleVersion?: string;
    bundleName?: string;
    /** CSXS runtime version (default `5.0`). */
    csxsVersion?: string;
    /** Host application name (default `AEFT`). */
    hostName?: string;
    /** Host version floor (default `12.0` = CC 2014). */
    hostVersion?: string;
    extensions?: readonly ManifestExtension[];
}
