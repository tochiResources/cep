# Build & package

The build toolkit ships inside `@tochii/cep`: the `cep-*` bins and the typed
helpers under `@tochii/cep/build/*`. A typical `build` script chains them:

```json
{
    "scripts": {
        "build": "vite build && cep-jsx --outdir dist/bin --entry index=src/sdk/entry.ts --entry headless=src/sdk/headless.ts && cep-manifest dist/CSXS/manifest.xml --package ./package.json && cep-package --dist dist --out release --id com.example.myext"
    }
}
```

## Steps

1. **`vite build`** — builds the panel HTML/JS with the CEP CSS pipeline
   (`cepCss` from `@tochii/cep/build/css`).
2. **`cep-jsx`** — bundles each ExtendScript entry to ES3:
   `--entry <name>=<path>` (repeatable), `--outdir dist/bin`, `--watch`.
3. **`cep-manifest`** — writes `CSXS/manifest.xml` (panel + host extensions).
4. **`cep-package`** — copies `dist` to a release folder and produces `.zip`
   and `.zxp` (signed when a signer is configured). `--cep` also installs into
   the local Adobe CEP `extensions` folder.

## Programmatic

Prefer typed helpers over shell strings:

```ts
import { buildExtension } from '@tochii/cep/build/config';
import { buildJsx } from '@tochii/cep/build/jsx';

await buildJsx({ entryPoints: { index: 'src/sdk/entry.ts' }, outdir: 'dist/bin' });
buildExtension({ bundleId: 'com.example.myext' }, { cepInstall: true });
```

## JSXBIN

Set `jsxbin: 'copy'` (or `'replace'`) in `cep.config.ts` to obfuscate the shipped
ExtendScript. The readable `.jsx` stays in `dist` for development.

## ZXP signing

CEP refuses to install an unsigned `.zxp`, so `cep-package` signs it when it can.
Configure signing in `cep.config.ts`:

```ts
zxp: {
    tsa: 'digicert',
    // A real cert (falls back to ZXP_CERT / ZXP_PASSWORD):
    cert: 'cert.p12',
    password: process.env.ZXP_PASSWORD,
    // …or generate a self-signed cert once (reused on later builds):
    // generateCert: true,
    // certDetails: { organization: 'MyOrg', name: 'MyExtension' },
}
```

Precedence: `zxp.cert`/`zxp.password` → `ZXP_CERT`/`ZXP_PASSWORD` → a generated
self-signed cert (`generateCert: true`, password defaulted to
`DEFAULT_CERT_PASSWORD`). Without a cert and without `generateCert`, the `.zxp`
is an unsigned copy of the `.zip` and the CLI reports `unsigned — no-cert`.
`ZXPSignCmd` is bundled with `@tochii/cep`, so no separate install is
needed.

## ES3 lint

`cep-lint-es3` (or `lintEs3Source`) flags ES3-unsafe syntax and forbidden
globals in the host files, so you catch problems before After Effects does.
