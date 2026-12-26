import vm from "node:vm";

import { transformSync } from "@babel/core";
import { describe, expect, it } from "vitest";

import { parenthesizeNestedConditionals } from "../src/jsx/babel-plugin-es3.js";
import { ES3_PRELUDE } from "../src/jsx/es3-prelude.js";
import { lintEs3Source } from "../src/jsx/lint.js";

/** Run the prelude in a fresh realm with the given natives removed, then run `code`. */
function runWithout(remove: string[], code: string): unknown {
  const context = vm.createContext({});
  vm.runInContext(remove.map((name) => `delete ${name};`).join("\n"), context);
  vm.runInContext(ES3_PRELUDE, context);
  return vm.runInContext(code, context);
}

describe("es3 prelude · JSON2 + ponyfills", () => {
  it("provides the standard-library shims the bundle promises", () => {
    const result = runWithout(
      [
        "Array.prototype.map",
        "Array.prototype.filter",
        "Array.prototype.indexOf",
        "Array.prototype.includes",
        "String.prototype.trim",
        "Object.keys",
        "Object.assign",
        "Object.hasOwn",
        "Object.create",
        "Date.now",
        "Function.prototype.bind",
        "Array.isArray",
        "JSON",
      ],
      `({
                map: [1,2,3].map(function(x){return x*2;}).join(','),
                filter: [1,2,3].filter(function(x){return x>1;}).join(','),
                includes: [1,2,3].includes(2),
                keys: Object.keys({a:1}).join(','),
                assign: Object.assign({a:1},{b:2}).b,
                hasOwn: Object.hasOwn({a:1},'a'),
                created: Object.create({a:1}).a,
                createdWithProps: Object.create({}, {b:{value:2}}).b,
                now: typeof Date.now(),
                bound: (function(){return this.x;}).bind({x:5})(),
                isArray: Array.isArray([1]) && !Array.isArray('x'),
                json: JSON.stringify({a:[1,2]}),
                parsed: JSON.parse('{"a":[1,2]}').a[1],
                trim: '  hi  '.trim()
            })`,
    );
    expect(result).toEqual({
      map: "2,4,6",
      filter: "2,3",
      includes: true,
      keys: "a",
      assign: 2,
      hasOwn: true,
      created: 1,
      createdWithProps: 2,
      now: "number",
      bound: 5,
      isArray: true,
      json: '{"a":[1,2]}',
      parsed: 2,
      trim: "hi",
    });
  });

  it("attaches JSON to the real global even when top-level `this` is not the global", () => {
    // ExtendScript runs top-level code in an implicit global function, so the
    // prelude's `this` is that function — not the global namespace. The JSON
    // polyfill must still land on the engine global.
    const context = vm.createContext({});
    vm.runInContext("delete JSON;", context);
    vm.runInContext(`(function () { ${ES3_PRELUDE} }).call(function () {});`, context);
    expect(vm.runInContext("typeof JSON", context)).toBe("object");
    expect(vm.runInContext("JSON.stringify({ a: [1, 2] })", context)).toBe('{"a":[1,2]}');
    expect(vm.runInContext("JSON.parse('{\"a\":[1,2]}').a[1]", context)).toBe(2);
  });

  it("no longer flags the polyfilled Array helpers", () => {
    expect(lintEs3Source("Array.isArray(x); Array.from(x);", "x.ts")).toEqual([]);
  });

  it("no longer flags the polyfilled Object.create helper", () => {
    expect(lintEs3Source("Object.create(Object.prototype);", "x.ts")).toEqual([]);
  });

  it("still flags genuinely unavailable APIs", () => {
    expect(lintEs3Source("Object.getOwnPropertyNames(x);", "x.ts").length).toBe(1);
  });
});

describe("es3 · nested conditionals", () => {
  function paren(src: string): string {
    const out = transformSync(src, {
      plugins: [parenthesizeNestedConditionals],
      configFile: false,
      babelrc: false,
      sourceType: "script",
      compact: false,
    });
    return out?.code ?? "";
  }

  it("parenthesizes the alternate of a nested conditional", () => {
    // ExtendScript parses `a ? b : c ? d : e` left-associatively, so the
    // grouping must be made explicit.
    expect(paren("var x = a ? 1 : b ? 2 : 3;")).toBe("var x = a ? 1 : (b ? 2 : 3);");
  });

  it("parenthesizes deeply nested conditionals", () => {
    expect(paren("var x = a ? 1 : b ? 2 : c ? 3 : 4;")).toBe(
      "var x = a ? 1 : (b ? 2 : (c ? 3 : 4));",
    );
  });

  it("leaves non-nested conditionals untouched", () => {
    expect(paren("var x = a ? 1 : 2;")).toBe("var x = a ? 1 : 2;");
    expect(paren("var x = [a ? 1 : 2, b ? 3 : 4];")).toBe("var x = [a ? 1 : 2, b ? 3 : 4];");
  });
});
