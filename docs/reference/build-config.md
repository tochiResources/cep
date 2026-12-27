# Build config

Every build option `defineCEP` (`@tochii/cep/config`) accepts. They're the
fields of the build `CepConfig` from `@tochii/cep/build/types`. Unset fields
fall back to `DEFAULT_CEP_CONFIG`. The option list is generated from the config
schema (`cepProjectSchema` in `@tochii/cep/build/schema`).

```ts [cep.config.ts]
import { defineCEP } from '@tochii/cep/config';

export default defineCEP({
    bundleId: 'com.example.myext',
    bundleName: 'MyExtension',
    packageJson: true,
    host: { name: 'AEFT', version: '12.0', csxsVersion: '5.0' },
    paths: { dist: 'dist', outRoot: 'release', nodeModules: 'node_modules' },
    jsxbin: 'off',
    zxp: { tsa: 'digicert', generateCert: true },
    modules: [],
    releaseAssets: [],
    panels: [/* … */],
    events: {/* … */},
});
```

For the build helpers alone, without panels and events, `defineCepConfig` from
`@tochii/cep/build/config` merges a partial `CepConfig` over the same defaults.

## JSON config

A `cep.config.json` takes the same options. Point its `$schema` at the JSON
Schema, for completion and checks in the editor:

```json [cep.config.json]
{
    "$schema": "https://cep.tochi.moe/cep.config.schema.json",
    "bundleId": "com.example.myext",
    "packageJson": true,
    "panels": []
}
```

The schema is published with the docs and matches the latest release. To pin
it to your installed version, use the copy in the package instead:
`./node_modules/@tochii/cep/schemas/cep.config.schema.json`.

`defineCEP` validates every config, `.ts` or `.json`, against the same schema
when it loads, and lists every invalid option.

## Options

<!--@include: ./parts/config-options.md-->

## Environment variables

| Variable                   | Used for                                                  |
| -------------------------- | --------------------------------------------------------- |
| `ZXP_CERT`, `ZXP_PASSWORD` | Signing certificate and password.                         |
| `ZXPSIGNCMD`               | A specific `ZXPSignCmd` binary.                           |
| `JSXBIN_BIN`               | The `jsxbin` compiler, for `jsxbin: 'copy' \| 'replace'`. |
