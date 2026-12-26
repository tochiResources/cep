/**
 * String + number helpers ported from `bin/scripts/functions.jsx`.
 *
 * Pure and host-free so they can be unit-tested directly.
 */

/** Escape a string for safe use inside a `RegExp`. */
export function escapeRegExp(value: string): string {
    return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** Replace every occurrence of `find` in `str` (literal, not regex). */
export function replaceAll(str: string, find: string, replace: string): string {
    return str.replace(new RegExp(escapeRegExp(find), 'g'), replace);
}

/** Replace every backslash with a forward slash. */
export function replaceBackslash(str: string): string {
    return str.replace(/\\/g, '/');
}

/** Round `value` to `precision` decimals. */
export function round(value: number, precision: number): number {
    const multiplier = Math.pow(10, precision || 0);
    return Math.round(value * multiplier) / multiplier;
}

/** Seconds → whole milliseconds. */
export function milliseconds(num: number): number {
    return round(num * 1000, 0);
}

/** Clamp `number` to `[min, max]`. */
export function clampMinMax(number: number, min: number, max: number): number {
    return Math.min(Math.max(number, min), max);
}

/** Clamp `number` to at most `max`. */
export function clampMax(number: number, max: number): number {
    if (number > max) return max;
    return number;
}

/** One channel (0–255) → two-digit hex. */
export function componentToHex(c: number): string {
    const hex = c.toString(16);
    return hex.length === 1 ? '0' + hex : hex;
}

/** `r`, `g`, `b` (0–255) → `#rrggbb`. */
export function rgbToHex(r: number, g: number, b: number): string {
    return '#' + componentToHex(r) + componentToHex(g) + componentToHex(b);
}

/** AE 0–1 float color array → `#rrggbb`. */
export function rgbColor(color: number[]): string {
    let r = 255 * color[0];
    let g = 255 * color[1];
    let b = 255 * color[2];
    if (r === Number.POSITIVE_INFINITY) r = 0;
    if (g === Number.POSITIVE_INFINITY) g = 0;
    if (b === Number.POSITIVE_INFINITY) b = 0;
    return rgbToHex(round(r, 1), round(g, 1), round(b, 1));
}

/**
 * Format the current time or date. `getTime` selects time-of-day; `decode`
 * switches the separators to filesystem-safe ones (used in folder names).
 */
export function getTimeOrDate(date: Date, getTime: boolean, decode: boolean): string {
    const dateSeparator = decode ? '-' : '/';
    const timeSeparator = decode ? '.' : ':';

    if (!getTime) {
        let day: string | number = date.getDate();
        let month: string | number = date.getMonth() + 1;
        let year: string | number = '20' + (date.getFullYear() % 100);

        if (day.toString().length === 1) day = '0' + day;
        else if (day.toString().length < 1) day = '00';
        if (month.toString().length === 1) month = '0' + month;
        else if (month.toString().length < 1) month = '00';
        if (year.toString().length === 1) year = '0' + year;
        else if (year.toString().length < 1) year = '00';

        return year + dateSeparator + month + dateSeparator + day;
    }

    let hours: string = date.getHours().toString();
    let minutes: string = date.getMinutes().toString();
    let seconds: string = date.getSeconds().toString();

    if (hours.length === 1) hours = '0' + hours;
    else if (hours.length < 1) hours = '00';
    if (minutes.length === 1) minutes = '0' + minutes;
    else if (minutes.length < 1) minutes = '00';
    if (seconds.length === 1) seconds = '0' + seconds;
    else if (seconds.length < 1) seconds = '00';

    return hours + timeSeparator + minutes + timeSeparator + seconds;
}

/** `PC` or `MAC`, from `$.os`. */
export function osCheck(os: string): 'PC' | 'MAC' {
    return os.indexOf('Windows') !== -1 ? 'PC' : 'MAC';
}

/** Parse a numeric string to a number, or `null` when empty/invalid. */
export function toNumberOrNull(value: string): number | null {
    if (value === '' || value === null || value === undefined) return null;
    const parsed = parseFloat(value);
    return isNaN(parsed) ? null : parsed;
}
