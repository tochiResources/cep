#!/usr/bin/env node
import { resolve } from 'node:path';
import { parseArgs } from 'node:util';

import { CONFIG_FILES, findConfigFile } from '../gen/config-files.js';
import { resolveCepConfig } from '../project/load.js';
import type { JsxbinMode } from '../types/jsxbin.js';
import type { ZxpSigningOptions, ZxpTsa } from '../types/zxp.js';
import { packageExtension } from './package.js';

/**
 * CLI: package a built CEP extension (unpacked dir + zip + zxp).
 *
 * Resolves `cep.config.*` from the root automatically for the bundle id/name,
 * paths, version and signing; any explicit flag wins.
 *
 * `cep-package [-d dist] [-o ../../extensions] [-n CepExtension] [-i com.example.cep] \
 *   [-p ./package.json] [-s|--suffix-version] [-j|--jsxbin off|copy|replace] \
 *   [--zxp-sign-cmd <path>] [--zxp-cert <p12>] [--zxp-password <pw>] \
 *   [--zxp-tsa digicert|apple|<url>] [--allow-skip-tsa] [--generate-cert]`
 */
async function main(): Promise<void> {
    const { values } = parseArgs({
        args: process.argv.slice(2),
        options: {
            dist: { type: 'string', short: 'd' },
            out: { type: 'string', short: 'o' },
            name: { type: 'string', short: 'n' },
            id: { type: 'string', short: 'i' },
            version: { type: 'string', short: 'v' },
            tag: { type: 'string', short: 't' },
            package: { type: 'string', short: 'p' },
            'suffix-version': { type: 'boolean', short: 's' },
            jsxbin: { type: 'string', short: 'j' },
            'zxp-sign-cmd': { type: 'string' },
            'zxp-cert': { type: 'string' },
            'zxp-password': { type: 'string' },
            'zxp-tsa': { type: 'string' },
            'allow-skip-tsa': { type: 'boolean', default: false },
            'generate-cert': { type: 'boolean', default: false },
            cep: { type: 'boolean', default: false },
            'cep-dir': { type: 'string' },
        },
        allowPositionals: false,
    });

    const root = resolve(process.cwd());
    const project = findConfigFile(root, CONFIG_FILES.project)
        ? await resolveCepConfig(root)
        : undefined;

    const zxp: ZxpSigningOptions = { ...project?.zxp };
    if (values['zxp-sign-cmd']) zxp.signCmd = values['zxp-sign-cmd'];
    if (values['zxp-cert']) zxp.cert = values['zxp-cert'];
    if (values['zxp-password']) zxp.password = values['zxp-password'];
    if (values['zxp-tsa']) zxp.tsa = values['zxp-tsa'] as ZxpTsa;
    if (values['allow-skip-tsa']) zxp.allowSkipTsa = true;
    if (values['generate-cert']) zxp.generateCert = true;

    const result = packageExtension({
        distDir: values.dist ?? project?.paths.dist ?? 'dist',
        outRoot: values.out ?? project?.paths.outRoot,
        bundleName: values.name ?? project?.bundleName ?? 'CepExtension',
        bundleId: values.id ?? project?.bundleId ?? 'com.example.cep',
        version: values.version ?? project?.bundleVersion ?? '0.0.0',
        tag: values.tag ?? project?.tag,
        suffixVersion: values['suffix-version'] ?? project?.suffixVersion,
        jsxbin: { mode: (values.jsxbin as JsxbinMode) ?? project?.jsxbin ?? 'off' },
        zxp,
        cepInstall: values.cep,
        cepExtensionsDir: values['cep-dir'],
    });

    console.log(`package: ${result.releaseName}`);
    console.log(`package: dir  ${result.releaseDir}`);
    console.log(`package: zip  ${result.zipPath}`);
    const zxpState = result.signed ? 'signed' : `unsigned — ${result.signing.reason ?? 'unknown'}`;
    console.log(`package: zxp  ${result.zxpPath} (${zxpState})`);
    if (!result.signed && result.signing.reason === 'no-cert') {
        console.log(
            'package:      set `zxp.cert` (or ZXP_CERT) to sign, or `zxp.generateCert: true` for a self-signed cert'
        );
    }
    if (!result.signed && result.signing.reason === 'error' && result.signing.error) {
        console.log(`package:      signing error: ${result.signing.error.split('\n')[0]}`);
    }
    if (result.cepPath) {
        console.log(`package: cep  ${result.cepPath}`);
    }
    if (result.jsxbin.mode !== 'off') {
        const state = result.jsxbin.skipped ? 'skipped (no compiler)' : 'compiled';
        console.log(`package: jsxbin ${result.jsxbin.mode} — ${state}`);
    }
}

main().catch(error => {
    console.error(error);
    process.exitCode = 1;
});
