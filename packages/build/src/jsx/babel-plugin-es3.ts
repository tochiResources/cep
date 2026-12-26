import { type PluginObject, types as t } from "@babel/core";

/**
 * ES3 hardening plugin for the ExtendScript bundle.
 *
 * `@babel/preset-env` already downlevels most syntax, but this plugin makes the
 * ES3-critical rewrites explicit and independent of the preset:
 * - every `let`/`const` declaration becomes `var`;
 * - the `"use strict"` directive is removed (ExtendScript is ES3; strict-mode
 *   `this`/assignment semantics are not guaranteed by the engine).
 *
 * See `build/lint-es3.ts` for the companion guardrail that flags runtime APIs the
 * ES3 prelude does not polyfill.
 */
export function es3Plugin(): PluginObject {
  return {
    name: "cep-es3",
    visitor: {
      Program(path) {
        const directives = path.node.directives;
        if (directives && directives.length > 0) {
          path.node.directives = directives.filter(
            (directive) => directive.value.value !== "use strict",
          );
        }
      },
      VariableDeclaration(path) {
        if (path.node.kind !== "var") {
          path.node.kind = "var";
        }
      },
    },
  };
}

/**
 * Parenthesize nested conditional expressions.
 *
 * ExtendScript parses the conditional operator **left-associatively**, so
 * `a ? b : c ? d : e` becomes `(a ? b : c) ? d : e` — not the intended
 * `a ? b : (c ? d : e)`. Explicit parentheses around the inner conditional force
 * the correct grouping. This must run on the *final* bundle (after esbuild
 * re-prints it), since the printer drops redundant parentheses.
 */
export function parenthesizeNestedConditionals(): PluginObject {
  return {
    name: "cep-es3-parenthesize-conditionals",
    visitor: {
      ConditionalExpression(path) {
        const parent = path.parent as t.Node;
        if (
          parent.type === "ConditionalExpression" &&
          ((parent as t.ConditionalExpression).consequent === path.node ||
            (parent as t.ConditionalExpression).alternate === path.node)
        ) {
          path.replaceWith(t.parenthesizedExpression(path.node));
        }
      },
    },
  };
}
