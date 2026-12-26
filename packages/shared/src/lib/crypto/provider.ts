/**
 * Dependency-free, ES3-safe AEAD provider (`hmac-sha256-ctr`).
 *
 * HMAC-SHA256 is used as the PRF: the keystream is `HMAC(encKey, iv ‖ counter)`
 * and the tag is `HMAC(macKey, iv ‖ ciphertext)` (encrypt-then-MAC). This runs in
 * ExtendScript (no `node:crypto`) and matches the `node:crypto` provider exactly.
 */

import type { Bytes, CryptoProvider } from '../../types/crypto.js';
import { utf8Encode } from './bytes.js';
import { hmacSha256 } from './sha256.js';

const ENC_LABEL = utf8Encode('cep-enc');
const MAC_LABEL = utf8Encode('cep-mac');
const TAG_LENGTH = 32;

let ivCounter = 0;

function counterBlock(counter: number): number[] {
    return [
        (counter >>> 24) & 0xff,
        (counter >>> 16) & 0xff,
        (counter >>> 8) & 0xff,
        counter & 0xff,
    ];
}

function keystream(key: Bytes, iv: Bytes, length: number): Bytes {
    const out: Bytes = [];
    let counter = 0;
    while (out.length < length) {
        const block = hmacSha256(key, iv.concat(counterBlock(counter)));
        for (let i = 0; i < block.length; i++) out.push(block[i] as number);
        counter++;
    }
    out.length = length;
    return out;
}

function constantTimeEqual(a: Bytes, b: Bytes): boolean {
    if (a.length !== b.length) return false;
    let diff = 0;
    for (let i = 0; i < a.length; i++) diff |= (a[i] as number) ^ (b[i] as number);
    return diff === 0;
}

export function createJsCryptoProvider(): CryptoProvider {
    return {
        algorithm: 'hmac-sha256-ctr',

        randomIv() {
            ivCounter = (ivCounter + 1) >>> 0;
            const iv = counterBlock(ivCounter);
            for (let i = 0; i < 12; i++) iv.push(Math.floor(Math.random() * 256));
            return iv;
        },

        encrypt(key, iv, plaintext) {
            const encKey = hmacSha256(key, ENC_LABEL);
            const macKey = hmacSha256(key, MAC_LABEL);
            const stream = keystream(encKey, iv, plaintext.length);
            const ciphertext: Bytes = [];
            for (let i = 0; i < plaintext.length; i++) {
                ciphertext.push((plaintext[i] as number) ^ (stream[i] as number));
            }
            return ciphertext.concat(hmacSha256(macKey, iv.concat(ciphertext)));
        },

        decrypt(key, iv, sealed) {
            if (sealed.length < TAG_LENGTH) throw new Error('crypto: ciphertext too short');
            const ciphertext = sealed.slice(0, sealed.length - TAG_LENGTH);
            const tag = sealed.slice(sealed.length - TAG_LENGTH);
            const macKey = hmacSha256(key, MAC_LABEL);
            if (!constantTimeEqual(tag, hmacSha256(macKey, iv.concat(ciphertext)))) {
                throw new Error('crypto: authentication failed');
            }
            const encKey = hmacSha256(key, ENC_LABEL);
            const stream = keystream(encKey, iv, ciphertext.length);
            const plaintext: Bytes = [];
            for (let i = 0; i < ciphertext.length; i++) {
                plaintext.push((ciphertext[i] as number) ^ (stream[i] as number));
            }
            return plaintext;
        },
    };
}
