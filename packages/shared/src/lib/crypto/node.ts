/**
 * `node:crypto` transport provider (subpath `@tochii/cep/crypto/node`).
 *
 * Byte-for-byte identical to the ES3 provider (`hmac-sha256-ctr`), so the panel
 * can use it while the JSX side uses the bundled pure-JS implementation.
 */

import { createHmac, randomBytes } from 'node:crypto';

import type { Bytes, CryptoProvider } from '../../types/crypto.js';

const ENC_LABEL = Buffer.from('cep-enc');
const MAC_LABEL = Buffer.from('cep-mac');
const TAG_LENGTH = 32;

function hmac(key: Buffer, data: Buffer): Buffer {
    return createHmac('sha256', key).update(data).digest();
}

function counterBlock(counter: number): Buffer {
    return Buffer.from([
        (counter >>> 24) & 0xff,
        (counter >>> 16) & 0xff,
        (counter >>> 8) & 0xff,
        counter & 0xff,
    ]);
}

function keystream(key: Buffer, iv: Buffer, length: number): Buffer {
    const out = Buffer.alloc(length);
    let counter = 0;
    let offset = 0;
    while (offset < length) {
        const block = hmac(key, Buffer.concat([iv, counterBlock(counter)]));
        block.copy(out, offset);
        offset += block.length;
        counter++;
    }
    return out;
}

export function createNodeCryptoProvider(): CryptoProvider {
    return {
        algorithm: 'hmac-sha256-ctr',

        randomIv() {
            return Array.from(randomBytes(16));
        },

        encrypt(key, iv, plaintext) {
            const keyBuf = Buffer.from(key);
            const ivBuf = Buffer.from(iv);
            const stream = keystream(hmac(keyBuf, ENC_LABEL), ivBuf, plaintext.length);
            const ciphertext = Buffer.alloc(plaintext.length);
            for (let i = 0; i < plaintext.length; i++) {
                ciphertext[i] = (plaintext[i] as number) ^ (stream[i] as number);
            }
            const tag = hmac(hmac(keyBuf, MAC_LABEL), Buffer.concat([ivBuf, ciphertext]));
            return Array.from(Buffer.concat([ciphertext, tag]));
        },

        decrypt(key, iv, sealed) {
            const keyBuf = Buffer.from(key);
            const ivBuf = Buffer.from(iv);
            const buffer = Buffer.from(sealed);
            if (buffer.length < TAG_LENGTH) throw new Error('crypto: ciphertext too short');

            const ciphertext = buffer.subarray(0, buffer.length - TAG_LENGTH);
            const tag = buffer.subarray(buffer.length - TAG_LENGTH);
            const expected = hmac(hmac(keyBuf, MAC_LABEL), Buffer.concat([ivBuf, ciphertext]));
            if (!tag.equals(expected)) throw new Error('crypto: authentication failed');

            const stream = keystream(hmac(keyBuf, ENC_LABEL), ivBuf, ciphertext.length);
            const plaintext = Buffer.alloc(ciphertext.length);
            for (let i = 0; i < ciphertext.length; i++) {
                plaintext[i] = (ciphertext[i] as number) ^ (stream[i] as number);
            }
            return Array.from(plaintext);
        },
    };
}

/** Decode a base64 32-byte key into bytes. */
export function decodeKeyBytes(keyBase64: string): Bytes {
    return Array.from(Buffer.from(keyBase64, 'base64'));
}
