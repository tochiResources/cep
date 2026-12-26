/**
 * Transport encryption (ES3-safe core).
 *
 * Exposes the default `hmac-sha256-ctr` AEAD provider plus envelope seal/open
 * helpers. The `node:crypto` provider lives in `./node.js` (subpath
 * `@tochii/cep/crypto/node`) so it never enters the panel/JSX bundles.
 */

export type { Bytes, CryptoConfig, CryptoEnvelope, CryptoProvider } from '../../types/crypto.js';
export { base64Decode, base64Encode, utf8Decode, utf8Encode } from './bytes.js';
export {
    decodeKey,
    isCryptoEnvelope,
    open,
    openString,
    resolveProvider,
    seal,
    sealString,
} from './envelope.js';
export { createJsCryptoProvider } from './provider.js';
export { hmacSha256, sha256 } from './sha256.js';
