#!/usr/bin/env node
/**
 * `create-cep` — scaffold a new After Effects CEP extension from a `@tochii/cep`
 * template. Published as `@tochii/create-cep`, so `npm create @tochii/cep` /
 * `yarn create @tochii/cep` run it (npm maps `create @scope/name` to the
 * `@scope/create-name` package).
 */
import {
    copyFileSync,
    existsSync,
    mkdirSync,
    readdirSync,
    readFileSync,
    statSync,
    writeFileSync,
} from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

import { cancel, confirm, intro, isCancel, outro, select, spinner, text } from '@clack/prompts';

interface TemplateMeta {
    name: string;
    description: string;
    defaultBundleId?: string;
}

const IGNORED = new Set([
    'node_modules',
    'dist',
    'release',
    '.git',
    '.DS_Store',
    'cep.types.gen.ts',
    'cep.types.d.ts',
    // Template metadata, read by `create-cep` itself.
    'template.json',
]);
/** npm and Yarn never pack `.gitignore` files, so templates ship them under this name. */
const PACKED_DOTFILES: Record<string, string> = { _gitignore: '.gitignore' };
const BINARY = /\.(png|jpe?g|gif|webp|ico|wav|mp3|ogg|ttf|otf|woff2?|aex|zip)$/i;

/** Locate the templates folder (env override, packaged, then monorepo walk-up). */
function templatesDir(): string {
    const env = process.env.CEP_TEMPLATES_DIR;
    if (env && existsSync(env)) return resolve(env);

    const packaged = fileURLToPath(new URL('../templates', import.meta.url));
    if (existsSync(packaged)) return packaged;

    let dir = dirname(fileURLToPath(import.meta.url));
    for (let i = 0; i < 6; i++) {
        const candidate = join(dir, 'templates');
        if (existsSync(candidate)) return candidate;
        dir = dirname(dir);
    }
    throw new Error('Could not locate the templates directory. Set CEP_TEMPLATES_DIR.');
}

function listTemplates(dir: string): TemplateMeta[] {
    return readdirSync(dir)
        .filter(name => statSync(join(dir, name)).isDirectory())
        .map(name => {
            const metaPath = join(dir, name, 'template.json');
            const meta = existsSync(metaPath)
                ? (JSON.parse(readFileSync(metaPath, 'utf8')) as Partial<TemplateMeta>)
                : {};
            return {
                name,
                description: meta.description ?? '',
                defaultBundleId: meta.defaultBundleId,
            };
        })
        .sort((a, b) => a.name.localeCompare(b.name));
}

/** Recursively copy a template, substituting `{{token}}` placeholders in text files. */
function copyTemplate(from: string, to: string, vars: Record<string, string>): void {
    for (const entry of readdirSync(from)) {
        if (IGNORED.has(entry)) continue;
        const src = join(from, entry);
        const dest = join(to, PACKED_DOTFILES[entry] ?? entry);
        if (statSync(src).isDirectory()) {
            mkdirSync(dest, { recursive: true });
            copyTemplate(src, dest, vars);
            continue;
        }
        if (BINARY.test(entry)) {
            copyFileSync(src, dest);
            continue;
        }
        const content = readFileSync(src, 'utf8').replace(
            /\{\{\s*(\w+)\s*\}\}/g,
            (_match, key: string) => vars[key] ?? ''
        );
        writeFileSync(dest, content, 'utf8');
    }
}

/** Rename the scaffolded package (templates carry a placeholder workspace name). */
function renamePackage(target: string, name: string): void {
    const pkgPath = join(target, 'package.json');
    if (!existsSync(pkgPath)) return;
    const pkg = JSON.parse(readFileSync(pkgPath, 'utf8')) as { name?: string };
    pkg.name = name;
    writeFileSync(pkgPath, `${JSON.stringify(pkg, null, 4)}\n`, 'utf8');
}

function slugify(value: string): string {
    return (
        value
            .toLowerCase()
            .replace(/[^a-z0-9-]+/g, '-')
            .replace(/^-+|-+$/g, '') || 'cep-extension'
    );
}

function printHelp(): void {
    console.log(`create-cep — scaffold an After Effects CEP extension

Usage:
  npm create @tochii/cep <dir> -- [options]

Options:
  -t, --template <name>   Template to use (default: prompt)
      --bundle-id <id>    Extension bundle id (default: com.example.<name>)
  -y, --yes               Accept all defaults (no prompts)
      --no-install        Skip the install hint
  -h, --help              Show this help
`);
}

async function main(): Promise<void> {
    const { values, positionals } = parseArgs({
        args: process.argv.slice(2),
        options: {
            template: { type: 'string', short: 't' },
            'bundle-id': { type: 'string' },
            yes: { type: 'boolean', short: 'y', default: false },
            'no-install': { type: 'boolean', default: false },
            help: { type: 'boolean', short: 'h', default: false },
        },
        allowPositionals: true,
    });

    if (values.help) {
        printHelp();
        return;
    }

    intro('create @tochii/cep');

    const dir = templatesDir();
    const templates = listTemplates(dir);
    if (templates.length === 0) {
        cancel('No templates found.');
        process.exit(1);
    }

    let templateName = values.template;
    if (templateName && !templates.some(template => template.name === templateName)) {
        cancel(
            `Unknown template "${templateName}". Available: ${templates.map(t => t.name).join(', ')}`
        );
        process.exit(1);
    }
    if (!templateName) {
        if (values.yes) {
            templateName = templates[0]!.name;
        } else {
            const choice = await select({
                message: 'Select a template',
                options: templates.map(template => ({
                    value: template.name,
                    label: template.name,
                    hint: template.description,
                })),
            });
            if (isCancel(choice)) {
                cancel('Cancelled.');
                process.exit(0);
            }
            templateName = String(choice);
        }
    }

    const fallbackDir = positionals[0] ?? 'my-cep-extension';
    let targetDir = positionals[0];
    if (!targetDir && !values.yes) {
        const answer = await text({
            message: 'Project directory',
            placeholder: fallbackDir,
            defaultValue: fallbackDir,
        });
        if (isCancel(answer)) {
            cancel('Cancelled.');
            process.exit(0);
        }
        targetDir = String(answer || fallbackDir);
    }
    targetDir = targetDir ?? fallbackDir;
    const target = resolve(process.cwd(), targetDir);

    if (existsSync(target) && readdirSync(target).length > 0 && !values.yes) {
        const overwrite = await confirm({
            message: `"${targetDir}" is not empty. Continue and overwrite?`,
            initialValue: false,
        });
        if (isCancel(overwrite) || overwrite === false) {
            cancel('Cancelled.');
            process.exit(0);
        }
    }

    const leaf = targetDir.split(/[\\/]/).filter(Boolean).pop() ?? 'cep-extension';
    const projectName = slugify(leaf);
    const defaultBundleId = `com.example.${projectName.replace(/-/g, '')}`;

    let bundleId = values['bundle-id'];
    if (!bundleId && !values.yes) {
        const answer = await text({
            message: 'Extension bundle id',
            placeholder: defaultBundleId,
            defaultValue: defaultBundleId,
        });
        if (isCancel(answer)) {
            cancel('Cancelled.');
            process.exit(0);
        }
        bundleId = String(answer || defaultBundleId);
    }
    bundleId = bundleId ?? defaultBundleId;

    const spin = spinner();
    spin.start('Scaffolding project…');
    mkdirSync(target, { recursive: true });
    copyTemplate(join(dir, templateName!), target, {
        name: projectName,
        bundleId,
        description: `${projectName} — an After Effects CEP extension built with @tochii/cep.`,
        version: '0.1.0',
    });
    renamePackage(target, projectName);
    spin.stop('Scaffolded.');

    const next = values['no-install']
        ? `  cd ${targetDir}\n  yarn build`
        : `  cd ${targetDir}\n  yarn\n  yarn build`;
    outro(`Done! Next steps:\n\n${next}\n`);
}

main().catch(error => {
    cancel(error instanceof Error ? error.message : String(error));
    process.exit(1);
});
