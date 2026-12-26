import { existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { describe, expect, it, vi } from 'vitest';

import {
    DEFAULT_CERT_PASSWORD,
    DEFAULT_TSA_URL,
    generateSelfSignedCert,
    resolveTsaUrl,
    resolveZxpSignCmd,
    signZxpFile,
    zxpSignCmdName,
} from '../src/package/index.js';

function fakeSigner(): { signCmd: string; dir: string } {
    const dir = mkdtempSync(join(tmpdir(), 'cep-zxp-'));
    const signCmd = join(dir, 'ZXPSignCmd.exe');
    writeFileSync(signCmd, 'stub');
    return { signCmd, dir };
}

describe('TSA resolution', () => {
    it('maps shorthands to URLs and passes custom URLs through', () => {
        expect(resolveTsaUrl(undefined)).toBe(DEFAULT_TSA_URL);
        expect(resolveTsaUrl('digicert')).toBe(DEFAULT_TSA_URL);
        expect(resolveTsaUrl('apple')).toContain('apple.com');
        expect(resolveTsaUrl('http://tsa.example')).toBe('http://tsa.example');
        expect(resolveTsaUrl(false)).toBe(false);
    });
});

describe('signer resolution', () => {
    it('resolves an explicit signer and the platform binary name', () => {
        const { signCmd, dir } = fakeSigner();
        try {
            expect(resolveZxpSignCmd(signCmd)).toBe(signCmd);
            expect(zxpSignCmdName()).toMatch(/ZXPSignCmd/);
        } finally {
            rmSync(dir, { recursive: true, force: true });
        }
    });

    it('resolves the bundled signer by default', () => {
        const previous = process.env.ZXPSIGNCMD;
        delete process.env.ZXPSIGNCMD;
        try {
            const resolved = resolveZxpSignCmd();
            expect(resolved).toMatch(/ZXPSignCmd/);
            expect(existsSync(resolved as string)).toBe(true);
        } finally {
            if (previous !== undefined) process.env.ZXPSIGNCMD = previous;
        }
    });

    it('returns undefined when nothing is configured and bundling is disabled', () => {
        const previous = process.env.ZXPSIGNCMD;
        delete process.env.ZXPSIGNCMD;
        try {
            expect(resolveZxpSignCmd(undefined, undefined, false)).toBeUndefined();
        } finally {
            if (previous !== undefined) process.env.ZXPSIGNCMD = previous;
        }
    });
});

describe('signZxpFile', () => {
    it('reports no-signer when no signer is available', () => {
        const result = signZxpFile({ source: 'src', target: 'out.zxp', bundled: false });
        expect(result.signed).toBe(false);
        expect(result.reason).toBe('no-signer');
    });

    it('reports no-cert when a signer exists but no cert is given', () => {
        const { signCmd, dir } = fakeSigner();
        try {
            const result = signZxpFile({
                source: 'src',
                target: join(dir, 'out.zxp'),
                signCmd,
                cert: undefined,
                generateCert: false,
            });
            expect(result.signed).toBe(false);
            expect(result.reason).toBe('no-cert');
        } finally {
            rmSync(dir, { recursive: true, force: true });
        }
    });

    it('signs with a TSA', () => {
        const { signCmd, dir } = fakeSigner();
        const exec = vi.fn();
        try {
            const result = signZxpFile({
                source: 'src',
                target: join(dir, 'out.zxp'),
                signCmd,
                cert: 'cert.p12',
                password: 'pw',
                exec,
            });
            expect(result.signed).toBe(true);
            expect(result.tsa).toBe(DEFAULT_TSA_URL);
            const args = exec.mock.calls[0]![1] as string[];
            expect(args).toContain('-sign');
            expect(args).toContain('-tsa');
        } finally {
            rmSync(dir, { recursive: true, force: true });
        }
    });

    it('retries without a TSA when allowed', () => {
        const { signCmd, dir } = fakeSigner();
        const exec = vi
            .fn()
            .mockImplementationOnce(() => {
                throw new Error('tsa unreachable');
            })
            .mockImplementationOnce(() => {});
        try {
            const result = signZxpFile({
                source: 'src',
                target: join(dir, 'out.zxp'),
                signCmd,
                cert: 'cert.p12',
                allowSkipTsa: true,
                exec,
            });
            expect(result.signed).toBe(true);
            expect(result.tsa).toBe(false);
            expect(exec).toHaveBeenCalledTimes(2);
            expect(exec.mock.calls[1]![1] as string[]).not.toContain('-tsa');
        } finally {
            rmSync(dir, { recursive: true, force: true });
        }
    });

    it('fails when the TSA is unreachable and skipping is not allowed', () => {
        const { signCmd, dir } = fakeSigner();
        const exec = vi.fn(() => {
            throw new Error('tsa unreachable');
        });
        try {
            const result = signZxpFile({
                source: 'src',
                target: join(dir, 'out.zxp'),
                signCmd,
                cert: 'cert.p12',
                exec,
            });
            expect(result.signed).toBe(false);
            expect(result.reason).toBe('error');
            expect(result.error).toContain('tsa unreachable');
        } finally {
            rmSync(dir, { recursive: true, force: true });
        }
    });

    it('generates a self-signed cert when requested', () => {
        const { signCmd, dir } = fakeSigner();
        const exec = vi.fn();
        try {
            const result = signZxpFile({
                source: 'src',
                target: join(dir, 'out.zxp'),
                signCmd,
                generateCert: true,
                exec,
            });
            expect(result.signed).toBe(true);
            expect(result.generatedCert).toBe(true);
            expect(exec.mock.calls[0]![1] as string[]).toContain('-selfSignedCert');
        } finally {
            rmSync(dir, { recursive: true, force: true });
        }
    });

    it('uses a default password for a generated cert when none is given', () => {
        const { signCmd, dir } = fakeSigner();
        const exec = vi.fn();
        try {
            const result = signZxpFile({
                source: 'src',
                target: join(dir, 'out.zxp'),
                signCmd,
                generateCert: true,
                exec,
            });
            expect(result.signed).toBe(true);
            const genArgs = exec.mock.calls[0]![1] as string[];
            expect(genArgs).toContain('-selfSignedCert');
            expect(genArgs).toContain(DEFAULT_CERT_PASSWORD);
        } finally {
            rmSync(dir, { recursive: true, force: true });
        }
    });
});

describe('generateSelfSignedCert', () => {
    it('passes the cert details to the signer', () => {
        const exec = vi.fn();
        generateSelfSignedCert({
            signCmd: 'ZXPSignCmd',
            cert: 'out.p12',
            password: 'pw',
            details: { country: 'GB', organization: 'Tochi', name: 'CepExtension' },
            exec,
        });
        const args = exec.mock.calls[0]![1] as string[];
        // `-selfSignedCert <country> <province> <org> <name> <password> <out>`.
        // The province defaults to the country code when omitted.
        expect(args).toEqual([
            '-selfSignedCert',
            'GB',
            'GB',
            'Tochi',
            'CepExtension',
            'pw',
            'out.p12',
        ]);
    });

    it('uses an explicit province when given', () => {
        const exec = vi.fn();
        generateSelfSignedCert({
            signCmd: 'ZXPSignCmd',
            cert: 'out.p12',
            password: 'pw',
            details: {
                country: 'GB',
                province: 'England',
                organization: 'Tochi',
                name: 'CepExtension',
            },
            exec,
        });
        const args = exec.mock.calls[0]![1] as string[];
        expect(args[1]).toBe('GB');
        expect(args[2]).toBe('England');
    });
});
