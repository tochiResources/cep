# Node workers

A CEP panel's JavaScript shares its thread with the UI, so a long parse or
build freezes the panel. With Node enabled in the manifest, `@tochii/cep/delegate`
runs such tasks in a **separate Node process** over the child-process IPC
channel, with progress reports, timeouts and clean shutdown.

| Subpath                       | Runs in            | Exports                                         |
| ----------------------------- | ------------------ | ----------------------------------------------- |
| `@tochii/cep/delegate`        | The panel          | `createDelegator`, `Delegator`, protocol types. |
| `@tochii/cep/delegate/worker` | The worker process | `defineWorker`.                                 |

## The worker

A worker is a plain Node module that maps task names to handlers:

```ts [src/worker/index.ts]
import { readFileSync } from 'node:fs';

import { defineWorker } from '@tochii/cep/delegate/worker';

defineWorker({
    parse: async (payload, context) => {
        const { path } = payload as { path: string };
        context.report({ percent: 10, status: 'Reading…' });
        const text = readFileSync(path, 'utf8');
        context.report({ percent: 60, status: 'Parsing…' });
        return parseBigFile(text);
    },
});
```

Handlers may be async. Call `context.report(value)` to send progress back to
the panel. The process exits when the parent disconnects, or on these
`defineWorker(handlers, options)` options:

| Option             | Default     | Description                                  |
| ------------------ | ----------- | -------------------------------------------- |
| `exitOnDisconnect` | `true`      | Exit when the panel's IPC channel closes.    |
| `idleTimeoutMs`    | `0` (never) | Exit after this long with no task in flight. |
| `oneShot`          | `false`     | Exit after the first task.                   |

Build the worker as its own Node bundle (AeToOsb uses a second Vite config,
`vite.worker.config.ts`) and ship it inside `dist`.

## The panel side

```ts
import { createDelegator } from '@tochii/cep/delegate';

const delegator = createDelegator({
    script: workerPath, // the bundled worker, e.g. <extension>/worker/index.cjs
    execPath: nodeBinary, // see below
    idleTimeoutMs: 15_000, // let the process exit between bursts of work
    taskTimeoutMs: 30_000, // never let a silent worker hang the panel
    onError: error => console.warn('worker died', error),
});

const result = await delegator.run(
    'parse',
    { path },
    {
        onProgress: value => updateProgressBar(value),
    }
);
```

The delegator starts the worker on the first `run`, reuses it for later tasks
and kills it after `idleTimeoutMs`. It registers a
[teardown](/guide/runtime#lifecycle), so the process also dies with the panel.
`dispose()` kills it immediately and rejects pending tasks, and `running`
reports whether a process is alive.

Options for `createDelegator`:

| Option               | Default            | Description                                                  |
| -------------------- | ------------------ | ------------------------------------------------------------ |
| `script`             | required           | Path of the worker module.                                   |
| `execPath`           | `process.execPath` | The Node binary to fork.                                     |
| `args`, `cwd`, `env` |                    | Passed to the child process.                                 |
| `idleTimeoutMs`      | `30000`            | Kill the worker after this long idle (`0` = never).          |
| `taskTimeoutMs`      | `0` (none)         | Default per-task timeout. Override per run with `timeoutMs`. |
| `onError`            |                    | Called when the worker errors or exits unexpectedly.         |

## Finding a Node binary

CEP doesn't ship a standalone `node`. Inside a panel, `process.execPath` is
usually `CEPHtmlEngine` or the host application, and forking that hangs instead
of failing. Pass `execPath` only when it's a real Node binary, and keep an
in-process fallback:

```ts
import { getNodeRequire } from '@tochii/cep/runtime/node';

function nodeExecPath(): string | undefined {
    const proc = getNodeRequire()?.('process') as { execPath?: string } | undefined;
    const path = proc?.execPath ?? '';
    return /(^|[\\/])node(\.exe)?$/i.test(path) ? path : undefined;
}

export async function parse(path: string) {
    const execPath = nodeExecPath();
    if (!execPath) return parseInProcess(path); // fallback
    return getDelegator(execPath).run('parse', { path });
}
```

This is how AeToOsb runs its storyboard planning (`apps/cep/src/app/lib/delegate`
in [AeToOsb](https://github.com/tochiResources/AeToOsb)). It resolves to
`undefined` whenever delegation can't run, and the caller falls back to the
in-process implementation.
