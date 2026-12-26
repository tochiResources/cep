#!/usr/bin/env node
/**
 * `cep-config` — work with the `cep.*.config` files.
 *
 * Usage:
 *   cep-config types   [-d <dir>] [-o <outFile>] [-J|--json]
 *   cep-config check   [-d <dir>] [-J|--json]
 *   cep-config resolve [-d <dir>] [-J|--json]
 *
 * `types` reads `cep.event.config.*` / `cep.panel.config.*` and emits
 * `cep.types.gen.ts` (custom-event payload map + panel-id union) and
 * `cep.types.d.ts` (global registries).
 * `check` validates that the config files parse. `resolve` reports which config
 * files were found.
 */
import { parseArgs } from 'node:util';

import { extractEvents, extractPanels, generateCepTypes } from './codegen.js';
import { CONFIG_FILES, findConfigFile } from './config-files.js';

function printHelp(): void {
    console.log(`cep-config — CEP extension config tooling

Usage:
  cep-config types   [-d <dir>] [-o <outFile>] [-J|--json]
  cep-config check   [-d <dir>] [-J|--json]
  cep-config resolve [-d <dir>] [-J|--json]

Options:
  -d, --dir <dir>   Project directory (default: cwd)
  -o, --out <file>  Output file for \`types\` (default: <dir>/cep.types.gen.ts)
  -J, --json        Print machine-readable JSON
  -h, --help        Show this help
`);
}

function discover(dir: string): Record<string, string | undefined> {
    return {
        project: findConfigFile(dir, CONFIG_FILES.project),
        panel: findConfigFile(dir, CONFIG_FILES.panel),
        event: findConfigFile(dir, CONFIG_FILES.event),
    };
}

async function main(): Promise<void> {
    const { values, positionals } = parseArgs({
        args: process.argv.slice(2),
        options: {
            dir: { type: 'string', short: 'd' },
            out: { type: 'string', short: 'o' },
            json: { type: 'boolean', short: 'J', default: false },
            help: { type: 'boolean', short: 'h', default: false },
        },
        allowPositionals: true,
    });

    if (values.help) {
        printHelp();
        return;
    }

    const command = positionals[0] ?? 'types';
    const dir = values.dir ?? process.cwd();

    if (command === 'types') {
        const result = generateCepTypes({ dir, outFile: values.out });
        if (values.json) {
            console.log(JSON.stringify(result, null, 2));
        } else {
            console.log(
                `cep-config: wrote ${result.outFile} and ${result.envFile} ` +
                    `(${result.events.length} event(s), ${result.panels.length} panel(s))`
            );
        }
        return;
    }

    if (command === 'check') {
        const files = discover(dir);
        const projectSource = files.project ? await read(files.project) : undefined;
        const events = files.event
            ? extractEvents(await read(files.event))
            : projectSource
              ? extractEvents(projectSource)
              : [];
        const panels = files.panel
            ? extractPanels(await read(files.panel))
            : projectSource
              ? extractPanels(projectSource)
              : [];
        if (values.json) {
            console.log(
                JSON.stringify(
                    {
                        dir,
                        files,
                        project: files.project ? 'ok' : 'missing',
                        events: events.length,
                        panels: panels.length,
                    },
                    null,
                    2
                )
            );
        } else {
            console.log(`cep-config: ${files.project ?? '(no cep.config.*)'}`);
            console.log(`cep-config: ${events.length} event(s), ${panels.length} panel(s)`);
        }
        if (!files.project) process.exitCode = 1;
        return;
    }

    if (command === 'resolve') {
        const files = discover(dir);
        if (values.json) {
            console.log(JSON.stringify({ dir, files }, null, 2));
        } else {
            for (const [name, file] of Object.entries(files)) {
                console.log(`cep-config: ${name}: ${file ?? '(none)'}`);
            }
        }
        return;
    }

    printHelp();
    process.exitCode = 1;
}

async function read(path: string): Promise<string> {
    const { readFile } = await import('node:fs/promises');
    return readFile(path, 'utf8');
}

main().catch(error => {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
});
