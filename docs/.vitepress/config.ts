import { defineConfig } from 'vitepress';

/**
 * `@tochii/cep` documentation site (VitePress).
 */
export default defineConfig({
    title: '@tochii/cep',
    description: 'Build After Effects CEP extensions with modern TypeScript/JavaScript.',
    base: '/',
    cleanUrls: true,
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
                        { text: 'Runtime helpers', link: '/guide/runtime' },
                    ],
                },
            ],
            '/reference/': [
                {
                    text: 'Reference',
                    items: [
                        { text: 'Package exports', link: '/reference/package' },
                        { text: 'Build config', link: '/reference/build-config' },
                    ],
                },
            ],
        },
        socialLinks: [{ icon: 'github', link: 'https://github.com/tochiresources/cep' }],
        footer: { message: 'Released under the MIT License.', copyright: 'Built with @tochii/cep' },
        search: { provider: 'local' },
    },
});
