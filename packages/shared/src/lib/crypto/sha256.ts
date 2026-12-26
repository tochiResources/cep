/**
 * SHA-256 + HMAC-SHA256 (ES3-safe, plain `number[]` bytes).
 *
 * The transport AEAD uses HMAC-SHA256 as its PRF; ExtendScript has no crypto, so
 * this dependency-free implementation is bundled for the JSX side and verified
 * against `node:crypto` in the tests.
 */

const K = [
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
];

const H0 = [
    0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19,
];

function rotr(value: number, bits: number): number {
    return (value >>> bits) | (value << (32 - bits));
}

export function sha256(message: readonly number[]): number[] {
    const length = message.length;
    const padded = message.slice();
    padded.push(0x80);
    while (padded.length % 64 !== 56) padded.push(0);

    const bitLength = length * 8;
    const hi = Math.floor(bitLength / 0x100000000);
    const lo = bitLength >>> 0;
    padded.push(
        (hi >>> 24) & 0xff,
        (hi >>> 16) & 0xff,
        (hi >>> 8) & 0xff,
        hi & 0xff,
        (lo >>> 24) & 0xff,
        (lo >>> 16) & 0xff,
        (lo >>> 8) & 0xff,
        lo & 0xff
    );

    const h = H0.slice();
    const w = new Array<number>(64);

    for (let offset = 0; offset < padded.length; offset += 64) {
        for (let i = 0; i < 16; i++) {
            w[i] =
                (((padded[offset + 4 * i] as number) << 24) |
                    ((padded[offset + 4 * i + 1] as number) << 16) |
                    ((padded[offset + 4 * i + 2] as number) << 8) |
                    (padded[offset + 4 * i + 3] as number)) >>>
                0;
        }
        for (let i = 16; i < 64; i++) {
            const s0 =
                rotr(w[i - 15] as number, 7) ^
                rotr(w[i - 15] as number, 18) ^
                ((w[i - 15] as number) >>> 3);
            const s1 =
                rotr(w[i - 2] as number, 17) ^
                rotr(w[i - 2] as number, 19) ^
                ((w[i - 2] as number) >>> 10);
            w[i] = ((w[i - 16] as number) + s0 + (w[i - 7] as number) + s1) >>> 0;
        }

        let a = h[0] as number;
        let b = h[1] as number;
        let c = h[2] as number;
        let d = h[3] as number;
        let e = h[4] as number;
        let f = h[5] as number;
        let g = h[6] as number;
        let hh = h[7] as number;

        for (let i = 0; i < 64; i++) {
            const s1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
            const ch = (e & f) ^ (~e & g);
            const temp1 = (hh + s1 + ch + (K[i] as number) + (w[i] as number)) >>> 0;
            const s0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
            const maj = (a & b) ^ (a & c) ^ (b & c);
            const temp2 = (s0 + maj) >>> 0;

            hh = g;
            g = f;
            f = e;
            e = (d + temp1) >>> 0;
            d = c;
            c = b;
            b = a;
            a = (temp1 + temp2) >>> 0;
        }

        h[0] = ((h[0] as number) + a) >>> 0;
        h[1] = ((h[1] as number) + b) >>> 0;
        h[2] = ((h[2] as number) + c) >>> 0;
        h[3] = ((h[3] as number) + d) >>> 0;
        h[4] = ((h[4] as number) + e) >>> 0;
        h[5] = ((h[5] as number) + f) >>> 0;
        h[6] = ((h[6] as number) + g) >>> 0;
        h[7] = ((h[7] as number) + hh) >>> 0;
    }

    const out: number[] = [];
    for (let i = 0; i < 8; i++) {
        const word = h[i] as number;
        out.push((word >>> 24) & 0xff, (word >>> 16) & 0xff, (word >>> 8) & 0xff, word & 0xff);
    }
    return out;
}

export function hmacSha256(key: readonly number[], message: readonly number[]): number[] {
    const k = key.length > 64 ? sha256(key) : key.slice();
    while (k.length < 64) k.push(0);

    // `byte` is a reserved word in ExtendScript — use `b`.
    const inner = k.map(b => b ^ 0x36).concat(message);
    const outer = k.map(b => b ^ 0x5c).concat(sha256(inner));
    return sha256(outer);
}
