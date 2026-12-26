import { defineConfig } from 'vitepress';

/**
 * `@tochii/cep` documentation site (VitePress).
 */
export default defineConfig({
    title: '@tochii/cep',
    description: 'Build After Effects CEP extensions with modern TypeScript/JavaScript.',
    base: '/',
    // Served from `docs/public/favicon.svg`.
    head: [['link', { rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg' }]],
    cleanUrls: true,
    lastUpdated: true,
    themeConfig: {
        nav: [
            { text: 'Guide', link: '/guide/getting-started' },
            { text: 'Reference', link: '/reference/package' },
            { text: 'Built with @tochii/cep', link: '/built-with' },
        ],
        sidebar: {
            '/guide/': [
                {
                    text: 'Introduction',
                    items: [
                        { text: 'Getting started', link: '/guide/getting-started' },
                        { text: 'Scaffolding a project', link: '/guide/scaffolding' },
                        { text: 'Project structure', link: '/guide/project-structure' },
                    ],
                },
                {
                    text: 'Core concepts',
                    items: [
                        { text: 'The bridge', link: '/guide/bridge' },
                        { text: 'Extension config', link: '/guide/config' },
                        { text: 'Build & package', link: '/guide/build' },
                        { text: 'Development workflow', link: '/guide/development' },
                    ],
                },
                {
                    text: 'Host (ExtendScript)',
                    items: [{ text: 'Host API & SDK', link: '/guide/host' }],
                },
                {
                    text: 'Panel (CEP)',
                    items: [
                        { text: 'CEP runtime', link: '/guide/csinterface' },
                        { text: 'Runtime helpers', link: '/guide/runtime' },
                        { text: 'Node workers', link: '/guide/workers' },
                        { text: 'Sync & encryption', link: '/guide/sync' },
                    ],
                },
                {
                    text: 'In practice',
                    items: [{ text: 'Example: AeToOsb', link: '/guide/example-aetoosb' }],
                },
            ],
            '/reference/': [
                {
                    text: 'Reference',
                    items: [
                        { text: 'Package exports', link: '/reference/package' },
                        { text: 'CLI', link: '/reference/cli' },
                        { text: 'Build config', link: '/reference/build-config' },
                    ],
                },
            ],
        },
        socialLinks: [{ icon: 'github', link: 'https://github.com/tochiResources/cep' }],
        editLink: {
            pattern: 'https://github.com/tochiResources/cep/edit/dev/docs/:path',
            text: 'Edit this page on GitHub',
        },
        footer: { message: 'Released under the MIT License.', copyright: 'Built with @tochii/cep' },
        search: { provider: 'local' },
    },
});
