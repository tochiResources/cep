/**
 * UTF-8 + base64 codecs (ES3-safe: no TextEncoder/atob, plain `number[]` bytes).
 */

const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

export function utf8Encode(text: string): number[] {
    const out: number[] = [];
    for (let i = 0; i < text.length; i++) {
        let code = text.charCodeAt(i);
        if (code < 0x80) {
            out.push(code);
        } else if (code < 0x800) {
            out.push(0xc0 | (code >> 6), 0x80 | (code & 0x3f));
        } else if (code >= 0xd800 && code <= 0xdbff && i + 1 < text.length) {
            const next = text.charCodeAt(i + 1);
            if (next >= 0xdc00 && next <= 0xdfff) {
                code = 0x10000 + ((code - 0xd800) << 10) + (next - 0xdc00);
                i++;
                out.push(
                    0xf0 | (code >> 18),
                    0x80 | ((code >> 12) & 0x3f),
                    0x80 | ((code >> 6) & 0x3f),
                    0x80 | (code & 0x3f)
                );
            } else {
                out.push(0xe0 | (code >> 12), 0x80 | ((code >> 6) & 0x3f), 0x80 | (code & 0x3f));
            }
        } else {
            out.push(0xe0 | (code >> 12), 0x80 | ((code >> 6) & 0x3f), 0x80 | (code & 0x3f));
        }
    }
    return out;
}

export function utf8Decode(bytes: readonly number[]): string {
    let out = '';
    let i = 0;
    while (i < bytes.length) {
        const b = bytes[i++] as number;
        if (b < 0x80) {
            out += String.fromCharCode(b);
        } else if (b < 0xe0) {
            out += String.fromCharCode(((b & 0x1f) << 6) | ((bytes[i++] as number) & 0x3f));
        } else if (b < 0xf0) {
            out += String.fromCharCode(
                ((b & 0x0f) << 12) |
                    (((bytes[i++] as number) & 0x3f) << 6) |
                    ((bytes[i++] as number) & 0x3f)
            );
        } else {
            const cp =
                ((b & 0x07) << 18) |
                (((bytes[i++] as number) & 0x3f) << 12) |
                (((bytes[i++] as number) & 0x3f) << 6) |
                ((bytes[i++] as number) & 0x3f);
            const offset = cp - 0x10000;
            out += String.fromCharCode(0xd800 + (offset >> 10), 0xdc00 + (offset & 0x3ff));
        }
    }
    return out;
}

export function base64Encode(bytes: readonly number[]): string {
    let out = '';
    for (let i = 0; i < bytes.length; i += 3) {
        const b0 = bytes[i] as number;
        const b1 = i + 1 < bytes.length ? (bytes[i + 1] as number) : 0;
        const b2 = i + 2 < bytes.length ? (bytes[i + 2] as number) : 0;
        out += B64.charAt(b0 >> 2);
        out += B64.charAt(((b0 & 0x03) << 4) | (b1 >> 4));
        out += i + 1 < bytes.length ? B64.charAt(((b1 & 0x0f) << 2) | (b2 >> 6)) : '=';
        out += i + 2 < bytes.length ? B64.charAt(b2 & 0x3f) : '=';
    }
    return out;
}

export function base64Decode(text: string): number[] {
    // NB: the `/` must be escaped — ExtendScript's old regex parser treats an
    // unescaped `/` inside a character class as the end of the literal.
    const clean = text.replace(/[^A-Za-z0-9+\/]/g, '');
    const out: number[] = [];
    for (let i = 0; i < clean.length; i += 4) {
        const c0 = B64.indexOf(clean.charAt(i));
        const c1 = i + 1 < clean.length ? B64.indexOf(clean.charAt(i + 1)) : -1;
        const c2 = i + 2 < clean.length ? B64.indexOf(clean.charAt(i + 2)) : -1;
        const c3 = i + 3 < clean.length ? B64.indexOf(clean.charAt(i + 3)) : -1;
        out.push(((c0 << 2) | (c1 >> 4)) & 0xff);
        if (c2 >= 0) out.push((((c1 & 0x0f) << 4) | (c2 >> 2)) & 0xff);
        if (c3 >= 0) out.push((((c2 & 0x03) << 6) | c3) & 0xff);
    }
    return out;
}
