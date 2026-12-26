# Scaffolding a project

The scaffolder is published as `@tochii/create-cep` (its bin is `create-cep`),
so npm's `create` shorthand works:

```sh
npm create @tochii/cep@latest            # interactive
npm create @tochii/cep@latest my-ext     # named directory
yarn create @tochii/cep my-ext
pnpm create @tochii/cep my-ext
```

npm maps `create @tochii/cep` to the `@tochii/create-cep` package (see the
[npm-init docs](https://docs.npmjs.com/cli/v11/commands/npm-init#description)).

## Prompts

The CLI uses [`@clack/prompts`](https://github.com/bombshell-dev/clack) and asks
for:

1. **Template** — the template to scaffold (e.g. `default`).
2. **Project directory** — where to write the files.
3. **Extension bundle id** — defaults to `com.example.<name>`.

Everything can be supplied non-interactively:

```sh
npm create @tochii/cep@latest my-ext -- \
  --template default \
  --bundle-id com.acme.myext \
  --yes
```

| Flag                    | Description                         |
| ----------------------- | ----------------------------------- |
| `-t, --template <name>` | Template to use (skips the prompt). |
| `--bundle-id <id>`      | Extension bundle id.                |
| `-y, --yes`             | Accept all defaults (no prompts).   |
| `--no-install`          | Only change the "next steps" hint.  |
| `-h, --help`            | Show help.                          |

## What it does

1. Copies the chosen template into the target directory.
2. Replaces `{{name}}`, `{{bundleId}}`, `{{description}}` and `{{version}}`
   placeholders in every text file.
3. Renames the scaffolded `package.json` to your project name.

Then:

```sh
cd my-ext
yarn
yarn build
```
