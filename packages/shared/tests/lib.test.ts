import { describe, expect, it } from 'vitest';

import {
    arrayIncludes,
    clampMax,
    clampMinMax,
    getTimeOrDate,
    isAbsolutePath,
    milliseconds,
    removeDuplicates,
    replaceAll,
    replaceBackslash,
    rgbColor,
    round,
    toProjectRelative,
} from '../src/lib/index.js';

describe('cep lib · strings', () => {
    it('rounds to a precision', () => {
        expect(round(1.2345, 2)).toBe(1.23);
        expect(milliseconds(1.5)).toBe(1500);
    });

    it('clamps', () => {
        expect(clampMinMax(15, 0, 10)).toBe(10);
        expect(clampMinMax(-3, 0, 10)).toBe(0);
        expect(clampMax(42, 10)).toBe(10);
        expect(clampMax(4, 10)).toBe(4);
    });

    it('replaces literals and backslashes', () => {
        expect(replaceAll('a.b.c', '.', '-')).toBe('a-b-c');
        expect(replaceAll('a$b', '$', 'x')).toBe('axb');
        expect(replaceBackslash('a\\b\\c')).toBe('a/b/c');
    });

    it('converts AE colors to hex', () => {
        expect(rgbColor([1, 0, 0])).toBe('#ff0000');
        expect(rgbColor([0, 0, 1])).toBe('#0000ff');
        expect(rgbColor([0.2, 0.4, 0.6])).toBe('#336699');
    });

    it('formats dates and times (decode-safe)', () => {
        const date = new Date(2026, 0, 2, 3, 4, 5);
        expect(getTimeOrDate(date, false, false)).toBe('2026/01/02');
        expect(getTimeOrDate(date, false, true)).toBe('2026-01-02');
        expect(getTimeOrDate(date, true, false)).toBe('03:04:05');
        expect(getTimeOrDate(date, true, true)).toBe('03.04.05');
    });
});

describe('cep lib · collections', () => {
    it('finds and de-duplicates', () => {
        expect(arrayIncludes([1, 2, 3], 2)).toBe(true);
        expect(arrayIncludes([1, 2, 3], 9)).toBe(false);
        expect(removeDuplicates([1, 1, 2, 3, 2])).toEqual([1, 2, 3]);
    });
});

describe('cep lib · paths', () => {
    it('detects absolute paths', () => {
        expect(isAbsolutePath('/tmp/a')).toBe(true);
        expect(isAbsolutePath('C:\\a')).toBe(true);
        expect(isAbsolutePath('a/b')).toBe(false);
    });

    it('makes a path project-relative', () => {
        expect(toProjectRelative('/root', '/root/sub/file.txt')).toBe('sub/file.txt');
        expect(toProjectRelative('/root', '/elsewhere/file.txt')).toBe('file.txt');
        expect(toProjectRelative('/root', 'already/relative.txt')).toBe('already/relative.txt');
    });
});
