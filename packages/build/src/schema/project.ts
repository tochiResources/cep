/**
 * The `cep.config.*` schema: the single source of truth for the extension
 * config's validation, its JSON Schema, its reference docs and the CLI flags
 * that override it (`cep-package`, `cep-release`, `cep-manifest`).
 *
 * Only values the build fills in the same way when they are missing carry a
 * `.default()`; every other default is resolved by the build itself (and stated
 * in the description), so parsing a config never changes what it builds.
 */

import { z } from 'zod';

import { CEP_HOST_APPS } from '../types/config.js';
import { CEP_START_ON_EVENTS } from '../types/manifest.js';

/** Panel size in pixels. */
export const panelSizeSchema = z
    .object({
        width: z.number().positive().meta({ description: 'Width in pixels.' }),
        height: z.number().positive().meta({ description: 'Height in pixels.' }),
    })
    .meta({ id: 'CepPanelSize', description: 'Panel size in pixels.' });

/** CEP lifecycle: auto-visibility and the host events that start the extension. */
export const lifecycleSchema = z
    .object({
        autoVisible: z.boolean().optional().meta({
            description:
                'Emit `<AutoVisible>`. Defaults to `true` for panels and `false` for `Custom`.',
        }),
        startOn: z.array(z.enum(CEP_START_ON_EVENTS)).optional().meta({
            description: 'CEP `<StartOn>` events, as short or fully-qualified event names.',
        }),
    })
    .meta({
        id: 'CepPanelLifecycle',
        description: 'Lifecycle overrides (auto-visibility and start events).',
    });

/** One panel of the extension, resolved to a manifest extension. */
export const panelSchema = z
    .object({
        id: z.string().min(1).meta({
            description: 'Short id, unique within the extension (becomes `<bundleId>.<id>`).',
        }),
        title: z.string().meta({ description: 'Panel menu/title label.' }),
        type: z.enum(['Panel', 'Modeless', 'ModalDialog', 'Custom']).meta({
            description: 'CEP UI type. `Custom` is the invisible (headless) host panel.',
        }),
        main: z.string().meta({ description: '`MainPath`: the panel HTML.' }),
        menu: z.string().optional().meta({
            description: 'Menu label. Defaults to `title` for `Panel` panels.',
        }),
        script: z.string().optional().meta({
            description: '`ScriptPath`: the ExtendScript entry. Defaults to `./bin/index.jsx`.',
        }),
        size: panelSizeSchema.optional().meta({
            description: 'Panel size. Required unless `type` is `Custom`.',
        }),
        lifecycle: lifecycleSchema.optional(),
    })
    .refine(panel => panel.type === 'Custom' || panel.size !== undefined, {
        message: '`size` is required unless `type` is `Custom`',
        path: ['size'],
    })
    .meta({ id: 'CepPanel', description: 'A panel of the extension.' });

/** The host application and CSXS runtime the manifest targets. */
export const hostSchema = z
    .object({
        name: z
            .string()
            .default('AEFT')
            .meta({
                description: `Host application id (\`${CEP_HOST_APPS.join('`, `')}\`).`,
            }),
        version: z.string().default('12.0').meta({
            description: 'Host version floor (`12.0` is After Effects CC 2014).',
        }),
        csxsVersion: z.string().default('5.0').meta({ description: 'CSXS runtime version.' }),
    })
    .meta({ id: 'CepHost', description: 'The host application and CSXS runtime.' });

/** Self-signed certificate details. */
export const certDetailsSchema = z
    .object({
        country: z.string().optional().meta({ description: 'Country code.' }),
        province: z.string().optional().meta({
            description: 'State or province. Defaults to the country code.',
        }),
        organization: z.string().optional().meta({ description: 'Organization.' }),
        name: z.string().optional().meta({ description: 'Common name.' }),
    })
    .meta({ id: 'CepZxpCertDetails', description: 'Details for a generated certificate.' });

/** ZXP signing. */
export const zxpSchema = z
    .object({
        signCmd: z.string().optional().meta({
            description: 'Path to `ZXPSignCmd`. Falls back to the bundled binary.',
            envName: 'ZXPSIGNCMD',
            cli: { flag: '--zxp-sign-cmd' },
        }),
        cert: z.string().optional().meta({
            description: 'Certificate (`.p12`) path.',
            envName: 'ZXP_CERT',
            cli: { flag: '--zxp-cert' },
        }),
        password: z.string().optional().meta({
            description: 'Certificate password.',
            envName: 'ZXP_PASSWORD',
            public: false,
            cli: { flag: '--zxp-password' },
        }),
        tsa: z
            .union([z.string(), z.literal(false)])
            .optional()
            .meta({
                description:
                    'Timestamp authority: `digicert` (default), `apple`, a URL, or `false` for none.',
                cli: { flag: '--zxp-tsa', type: 'string' },
            }),
        allowSkipTsa: z.boolean().optional().meta({
            description: 'Retry without a timestamp when the TSA is unreachable.',
            cli: { flag: '--allow-skip-tsa', type: 'boolean' },
        }),
        generateCert: z.boolean().optional().meta({
            description: 'Generate a self-signed certificate at `cert` when it does not exist.',
            cli: { flag: '--generate-cert', type: 'boolean' },
        }),
        certDetails: certDetailsSchema.optional().meta({ cli: false }),
        bundled: z.boolean().optional().meta({
            description:
                'Fall back to the bundled `ZXPSignCmd` (default `true`). Set `false` to require `signCmd`.',
            cli: false,
        }),
    })
    .meta({
        id: 'CepZxp',
        description:
            'ZXP signing. Without a certificate (or `generateCert`), the `.zxp` is an unsigned copy of the `.zip`.',
    });

/** The directories the build operates on. */
export const pathsSchema = z
    .object({
        dist: z
            .string()
            .default('dist')
            .meta({
                description: 'Built extension directory.',
                cli: { flag: '--dist', short: 'd' },
            }),
        outRoot: z
            .string()
            .optional()
            .meta({
                description: 'Output root for packages. Defaults to `<root>/extensions`.',
                cli: { flag: '--out', short: 'o' },
            }),
        nodeModules: z.string().optional().meta({
            description: 'Source `node_modules` for `modules`. Defaults to `<root>/node_modules`.',
            cli: false,
        }),
    })
    .meta({ id: 'CepPaths', description: 'Build directories.' });

/** Where the build reads `name`/`version`/… from. */
export const packageJsonSchema = z
    .union([
        z.boolean(),
        z.object({
            enabled: z.boolean().optional().meta({ description: 'Read the `package.json`.' }),
            path: z.string().optional().meta({
                description: 'Path to the `package.json`, relative to the root.',
            }),
        }),
    ])
    .meta({
        id: 'CepPackageJson',
        description:
            'Read `name`, `version`, `homepage`, `author` and `license` from a `package.json` (default `true`).',
        cli: false,
    });

/** The `cep.config.*` file. */
export const cepProjectSchema = z
    .object({
        bundleId: z
            .string()
            .optional()
            .meta({
                description:
                    'Extension bundle id. Defaults to the `package.json` `name` when `packageJson` is enabled.',
                cli: { flag: '--id', short: 'i' },
            }),
        bundleName: z
            .string()
            .optional()
            .meta({
                description: 'Bundle name (also the output folder). Defaults to `bundleId`.',
                cli: { flag: '--name', short: 'n' },
            }),
        bundleVersion: z
            .string()
            .optional()
            .meta({
                description:
                    'Bundle version. Defaults to the `package.json` `version` when `packageJson` is enabled.',
                cli: { flag: '--version', short: 'v' },
            }),
        tag: z
            .string()
            .optional()
            .meta({
                description: 'Prerelease tag, e.g. `beta`.',
                cli: { short: 't' },
            }),
        suffixVersion: z
            .boolean()
            .default(false)
            .meta({
                description:
                    'Append `-<version>[-<tag>]` to the release name. Otherwise it is named after the bundle id.',
                cli: { short: 's' },
            }),
        host: hostSchema.optional().meta({ cli: false }),
        panels: z.array(panelSchema).optional().meta({ description: 'The panels.' }),
        events: z.record(z.string(), z.unknown()).optional().meta({
            description: 'Custom host→panel events (`defineCEPEvent<Payload>()` descriptors).',
            cli: false,
        }),
        jsxbin: z
            .enum(['off', 'copy', 'replace'])
            .default('off')
            .meta({
                description:
                    'JSXBIN compilation: `off` ships `.jsx`, `copy` adds `.jsxbin`, `replace` swaps them.',
                cli: { short: 'j' },
            }),
        zxp: zxpSchema.optional(),
        paths: pathsSchema.optional(),
        manifest: z
            .object({
                generate: z
                    .boolean()
                    .default(true)
                    .meta({
                        description: 'Generate `CSXS/manifest.xml`.',
                        cli: {
                            flag: '--no-manifest',
                            type: 'boolean',
                            description: 'Skip `CSXS/manifest.xml`.',
                        },
                    }),
            })
            .optional()
            .meta({ id: 'CepManifest', description: 'Manifest generation.' }),
        packageJson: packageJsonSchema.optional(),
        modules: z.array(z.string()).optional().meta({
            description: 'Panel Node modules to install into `<dist>/node_modules`.',
            cli: false,
        }),
        releaseAssets: z.array(z.string()).optional().meta({
            description: 'Extra files to bundle into the release zip.',
            cli: false,
        }),
    })
    .meta({
        id: 'CepProjectConfigInput',
        description: 'The `cep.config.*` file of a CEP extension.',
    });

/** A `cep.config.*` file, as the schema reads it. */
export type CepProjectSchemaInput = z.input<typeof cepProjectSchema>;
