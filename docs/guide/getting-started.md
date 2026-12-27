# Getting started

A CEP extension has two halves that run in different engines, plus a build that
glues them together. `@tochii/cep` covers all three:

| Part      | Runs in                                        | Import from                                                             |
| --------- | ---------------------------------------------- | ----------------------------------------------------------------------- |
| **Host**  | After Effects' ExtendScript engine (ES3)       | `@tochii/cep/host`, `@tochii/cep/sdk`                                   |
| **Panel** | The CEP Chromium renderer (with optional Node) | `@tochii/cep/panel`, `@tochii/cep/csinterface`, `@tochii/cep/runtime/*` |
| **Build** | Node, at build time                            | `@tochii/cep/build/*`, `@tochii/cep/config` and the `cep-*` CLIs        |

The panel can't call After Effects directly. It evaluates a script in the host
through `evalScript`, and the host answers with JSON. `@tochii/cep` turns that
into a [typed bridge](/guide/bridge).

## Requirements

- Node `^22.18.0` or `>=24.11.0` for the build.
- After Effects CC 2014 (CEP 5) or later. The defaults target that floor:
  host version `12.0`, CSXS `5.0` and Chromium 37 for the panel bundle.

## Scaffold a project

The quickest start is the scaffolder:

::: code-group

```sh [npm]
npm create @tochii/cep@latest my-extension
cd my-extension
npm install
npm run build
```

```sh [yarn]
yarn create @tochii/cep my-extension
cd my-extension
yarn
yarn build
```

```sh [pnpm]
pnpm create @tochii/cep my-extension
cd my-extension
pnpm install
pnpm build
```

```sh [bun]
bun create @tochii/cep my-extension
cd my-extension
bun install
bun run build
```

:::

This gives you a panel, an ExtendScript host, an invisible headless host and a
build that produces `release/<name>/<bundleId>.zip` and `.zxp`. See
[Scaffolding a project](/guide/scaffolding) for the options and
[Project structure](/guide/project-structure) for what's inside.

## Add it to an existing project

::: code-group

```sh [npm]
npm install @tochii/cep
```

```sh [yarn]
yarn add @tochii/cep
```

```sh [pnpm]
pnpm add @tochii/cep
```

```sh [bun]
bun add @tochii/cep
```

:::

### 1. Describe the extension

```ts [cep.config.ts]
import { defineCEP } from '@tochii/cep/config';

export default defineCEP({
    bundleId: 'com.example.myextension',
    bundleName: 'MyExtension',
    // Read `bundleVersion` (and a prerelease `tag`) from package.json.
    packageJson: true,
    paths: { dist: 'dist', outRoot: 'release' },
    panels: [
        {
            id: 'panel',
            title: 'MyExtension',
            type: 'Modeless',
            main: './index.html',
            script: './bin/index.jsx',
            size: { width: 320, height: 420 },
        },
    ],
});
```

See [Extension config](/guide/config) for every option.

### 2. Write the host

```ts [src/sdk/entry.ts]
import { install, register } from '@tochii/cep/host';

register<{ name?: string }>('hello.greet', payload => ({
    message: 'Hello, ' + (payload && payload.name ? payload.name : 'world') + '!',
}));

install();
```

This file is bundled to `dist/bin/index.jsx`, the panel's `ScriptPath`. Keep it
ES3-friendly: the bundler lowers syntax, but it can't add missing globals such
as `Set` or `Map`.

### 3. Call it from the panel

```ts [src/main.ts]
import { evalScriptPromise, isCepAvailable } from '@tochii/cep/csinterface';
import { createPanelClient } from '@tochii/cep/panel';

const client = createPanelClient({ evalScript: evalScriptPromise });

if (isCepAvailable()) {
    const { message } = await client.call<{ message: string }>('hello.greet', {
        name: 'After Effects',
    });
    console.log(message);
}
```

### 4. Build

```json [package.json]
{
    "scripts": {
        "build": "vite build && cep-jsx --entry index=src/sdk/entry.ts && cep-manifest dist/CSXS/manifest.xml && cep-package"
    }
}
```

`vite build` writes the panel to `dist/`. `cep-jsx` bundles the host to
`dist/bin/index.jsx`, and `cep-manifest` writes `dist/CSXS/manifest.xml` from
`cep.config.ts`. `cep-package` then produces the release folder, `.zip` and
`.zxp`. [Build & package](/guide/build) covers each step and the programmatic
API.

To load it in After Effects while you work, see
[Development workflow](/guide/development).
