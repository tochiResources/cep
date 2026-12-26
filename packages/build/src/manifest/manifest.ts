/**
 * CEP manifest emitter.
 *
 * Generates `CSXS/manifest.xml` targeting the oldest supported host: CEP 5.0 /
 * After Effects 12.0 (CC 2014, Chromium ≈37). We emit the manifest ourselves rather
 * than depend on `vite-cep-plugin`'s manifest handling, so the floor is guaranteed
 * and reproducible.
 */

import type {
    ManifestExtension,
    ManifestExtensionType,
    ManifestOptions,
} from '../types/manifest.js';

const DEFAULT_BUNDLE_ID = 'com.example.cep';
const CEF_COMMAND_LINE = [
    '--enable-nodejs',
    '--mixed-context',
    '--allow-file-access',
    '--allow-file-access-from-files',
];
/** CEP rejects a Custom extension without valid geometry; keep a hidden size. */
const DEFAULT_CUSTOM_SIZE = { width: 640, height: 320 };

/**
 * The headless/invisible host extension: a `Custom` panel with no menu or
 * geometry that starts on host events to keep the ExtendScript bridge alive even
 * when the UI panel is closed.
 */
export function headlessExtension(bundleId: string = DEFAULT_BUNDLE_ID): ManifestExtension {
    return {
        id: `${bundleId}.host`,
        mainPath: './host.html',
        scriptPath: './bin/headless.jsx',
        type: 'Custom',
        size: DEFAULT_CUSTOM_SIZE,
        lifecycle: {
            autoVisible: false,
            startOn: [
                'com.adobe.csxs.events.ApplicationInitialized',
                'com.adobe.csxs.events.ApplicationActivate',
                'applicationActivate',
                'com.adobe.csxs.events.DocumentAfterActivate',
                'documentAfterActivate',
            ],
        },
    };
}

/** Default launcher + main panel + headless host extensions. */
export function defaultExtensions(): ManifestExtension[] {
    return [
        {
            id: `${DEFAULT_BUNDLE_ID}.launcher`,
            mainPath: './launcher.html',
            scriptPath: './bin/scripts/launcherUtils.jsx',
            type: 'Panel',
            menu: 'CepExtension',
            size: { width: 106.236, height: 44.766 },
        },
        {
            id: `${DEFAULT_BUNDLE_ID}.panel`,
            mainPath: './index.html',
            scriptPath: './bin/index.jsx',
            type: 'Modeless',
            size: { width: 300.0014, height: 396.215 },
        },
        headlessExtension(DEFAULT_BUNDLE_ID),
    ];
}

function round(value: number): number {
    return Math.round(value * 1000) / 1000;
}

function emitLifecycle(extension: ManifestExtension, type: ManifestExtensionType): string[] {
    const lifecycle = extension.lifecycle ?? {};
    const autoVisible = lifecycle.autoVisible ?? type !== 'Custom';

    const lines: string[] = [];
    lines.push(`\t\t\t\t\t<AutoVisible>${autoVisible ? 'true' : 'false'}</AutoVisible>`);
    if (lifecycle.startOn && lifecycle.startOn.length > 0) {
        lines.push('\t\t\t\t\t<StartOn>');
        for (const event of lifecycle.startOn) {
            lines.push(`\t\t\t\t\t\t<Event>${event}</Event>`);
        }
        lines.push('\t\t\t\t\t</StartOn>');
    }
    if (lines.length === 0) return [];
    return ['\t\t\t\t<Lifecycle>', ...lines, '\t\t\t\t</Lifecycle>'];
}

function emitExtension(extension: ManifestExtension): string[] {
    const type: ManifestExtensionType = extension.type ?? 'Panel';
    const size = extension.size ?? (type === 'Custom' ? DEFAULT_CUSTOM_SIZE : undefined);
    const lines: string[] = [];
    lines.push(`\t\t<Extension Id="${extension.id}">`);
    lines.push('\t\t\t<DispatchInfo>');
    lines.push('\t\t\t\t<Resources>');
    lines.push(`\t\t\t\t\t<MainPath>${extension.mainPath}</MainPath>`);
    lines.push(`\t\t\t\t\t<ScriptPath>${extension.scriptPath}</ScriptPath>`);
    lines.push('\t\t\t\t\t<CEFCommandLine>');
    for (const parameter of CEF_COMMAND_LINE) {
        lines.push(`\t\t\t\t\t\t<Parameter>${parameter}</Parameter>`);
    }
    lines.push('\t\t\t\t\t</CEFCommandLine>');
    lines.push('\t\t\t\t</Resources>');
    lines.push(...emitLifecycle(extension, type));
    lines.push('\t\t\t\t<UI>');
    lines.push(`\t\t\t\t\t<Type>${type}</Type>`);
    if (extension.menu !== undefined) lines.push(`\t\t\t\t\t<Menu>${extension.menu}</Menu>`);
    if (size) {
        const { width, height } = size;
        lines.push('\t\t\t\t\t<Geometry>');
        lines.push('\t\t\t\t\t\t<Size>');
        lines.push(`\t\t\t\t\t\t\t<Height>${round(height)}</Height>`);
        lines.push(`\t\t\t\t\t\t\t<Width>${round(width)}</Width>`);
        lines.push('\t\t\t\t\t\t</Size>');
        lines.push('\t\t\t\t\t\t<MaxSize>');
        lines.push(`\t\t\t\t\t\t\t<Height>${round(height + 0.001)}</Height>`);
        lines.push(`\t\t\t\t\t\t\t<Width>${round(width + 0.001)}</Width>`);
        lines.push('\t\t\t\t\t\t</MaxSize>');
        lines.push('\t\t\t\t\t\t<MinSize>');
        lines.push(`\t\t\t\t\t\t\t<Height>${round(height - 0.001)}</Height>`);
        lines.push(`\t\t\t\t\t\t\t<Width>${round(width - 0.001)}</Width>`);
        lines.push('\t\t\t\t\t\t</MinSize>');
        lines.push('\t\t\t\t\t</Geometry>');
    }
    lines.push('\t\t\t\t</UI>');
    lines.push('\t\t\t</DispatchInfo>');
    lines.push('\t\t</Extension>');
    return lines;
}

/** Build the `CSXS/manifest.xml` contents. */
export function buildManifest(options: ManifestOptions = {}): string {
    const bundleId = options.bundleId ?? DEFAULT_BUNDLE_ID;
    const bundleVersion = options.bundleVersion ?? '0.0.0';
    const bundleName = options.bundleName ?? 'CepExtension';
    const csxsVersion = options.csxsVersion ?? '5.0';
    const hostName = options.hostName ?? 'AEFT';
    const hostVersion = options.hostVersion ?? '12.0';
    const extensions = options.extensions ?? defaultExtensions();

    const lines: string[] = [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<ExtensionManifest',
        `\tVersion="${csxsVersion}"`,
        `\tExtensionBundleId="${bundleId}"`,
        `\tExtensionBundleVersion="${bundleVersion}"`,
        `\tExtensionBundleName="${bundleName}"`,
        '\txmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">',
        '\t<ExtensionList>',
    ];
    for (const extension of extensions) {
        lines.push(`\t\t<Extension Id="${extension.id}" Version="1.0" />`);
    }
    lines.push('\t</ExtensionList>');
    lines.push('\t<ExecutionEnvironment>');
    lines.push('\t\t<HostList>');
    lines.push(`\t\t\t<Host Name="${hostName}" Version="${hostVersion}" />`);
    lines.push('\t\t</HostList>');
    lines.push('\t\t<LocaleList>');
    lines.push('\t\t\t<Locale Code="All" />');
    lines.push('\t\t</LocaleList>');
    lines.push('\t\t<RequiredRuntimeList>');
    lines.push(`\t\t\t<RequiredRuntime Name="CSXS" Version="${csxsVersion}" />`);
    lines.push('\t\t</RequiredRuntimeList>');
    lines.push('\t</ExecutionEnvironment>');
    lines.push('\t<DispatchInfoList>');
    for (const extension of extensions) {
        lines.push(...emitExtension(extension));
    }
    lines.push('\t</DispatchInfoList>');
    lines.push('</ExtensionManifest>');
    lines.push('');

    return lines.join('\n');
}
