# Scaffolding a project

The scaffolder is published as
[`@tochii/create-cep`](https://www.npmjs.com/package/@tochii/create-cep). Its bin
is `create-cep`, so every package manager's `create` shorthand works:

::: code-group

```sh [npm]
npm create @tochii/cep@latest           # interactive
npm create @tochii/cep@latest my-ext    # into ./my-ext
```

```sh [yarn]
yarn create @tochii/cep                 # interactive
yarn create @tochii/cep my-ext          # into ./my-ext
```

```sh [pnpm]
pnpm create @tochii/cep                 # interactive
pnpm create @tochii/cep my-ext          # into ./my-ext
```

```sh [bun]
bun create @tochii/cep                  # interactive
bun create @tochii/cep my-ext           # into ./my-ext
```

:::

npm turns `create @tochii/cep` into the `@tochii/create-cep` package (see the
[npm-init docs](https://docs.npmjs.com/cli/v11/commands/npm-init#description)).
It is a separate package, so installing `@tochii/cep` doesn't pull the
scaffolder and its templates into your project.

## Prompts

The CLI uses [`@clack/prompts`](https://github.com/bombshell-dev/clack) and asks
for:

1. **Template**: the template to scaffold (currently `default`).
2. **Project directory**: where to write the files.
3. **Extension bundle id**: defaults to `com.example.<name>`.

Everything can be passed on the command line instead:

::: code-group

```sh [npm]
npm create @tochii/cep@latest my-ext -- \
  --template default \
  --bundle-id com.acme.myext \
  --yes
```

```sh [yarn]
yarn create @tochii/cep my-ext \
  --template default \
  --bundle-id com.acme.myext \
  --yes
```

```sh [pnpm]
pnpm create @tochii/cep my-ext \
  --template default \
  --bundle-id com.acme.myext \
  --yes
```

```sh [bun]
bun create @tochii/cep my-ext \
  --template default \
  --bundle-id com.acme.myext \
  --yes
```

:::

| Flag                    | Description                                     |
| ----------------------- | ----------------------------------------------- |
| `-t, --template <name>` | Template to use (skips the prompt).             |
| `--bundle-id <id>`      | Extension bundle id.                            |
| `-y, --yes`             | Accept all defaults (no prompts).               |
| `--no-install`          | Skip the install step in the "next steps" hint. |
| `-h, --help`            | Show help.                                      |

With npm, flags go after `--`. Yarn, pnpm and Bun pass them through directly.

## What it does

1. Copies the chosen template into the target directory. Build output
   (`dist`, `release`, `node_modules`) and generated types are skipped.
2. Fills in the `{{name}}`, `{{bundleId}}`, `{{description}}` and `{{version}}`
   placeholders in every text file.
3. Renames the scaffolded `package.json` to your project name.
4. Restores the template's `.gitignore`. npm never ships `.gitignore` files, so
   templates carry them as `_gitignore`.

Then:

::: code-group

```sh [npm]
cd my-ext
npm install
npm run build
```

```sh [yarn]
cd my-ext
yarn
yarn build
```

```sh [pnpm]
cd my-ext
pnpm install
pnpm build
```

```sh [bun]
cd my-ext
bun install
bun run build
```

:::

## The `default` template

A panel, an ExtendScript host and an invisible headless host, wired together:

- `cep.config.ts` declares a `Modeless` panel and a `Custom` host panel, plus
  one custom event (`panel.ready`). Version and tag come from `package.json`.
- `src/main.ts` applies the CEP patches, installs file logging and the
  teardown handler, then calls `hello.greet` on the host.
- `src/sdk/entry.ts` and `src/sdk/headless.ts` are the two ExtendScript entries.
- `scripts/build.ts` builds through the [programmatic API](/guide/build#programmatic)
  (`buildJsx` then `buildExtension`), and `--cep` also installs the result
  into your CEP `extensions` folder.

The template's scripts:

| Script        | What it runs                                                          |
| ------------- | --------------------------------------------------------------------- |
| `dev`         | `vite`: the panel UI in a browser, with HMR.                          |
| `types`       | `cep-config types`: regenerate `cep.types.gen.ts` / `cep.types.d.ts`. |
| `build`       | Types, `vite build`, then `scripts/build.ts`.                         |
| `install:cep` | The same build, installed into the local CEP `extensions` folder.     |
| `typecheck`   | `tsc --noEmit`.                                                       |
