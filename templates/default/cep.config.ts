import { defineCEP, defineCEPEvent } from '@tochii/cep/config';

/**
 * The extension config. Panels and events are declared inline by default; move
 * them to `cep.panel.config.ts` / `cep.event.config.ts` if you prefer.
 *
 * `defineCEP` returns a valid `@tochii/cep/build` config; `bundleVersion`/`tag`
 * come from `package.json` unless set here.
 */
export default defineCEP({
    bundleId: '{{bundleId}}',
    bundleName: '{{name}}',
    // Read version/tag from the root package.json (so `bundleVersion` is optional).
    packageJson: true,
    paths: { dist: 'dist', outRoot: 'release' },
    // Panel Node modules to copy into `<dist>/node_modules` (e.g. `ws` for sync).
    modules: [],
    panels: [
        {
            id: 'panel',
            title: '{{name}}',
            type: 'Modeless',
            main: './index.html',
            script: './bin/index.jsx',
            size: { width: 300.0014, height: 396.215 },
        },
        {
            id: 'host',
            title: '{{name}} Host',
            type: 'Custom',
            main: './host.html',
            script: './bin/headless.jsx',
            // `size` is required but ignored for `Custom` panels.
            size: { width: 0, height: 0 },
            lifecycle: {
                autoVisible: false,
                startOn: ['applicationActivate', 'documentAfterActivate'],
            },
        },
    ],
    events: {
        'panel.ready': defineCEPEvent<{ version: string }>({
            description: 'Emitted when the panel has connected to the host.',
        }),
    },
});
