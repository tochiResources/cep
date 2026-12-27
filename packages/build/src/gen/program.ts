/**
 * `cep-config`: work with the `cep.*.config` files.
 *
 *   cep-config types   [-d <dir>] [-o <outFile>] [-J|--json]
 *   cep-config check   [-d <dir>] [-J|--json]
 *   cep-config resolve [-d <dir>] [-J|--json]
 *
 * `types` (the default) reads `cep.event.config.*` / `cep.panel.config.*` and
 * emits `cep.types.gen.ts` (custom-event payload map + panel-id union) and
 * `cep.types.d.ts` (global registries). `check` validates that the config files
 * parse. `resolve` reports which config files were found.
 */

import { type CepCliContext } from '../cli/program.js';
import { cepCliEngine } from '../schema/index.js';
import { extractEvents, extractPanels, generateCepTypes } from './codegen.js';
import { CONFIG_FILES, findConfigFile, readConfigSource } from './config-files.js';

const JSON_OPTION = { flags: '-J, --json', description: 'Print machine-readable JSON.' } as const;

function discover(dir: string): Record<string, string | undefined> {
    return {
        project: findConfigFile(dir, CONFIG_FILES.project),
        panel: findConfigFile(dir, CONFIG_FILES.panel),
        event: findConfigFile(dir, CONFIG_FILES.event),
    };
}

/** Build the `cep-config` program (run it with `runProgram`). */
export function createCepConfigProgram() {
const program = cepCliEngine.cli.program.create<CepCliContext>(
    cmd => [
        cmd('config')
            .name('types')
            .description('Generate `cep.types.gen.ts` and `cep.types.d.ts` (the default).')
            .options([
                {
                    flags: '-o, --out <file>',
                    description: 'Output file (default `<dir>/cep.types.gen.ts`).',
                },
                JSON_OPTION,
            ])
            .run(({ config, values, context }) => {
                const dir = config.dir ?? context.cwd;
                const result = generateCepTypes({ dir, outFile: values.out });
                if (values.json) {
                    console.log(JSON.stringify(result, null, 2));
                    return;
                }
                console.log(
                    `cep-config: wrote ${result.outFile} and ${result.envFile} ` +
                        `(${result.events.length} event(s), ${result.panels.length} panel(s))`
                );
            }),
        cmd('config')
            .name('check')
            .description('Check that the config files parse.')
            .option(JSON_OPTION)
            .run(({ config, values, context }) => {
                const dir = config.dir ?? context.cwd;
                const files = discover(dir);
                const projectSource = files.project
                    ? readConfigSource(files.project, 'project')
                    : undefined;
                const eventSource = files.event
                    ? readConfigSource(files.event, 'event')
                    : projectSource;
                const panelSource = files.panel
                    ? readConfigSource(files.panel, 'panel')
                    : projectSource;
                const events = eventSource ? extractEvents(eventSource) : [];
                const panels = panelSource ? extractPanels(panelSource) : [];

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
            }),
        cmd('config')
            .name('resolve')
            .description('Report which config files were found.')
            .option(JSON_OPTION)
            .run(({ config, values, context }) => {
                const dir = config.dir ?? context.cwd;
                const files = discover(dir);
                if (values.json) {
                    console.log(JSON.stringify({ dir, files }, null, 2));
                    return;
                }
                for (const [name, file] of Object.entries(files)) {
                    console.log(`cep-config: ${name}: ${file ?? '(none)'}`);
                }
            }),
    ],
    {
        name: 'cep-config',
        description: 'Generate types from, check and locate the `cep.*.config` files.',
        sort: false,
    }
);

    return program;
}

