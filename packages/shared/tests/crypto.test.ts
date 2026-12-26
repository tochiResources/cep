import { createHash, createHmac, randomBytes } from 'node:crypto';

import { describe, expect, it } from 'vitest';

import {
    base64Decode,
    base64Encode,
    createJsCryptoProvider,
    decodeKey,
    hmacSha256,
    isCryptoEnvelope,
    open,
    seal,
    sha256,
    utf8Decode,
    utf8Encode,
} from '../src/lib/crypto/index.js';
import { createNodeCryptoProvider } from '../src/lib/crypto/node.js';

const KEY = base64Encode(Array.from(randomBytes(32)));
const js = createJsCryptoProvider();
const node = createNodeCryptoProvider();

describe('crypto · bytes', () => {
    it('round-trips utf8 + base64', () => {
        const text = 'héllo — 世界 🎬';
        expect(utf8Decode(utf8Encode(text))).toBe(text);
        const bytes = [0, 1, 2, 250, 255, 128, 64];
        expect(base64Decode(base64Encode(bytes))).toEqual(bytes);
    });
});

describe('crypto · sha256 / hmac-sha256', () => {
    it('matches node:crypto', () => {
        const message = utf8Encode('the quick brown fox jumps over the lazy dog');
        expect(base64Encode(sha256(message))).toBe(
            createHash('sha256').update(Buffer.from(message)).digest('base64')
        );
        expect(base64Encode(hmacSha256(utf8Encode('key'), message))).toBe(
            createHmac('sha256', 'key').update(Buffer.from(message)).digest('base64')
        );
    });
});

describe('crypto · AEAD interop', () => {
    it('seals/opens between the JS and node providers', () => {
        const plaintext = JSON.stringify({ hello: 'world', n: 42, text: '世界' });

        const fromJs = seal(js, KEY, plaintext);
        expect(isCryptoEnvelope(fromJs)).toBe(true);
        expect(open(node, KEY, fromJs)).toBe(plaintext);

        const fromNode = seal(node, KEY, plaintext);
        expect(open(js, KEY, fromNode)).toBe(plaintext);
    });

    it('rejects tampered ciphertext (both providers)', () => {
        const envelope = seal(js, KEY, 'secret');
        const data = base64Decode(envelope.data);
        data[0] = ((data[0] ?? 0) ^ 0x01) & 0xff;
        const tampered = { ...envelope, data: base64Encode(data) };

        expect(() => open(js, KEY, tampered)).toThrow(/authentication/);
        expect(() => open(node, KEY, tampered)).toThrow(/authentication/);
    });

    it('rejects the wrong key', () => {
        const otherKey = base64Encode(Array.from(randomBytes(32)));
        expect(() => open(js, otherKey, seal(js, KEY, 'x'))).toThrow(/authentication/);
    });

    it('validates the key length', () => {
        expect(() => decodeKey(base64Encode([1, 2, 3]))).toThrow(/32-byte/);
    });
});
