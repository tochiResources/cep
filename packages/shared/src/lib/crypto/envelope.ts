/**
 * Crypto envelope helpers: seal/open strings with a pre-shared key.
 */

import type { CryptoConfig, CryptoEnvelope, CryptoProvider } from '../../types/crypto.js';
import { base64Decode, base64Encode, utf8Decode, utf8Encode } from './bytes.js';
import { createJsCryptoProvider } from './provider.js';

/** Decode + validate a base64 32-byte pre-shared key. */
export function decodeKey(keyBase64: string): number[] {
    const key = base64Decode(keyBase64);
    if (key.length !== 32) {
        throw new Error('crypto: key must be a base64-encoded 32-byte value');
    }
    return key;
}

/** The provider from a config (defaults to the ES3 provider). */
export function resolveProvider(config?: CryptoConfig): CryptoProvider | undefined {
    if (!config) return undefined;
    return config.provider ?? createJsCryptoProvider();
}

/** Encrypt UTF-8 plaintext into an envelope. */
export function seal(
    provider: CryptoProvider,
    keyBase64: string,
    plaintext: string
): CryptoEnvelope {
    const iv = provider.randomIv();
    const sealed = provider.encrypt(decodeKey(keyBase64), iv, utf8Encode(plaintext));
    return { v: 1, alg: provider.algorithm, iv: base64Encode(iv), data: base64Encode(sealed) };
}

/** Decrypt an envelope back to UTF-8 plaintext. Throws on tamper. */
export function open(
    provider: CryptoProvider,
    keyBase64: string,
    envelope: CryptoEnvelope
): string {
    const plaintext = provider.decrypt(
        decodeKey(keyBase64),
        base64Decode(envelope.iv),
        base64Decode(envelope.data)
    );
    return utf8Decode(plaintext);
}

export function isCryptoEnvelope(value: unknown): value is CryptoEnvelope {
    if (!value || typeof value !== 'object') return false;
    const candidate = value as Record<string, unknown>;
    return (
        candidate.v === 1 &&
        typeof candidate.alg === 'string' &&
        typeof candidate.iv === 'string' &&
        typeof candidate.data === 'string'
    );
}

/** Seal a string when a config is present, else return it unchanged. */
export function sealString(config: CryptoConfig | undefined, plaintext: string): string {
    const provider = resolveProvider(config);
    if (!provider || !config) return plaintext;
    return JSON.stringify(seal(provider, config.key, plaintext));
}

/**
 * Return the plaintext JSON string for a possibly-encrypted string. When a config
 * is present and the value is an envelope, it is opened; otherwise the input is
 * returned unchanged.
 */
export function openString(config: CryptoConfig | undefined, raw: string): string {
    let value: unknown;
    try {
        value = JSON.parse(raw);
    } catch {
        return raw;
    }
    const provider = resolveProvider(config);
    if (provider && config && isCryptoEnvelope(value)) {
        return open(provider, config.key, value);
    }
    return raw;
}
