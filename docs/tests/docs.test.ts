import { existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import rawConfig from '../.vitepress/config';

interface NavItem {
    link?: string;
}
interface SidebarSection {
    items: { link: string }[];
}
interface DocsConfig {
    themeConfig?: { nav?: NavItem[]; sidebar?: Record<string, SidebarSection[]> };
}

const config = rawConfig as DocsConfig;
const docsRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');

function pagePath(link: string): string {
    const clean = link.replace(/^\//, '').replace(/\/$/, '');
    return join(docsRoot, `${clean}.md`);
}

describe('docs', () => {
    it('every nav link points to an existing page', () => {
        for (const item of config.themeConfig?.nav ?? []) {
            if (!item.link) continue;
            expect(existsSync(pagePath(item.link)), item.link).toBe(true);
        }
    });

    it('every sidebar link points to an existing page', () => {
        const sidebar = config.themeConfig?.sidebar ?? {};
        for (const sections of Object.values(sidebar)) {
            for (const section of sections) {
                for (const item of section.items) {
                    expect(existsSync(pagePath(item.link)), item.link).toBe(true);
                }
            }
        }
    });

    it('has a "built with" page', () => {
        expect(existsSync(join(docsRoot, 'built-with.md'))).toBe(true);
    });
});
