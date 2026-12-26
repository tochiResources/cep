/**
 * CSInterface / CSEvent / CEP global types.
 *
 * Sourced from Adobe's `CSInterface.js` (CEP 5–11) and the CEP Cookbook. The SDK
 * vendors a typed, modular implementation (`src/lib/csinterface/**`) rather than
 * depending on the stale third-party TS ports (`csinterface-ts`,
 * `@extendscript/csinterface`).
 */

/** CEP event scope. */
export type CSEventScope = 'GLOBAL' | 'APPLICATION';

/** An RGB(A) color as returned by the host skin info (0–255). */
export interface RGBAColor {
    red: number;
    green: number;
    blue: number;
    alpha: number;
}

export interface UIColor {
    type: number;
    antialiasLevel: number;
    color: RGBAColor;
}

export interface AppSkinInfo {
    baseFontFamily: string;
    baseFontSize: number;
    appBarBackgroundColor: UIColor;
    panelBackgroundColor: UIColor;
    appBarBackgroundColorSRGB: UIColor;
    panelBackgroundColorSRGB: UIColor;
    systemHighlightColor: RGBAColor;
}

export interface HostEnvironment {
    appName: string;
    appVersion: string;
    appLocale: string;
    appUILocale: string;
    appId: string;
    isAppOnline: boolean;
    appSkinInfo: AppSkinInfo;
}

export interface HostCapabilities {
    EXTENDED_PANEL_MENU: boolean;
    EXTENDED_PANEL_ICONS: boolean;
    DELEGATE_APE_ENGINE: boolean;
    SUPPORT_HTML_EXTENSIONS: boolean;
    DISABLE_FLASH_EXTENSIONS: boolean;
}

export interface ApiVersion {
    major: string;
    minor: string;
    micro: string;
}

export interface Version {
    major: number;
    minor: number;
    micro: number;
    special: string;
}

export interface VersionRange {
    lowerBound: { version: Version; inclusive: boolean };
    upperBound: { version: Version; inclusive: boolean } | null;
}

export interface Runtime {
    name: string;
    version: VersionRange;
}

export interface Extension {
    id: string;
    name: string;
    mainPath: string;
    basePath: string;
    windowType: string;
    width: number;
    height: number;
    minWidth: number;
    minHeight: number;
    maxWidth: number;
    maxHeight: number;
    defaultExtensionDataXml: string;
    specialExtensionDataXml: string;
    requiredRuntimeList: Runtime[];
    isAutoVisible: boolean;
    isPluginExtension: boolean;
}

/** A CEP event (a plain event with CEP metadata). */
export interface CSEventLike {
    type: string;
    scope: CSEventScope;
    appId: string;
    extensionId: string;
    data: unknown;
}

export interface MenuItemStatus {
    menuItemLabel: string;
    enabled: boolean;
    checked: boolean;
}

export interface ContextMenuItemStatus {
    menuItemID: string;
    enabled: boolean;
    checked: boolean;
}

export interface ContextMenuItem {
    id?: string;
    label?: string;
    enabled?: boolean;
    checkable?: boolean;
    checked?: boolean;
    icon?: string;
    menu?: ContextMenuItem[];
}

export interface ContextMenu {
    menu: ContextMenuItem[];
}

export interface CepFsResult<T = string> {
    err: number;
    data: T;
}

export interface CepDialogResult {
    err: number;
    /** CEP returns an array for open dialogs and a string for save dialogs on Windows. */
    data: string[] | string;
}

/** `window.cep.fs` — the CEP filesystem API. */
export interface CepFs {
    NO_ERROR: number;
    ERR_UNKNOWN: number;
    ERR_INVALID_PARAMS: number;
    ERR_NOT_FOUND: number;
    ERR_CANT_READ: number;
    ERR_CANT_WRITE: number;
    ERR_OUT_OF_SPACE: number;
    ERR_NOT_FILE: number;
    ERR_NOT_DIRECTORY: number;
    ERR_FILE_EXISTS: number;
    ERR_UNSUPPORTED_ENCODING: number;
    readFile(path: string, encoding?: string): CepFsResult;
    writeFile(path: string, data: string, encoding?: string): CepFsResult<never>;
    deleteFile(path: string): CepFsResult<never>;
    makedir(path: string): CepFsResult<never>;
    readdir(path: string): CepFsResult<string[]>;
    stat(path: string): CepFsResult<{ size: number; isDirectory(): boolean; isFile(): boolean }>;
    rename(oldPath: string, newPath: string): CepFsResult<never>;
    showOpenDialog(
        allowMultiple: boolean,
        chooseDirectory: boolean,
        title: string,
        initialPath: string,
        fileTypes: string[]
    ): CepDialogResult;
    showOpenDialogEx(
        allowMultiple: boolean,
        chooseDirectory: boolean,
        title: string,
        initialPath: string,
        fileTypes: string[]
    ): CepDialogResult;
    showSaveDialogEx(title: string, initialPath: string, fileTypes: string[]): CepDialogResult;
}

/** `window.cep.process` — launch/observe external processes. */
export interface CepProcess {
    createProcess(command: string): CepFsResult<{ id: number }>;
    isRunning(id: number): CepFsResult<boolean>;
    terminate(id: number): CepFsResult<never>;
    onquit(id: number, callback: () => void): void;
}

/** `window.cep.util`. */
export interface CepUtil {
    openURLInDefaultBrowser(url: string): number;
    registerExtensionUnloadCallback(callback: () => void): void;
    storeProxyCredentials(username: string, password: string): void;
}

export interface CepEncoding {
    Base64: string;
    UTF8: string;
    convertion: {
        utf8_to_b64(value: string): string;
        b64_to_utf8(value: string): string;
        binary_to_b64(value: string): string;
        b64_to_binary(value: string): string;
        ascii_to_b64(value: string): string;
    };
}

/** `window.cep` — the CEP host API. */
export interface CepGlobal {
    fs: CepFs;
    process: CepProcess;
    util: CepUtil;
    encoding: CepEncoding;
}

/** `window.cep_node` — Node bindings exposed to the panel (with `--enable-nodejs`). */
export interface CepNode {
    global: { __dirname: string };
    process: { version: string; platform(): string };
    require(id: string): unknown;
    buffer: unknown;
}

/** `window.__adobe_cep__` — the low-level CEP bridge. */
export interface AdobeCepGlobal {
    addEventListener(type: string, listener: (event: unknown) => void): void;
    removeEventListener(type: string, listener: (event: unknown) => void): void;
    dispatchEvent(event: unknown): void;
    evalScript(script: string, callback: (result: string) => void): void;
    getHostEnvironment(): string;
    getHostCapabilities(): string;
    getSystemPath(pathType: string): string;
    getApplicationID(): string;
    getExtensionId(): string;
    getCurrentApiVersion(): string;
    getScaleFactor(): number;
    getMonitorScaleFactor?(): number;
    getOSInformation(): string;
    getExtensions(extensionIds?: string[]): string;
    getNetworkPreferences(): string;
    setScaleFactorChangedHandler(handler: (factor: number) => void): void;
    registerInvalidCertificateCallback(callback: (event: unknown) => void): void;
    registerKeyEventsInterest(keyEventsInterest: string): void;
    requestOpenExtension(extensionId: string, startupParams: string): void;
    closeExtension(): void;
    resizeContent(width: number, height: number): void;
    invokeSync(command: string, ...args: unknown[]): unknown;
    invokeAsync(command: string, ...args: unknown[]): unknown;
    autoThemeColorChange?(enable: boolean): void;
    dumpInstallationInfo(): string;
    initResourceBundle(): string;
}
