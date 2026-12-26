/**
 * Transport-encryption types.
 *
 * A pre-shared 32-byte key (base64) drives an authenticated-encryption envelope
 * used by every transport: the JSX↔panel CSEvent push channel, webhooks
 * and the sync WebSocket. The default provider is a dependency-free, ES3-safe
 * implementation (`hmac-sha256-ctr`); Node consumers can swap in a `node:crypto`
 * provider (identical output, hardware-accelerated).
 *
 * Construction (encrypt-then-MAC over HMAC-SHA256 as a PRF):
 * - `encKey = HMAC(psk, "cep-enc")`, `macKey = HMAC(psk, "cep-mac")`
 * - keystream `KS_i = HMAC(encKey, iv ‖ uint32_be(i))`; `C = P ⊕ KS`
 * - `tag = HMAC(macKey, iv ‖ C)`
 */

/** A sealed message: base64 IV + base64 ciphertext with the tag appended. */
export interface CryptoEnvelope {
    /** Envelope format version. */
    v: 1;
    /** Algorithm id, e.g. `hmac-sha256-ctr`. */
    alg: string;
    /** base64 16-byte IV. */
    iv: string;
    /** base64 ciphertext with the 32-byte tag appended. */
    data: string;
}

/** Byte arrays are plain `number[]` (0–255) so the provider runs in ES3 too. */
export type Bytes = number[];

/** Symmetric AEAD provider. */
export interface CryptoProvider {
    /** Algorithm id written into the envelope. */
    readonly algorithm: string;
    /** A fresh random IV (16 bytes). */
    randomIv(): Bytes;
    /** Encrypt; returns ciphertext with the authentication tag appended. */
    encrypt(key: Bytes, iv: Bytes, plaintext: Bytes): Bytes;
    /** Decrypt; throws when authentication fails. */
    decrypt(key: Bytes, iv: Bytes, sealed: Bytes): Bytes;
}

/** A pre-shared key + optional provider (defaults to the ES3 provider). */
export interface CryptoConfig {
    /** base64-encoded 32-byte key. */
    key: string;
    provider?: CryptoProvider;
}
