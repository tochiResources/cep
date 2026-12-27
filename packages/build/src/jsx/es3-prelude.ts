/**
 * ES3 runtime prelude for the ExtendScript bundle.
 *
 * After Effects' ExtendScript engine is ECMA-262 3rd edition plus a handful of
 * host extensions. esbuild can only target ES5, so the bundle is emitted as ES5
 * and this prelude is prepended to close the ES3 gaps in the standard library
 * (the modern array/string/object methods the ported modules rely on). It runs in
 * the ExtendScript global scope before the bundled IIFE.
 *
 * Keep this file dependency-free and syntax-ES3-safe: no `let`/`const`, no arrow
 * functions, no template literals. It is injected verbatim as the bundle banner.
 */
export const ES3_PRELUDE = `/* CEP ExtendScript bundle - ES3 prelude (generated; do not edit) */
(function (g) {
    function def(obj, name, value) {
        if (obj[name] === undefined) obj[name] = value;
    }

    /* Array iterators (ExtendScript lacks these). */
    def(Array.prototype, 'forEach', function (callback, thisArg) {
        for (var i = 0; i < this.length; i++) callback.call(thisArg, this[i], i, this);
    });
    def(Array.prototype, 'map', function (callback, thisArg) {
        var out = [];
        for (var i = 0; i < this.length; i++) out.push(callback.call(thisArg, this[i], i, this));
        return out;
    });
    def(Array.prototype, 'filter', function (callback, thisArg) {
        var out = [];
        for (var i = 0; i < this.length; i++)
            if (callback.call(thisArg, this[i], i, this)) out.push(this[i]);
        return out;
    });
    def(Array.prototype, 'some', function (callback, thisArg) {
        for (var i = 0; i < this.length; i++) if (callback.call(thisArg, this[i], i, this)) return true;
        return false;
    });
    def(Array.prototype, 'every', function (callback, thisArg) {
        for (var i = 0; i < this.length; i++) if (!callback.call(thisArg, this[i], i, this)) return false;
        return true;
    });
    def(Array.prototype, 'indexOf', function (target, from) {
        var start = from || 0;
        if (start < 0) start = this.length + start;
        for (var i = start; i < this.length; i++) if (this[i] === target) return i;
        return -1;
    });
    def(Array.prototype, 'lastIndexOf', function (target) {
        for (var i = this.length - 1; i >= 0; i--) if (this[i] === target) return i;
        return -1;
    });
    def(Array.prototype, 'includes', function (target) {
        return this.indexOf(target) !== -1;
    });
    def(Array.prototype, 'reduce', function (callback, initial) {
        var i = 0;
        var acc = initial;
        if (arguments.length < 2) {
            if (this.length === 0) throw new TypeError('Reduce of empty array with no initial value');
            acc = this[i++];
        }
        for (; i < this.length; i++) acc = callback(acc, this[i], i, this);
        return acc;
    });
    def(Array.prototype, 'reduceRight', function (callback, initial) {
        var i = this.length - 1;
        var acc = initial;
        if (arguments.length < 2) {
            if (this.length === 0) throw new TypeError('Reduce of empty array with no initial value');
            acc = this[i--];
        }
        for (; i >= 0; i--) acc = callback(acc, this[i], i, this);
        return acc;
    });

    /* String helpers. */
    def(String.prototype, 'trim', function () {
        return this.replace(/^\\s+|\\s+$/g, '');
    });
    def(String.prototype, 'includes', function (needle, from) {
        return this.indexOf(needle, from || 0) !== -1;
    });
    def(String.prototype, 'startsWith', function (needle) {
        return this.indexOf(needle) === 0;
    });
    def(String.prototype, 'endsWith', function (needle) {
        var i = this.length - needle.length;
        return i >= 0 && this.indexOf(needle, i) === i;
    });
    def(String.prototype, 'repeat', function (count) {
        var out = '';
        for (var i = 0; i < count; i++) out += this;
        return out;
    });

    /* Object helpers. */
    def(Object, 'create', function (proto, properties) {
        if (proto !== null && typeof proto !== 'object' && typeof proto !== 'function') {
            throw new TypeError('Object prototype may only be an Object or null');
        }
        function F() {}
        F.prototype = proto;
        var obj = new F();
        if (properties) {
            for (var key in properties) {
                if (!Object.prototype.hasOwnProperty.call(properties, key)) continue;
                var descriptor = properties[key];
                if (descriptor && typeof descriptor === 'object' && 'value' in descriptor) {
                    obj[key] = descriptor.value;
                }
            }
        }
        return obj;
    });
    /* Minimal descriptor helpers: Babel's class helpers (_createClass, _inherits)
     * call these at load. Data descriptors assign their value; accessors use
     * __defineGetter__/__defineSetter__ where the engine has them; the
     * writable/enumerable/configurable flags are ignored. */
    def(Object, 'defineProperty', function (obj, key, descriptor) {
        if (descriptor && typeof descriptor === 'object') {
            if ('value' in descriptor) {
                obj[key] = descriptor.value;
            } else {
                if (descriptor.get && obj.__defineGetter__) obj.__defineGetter__(key, descriptor.get);
                if (descriptor.set && obj.__defineSetter__) obj.__defineSetter__(key, descriptor.set);
            }
        }
        return obj;
    });
    def(Object, 'defineProperties', function (obj, properties) {
        for (var key in properties) {
            if (Object.prototype.hasOwnProperty.call(properties, key)) {
                Object.defineProperty(obj, key, properties[key]);
            }
        }
        return obj;
    });
    def(Object, 'getPrototypeOf', function (obj) {
        if (obj.__proto__ !== undefined) return obj.__proto__;
        return obj.constructor ? obj.constructor.prototype : null;
    });
    def(Object, 'setPrototypeOf', function (obj, proto) {
        obj.__proto__ = proto;
        return obj;
    });
    def(Object, 'keys', function (obj) {
        var out = [];
        for (var key in obj) if (Object.prototype.hasOwnProperty.call(obj, key)) out.push(key);
        return out;
    });
    def(Object, 'hasOwn', function (obj, key) {
        return Object.prototype.hasOwnProperty.call(obj, key);
    });
    def(Object, 'values', function (obj) {
        var out = [];
        for (var key in obj) if (Object.prototype.hasOwnProperty.call(obj, key)) out.push(obj[key]);
        return out;
    });
    def(Object, 'entries', function (obj) {
        var out = [];
        for (var key in obj) if (Object.prototype.hasOwnProperty.call(obj, key)) out.push([key, obj[key]]);
        return out;
    });
    def(Object, 'fromEntries', function (entries) {
        var out = {};
        for (var i = 0; i < entries.length; i++) out[entries[i][0]] = entries[i][1];
        return out;
    });
    def(Object, 'assign', function (target) {
        for (var i = 1; i < arguments.length; i++) {
            var source = arguments[i];
            if (!source) continue;
            for (var key in source) if (Object.prototype.hasOwnProperty.call(source, key)) target[key] = source[key];
        }
        return target;
    });

    /* Array search helpers. */
    def(Array.prototype, 'find', function (callback, thisArg) {
        for (var i = 0; i < this.length; i++) if (callback.call(thisArg, this[i], i, this)) return this[i];
        return undefined;
    });
    def(Array.prototype, 'findIndex', function (callback, thisArg) {
        for (var i = 0; i < this.length; i++) if (callback.call(thisArg, this[i], i, this)) return i;
        return -1;
    });
    def(Array.prototype, 'flat', function () {
        var out = [];
        for (var i = 0; i < this.length; i++) {
            if (this[i] instanceof Array) {
                for (var j = 0; j < this[i].length; j++) out.push(this[i][j]);
            } else out.push(this[i]);
        }
        return out;
    });
    def(Array, 'from', function (arrayLike) {
        var out = [];
        for (var i = 0; i < arrayLike.length; i++) out.push(arrayLike[i]);
        return out;
    });

    /* String padding. */
    def(String.prototype, 'padStart', function (targetLength, padString) {
        var pad = padString === undefined ? ' ' : String(padString);
        var out = String(this);
        while (out.length < targetLength) out = pad + out;
        return out.length > targetLength ? out.slice(out.length - targetLength) : out;
    });
    def(String.prototype, 'padEnd', function (targetLength, padString) {
        var pad = padString === undefined ? ' ' : String(padString);
        var out = String(this);
        while (out.length < targetLength) out = out + pad;
        return out.length > targetLength ? out.slice(0, targetLength) : out;
    });

    /* Number helpers. */
    def(Number, 'isFinite', function (value) {
        return typeof value === 'number' && isFinite(value);
    });
    def(Number, 'isInteger', function (value) {
        return typeof value === 'number' && isFinite(value) && Math.floor(value) === value;
    });
    def(Number, 'isNaN', function (value) {
        return typeof value === 'number' && isNaN(value);
    });

    /* Date / Function / Array helpers. */
    def(Date, 'now', function () {
        return new Date().getTime();
    });
    def(Function.prototype, 'bind', function (thisArg) {
        var target = this;
        var bound = Array.prototype.slice.call(arguments, 1);
        return function () {
            return target.apply(thisArg, bound.concat(Array.prototype.slice.call(arguments)));
        };
    });
    def(Array, 'isArray', function (value) {
        return Object.prototype.toString.call(value) === '[object Array]';
    });

    /* JSON (older ExtendScript builds ship without it). */
    if (g && typeof g.JSON === 'undefined') {
        g.JSON = (function () {
            function quote(string) {
                var escapable = /[\\\\\\"\\u0000-\\u001f\\u007f-\\u009f\\u00ad\\u0600-\\u0604\\u070f\\u17b4\\u17b5\\u200c-\\u200f\\u2028-\\u202f\\u2060-\\u206f\\ufeff\\ufff0-\\uffff]/g;
                var meta = { '\\b': '\\\\b', '\\t': '\\\\t', '\\n': '\\\\n', '\\f': '\\\\f', '\\r': '\\\\r', '"': '\\\\"', '\\\\': '\\\\\\\\' };
                escapable.lastIndex = 0;
                if (!escapable.test(string)) return '"' + string + '"';
                return '"' + string.replace(escapable, function (a) {
                    var c = meta[a];
                    return typeof c === 'string' ? c : '\\\\u' + ('0000' + a.charCodeAt(0).toString(16)).slice(-4);
                }) + '"';
            }
            function str(key, holder) {
                var value = holder[key];
                if (value && typeof value === 'object' && typeof value.toJSON === 'function') value = value.toJSON(key);
                switch (typeof value) {
                    case 'string': return quote(value);
                    case 'number': return isFinite(value) ? String(value) : 'null';
                    case 'boolean': return String(value);
                    case 'object':
                        if (!value) return 'null';
                        var partial = [];
                        if (value instanceof Array) {
                            for (var i = 0; i < value.length; i++) partial[i] = str(i, value) || 'null';
                            return '[' + partial.join(',') + ']';
                        }
                        for (var k in value) if (Object.prototype.hasOwnProperty.call(value, k)) {
                            var v = str(k, value);
                            if (v) partial.push(quote(k) + ':' + v);
                        }
                        return '{' + partial.join(',') + '}';
                }
                return 'null';
            }
            return {
                stringify: function (value) {
                    return str('', { '': value });
                },
                parse: function (text) {
                    if (text === '') return undefined;
                    if (text === 'null') return null;
                    if (/^[\\]\\{\\}\\s]*$/.test(text)) return text;
                    /* jshint evil:true */
                    return eval('(' + text + ')');
                },
            };
        })();
    }
})(
    /* Resolve the real global object. In ExtendScript the top-level "this" is the
     * implicit global function, not the global namespace, so polyfills must be
     * attached to $.global (or the engine global) rather than "this". */
    typeof $ !== 'undefined' && $.global ? $.global : Function('return this')()
);
`;

export const ES3_PRELUDE_LINES = ES3_PRELUDE.split('\n').length;
