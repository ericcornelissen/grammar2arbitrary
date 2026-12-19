// SPDX-License-Identifier: Apache-2.0

import * as assert from "node:assert/strict";
import { suite, test } from "node:test";

import { Not } from "../src/constraints.js";
import {
  Apply,
  External,
  OneOf,
  Optional,
  Parameter,
  Range,
  Repeat,
  Sequence,
  Terminal,
} from "../src/terms.js";

import { ohm2arbitrary } from "../src/ohm.js";

suite("parseConstraint", () => {
  suite("valid", () => {
    const testdata = {
      "basic grammar": {
        input: `
          TestGrammar {
            Basic = "foo" | "bar"
          }
        `,
        want: new Map([
          ["Basic", new OneOf([new Terminal("foo"), new Terminal("bar")])],
        ]),
      },
      "multiple rules": {
        input: `
          TestGrammar {
            Base = Foobar
            Foobar = "foo" | "bar"
          }
        `,
        want: new Map([
          ["Base", new Apply("Foobar")],
          ["Foobar", new OneOf([new Terminal("foo"), new Terminal("bar")])],
        ]),
      },
      "complex rules": {
        input: `
          TestGrammar {
            Complex = Foo "-" Bar
            Foo = "foo"
            Bar = "bar" | "baz"
          }
        `,
        want: new Map([
          [
            "Complex",
            new Sequence([
              new Apply("Foo"),
              new Terminal("-"),
              new Apply("Bar"),
            ]),
          ],
          ["Foo", new Terminal("foo")],
          ["Bar", new OneOf([new Terminal("bar"), new Terminal("baz")])],
        ]),
      },
      "rule with optional": {
        input: `
          TestGrammar {
            Opt = "foo" "bar"?
          }
        `,
        want: new Map([
          [
            "Opt",
            new Sequence([
              new Terminal("foo"),
              new Optional(new Terminal("bar")),
            ]),
          ],
        ]),
      },
      "rule with range": {
        input: `
          TestGrammar {
            LowerHex = "0".."9"
                     | "a".."f"
          }
        `,
        want: new Map([
          [
            "LowerHex",
            new OneOf([
              new Range("0".charCodeAt(0), "9".charCodeAt(0)),
              new Range("a".charCodeAt(0), "f".charCodeAt(0)),
            ]),
          ],
        ]),
      },
      "rule with repeat, 0-or-more": {
        input: `
          TestGrammar {
            Repeat = "foo" "bar"*
          }
        `,
        want: new Map([
          [
            "Repeat",
            new Sequence([
              new Terminal("foo"),
              new Repeat(new Terminal("bar"), { min: 0 }),
            ]),
          ],
        ]),
      },
      "rule with repeat, 1-or-more": {
        input: `
          TestGrammar {
            Repeat = "foo" "bar"+
          }
        `,
        want: new Map([
          [
            "Repeat",
            new Sequence([
              new Terminal("foo"),
              new Repeat(new Terminal("bar"), { min: 1 }),
            ]),
          ],
        ]),
      },
      "parameterized rule": {
        input: `
          ParameterizedExample {
            Parameterized<p> = "foo" p
            Use = Parameterized<"bar">
          }
        `,
        want: new Map([
          [
            "Parameterized",
            new Sequence([new Terminal("foo"), new Parameter(0)]),
          ],
          ["Use", new Apply("Parameterized", [new Terminal("bar")])],
        ]),
      },
      "parameterized rule 1": {
        input: `
          ParameterizedExample {
            Repeat<x> = x x
            Use = Repeat<"foobar">
          }
        `,
        want: new Map([
          ["Repeat", new Sequence([new Parameter(0), new Parameter(0)])],
          ["Use", new Apply("Repeat", [new Terminal("foobar")])],
        ]),
      },
      "parameterized rule 2": {
        input: `
          ParameterizedExample {
            Join<x, y> = x y
            Use = Join<"foo", "bar">
          }
        `,
        want: new Map([
          ["Join", new Sequence([new Parameter(0), new Parameter(1)])],
          [
            "Use",
            new Apply("Join", [new Terminal("foo"), new Terminal("bar")]),
          ],
        ]),
      },
      "with a simple constaint": {
        input: `
          TestGrammar {
            Constrained (NOT "foo")
              = "foo" | "bar"
          }
        `,
        want: new Map([
          [
            "Constrained",
            new OneOf([
              new Terminal("foo"),
              new Terminal("bar"),
            ]).withConstraint(new Not(["foo"])),
          ],
        ]),
      },
      "with a complex constaint": {
        input: `
          TestGrammar {
            Constrained (NOT "foo", "baz")
              = "foo" | "bar"
          }
        `,
        want: new Map([
          [
            "Constrained",
            new OneOf([
              new Terminal("foo"),
              new Terminal("bar"),
            ]).withConstraint(new Not(["foo", "baz"])),
          ],
        ]),
      },
      "with a constaint, spacing": {
        input: `
          TestGrammar {
            Constrained (NOT "foo","baz")
              = "foo" | "bar"
          }
        `,
        want: new Map([
          [
            "Constrained",
            new OneOf([
              new Terminal("foo"),
              new Terminal("bar"),
            ]).withConstraint(new Not(["foo", "baz"])),
          ],
        ]),
      },
      "with a unrelated rule comment": {
        input: `
          TestGrammar {
            NotConstrained (Lorem ipsum dolor sit amet)
              = "foo" | "bar"
          }
        `,
        want: new Map([
          [
            "NotConstrained",
            new OneOf([new Terminal("foo"), new Terminal("bar")]),
          ],
        ]),
      },
      "external rule": {
        input: `
          TestGrammar {
            external =
          }
        `,
        want: new Map([["external", new External(58)]]),
      },
    };

    for (const [name, testcase] of Object.entries(testdata)) {
      test(name, () => {
        const { input, want } = testcase;

        const got = ohm2arbitrary(input);
        assert.ok(
          got.keys().every((key) => got.get(key).equals(want.get(key))),
        );
        assert.ok(
          want.keys().every((key) => got.get(key).equals(want.get(key))),
        );
      });
    }
  });

  suite("invalid", () => {
    const testdata = {
      "negative lookahead": {
        want: /^Error: generating a negative lookahead \(~\) is not supported$/,
        input: `
            TestGrammar {
              NegativeLookahead = ~ "n/a"
            }
          `,
      },
      "negative range": {
        want: /^Error: Cannot range from 'z' to 'a'$/,
        input: `
            TestGrammar {
              NegativeRange = "z".."a"
            }
          `,
      },
      // "parameterized rule": {
      //   input: `
      //     TestGrammar {
      //       Repeat<x> = x x
      //     }
      //   `,
      //   want: /^Error: generating parameterized rules \(ruleName<arg>\) is not supported$/,
      // },
      "invalid constaint, incomplete NOT list": {
        input: `
            TestGrammar {
              Constrained (NOT "incomplete)
                = "foo" | "bar"
            }
          `,
        want: /^Error: invalid 'NOT "a", "b", ...' modifier: 'NOT "incomplete'$/,
      },
      "invalid constaint, invalid NOT list": {
        input: `
            TestGrammar {
              Constrained (NOT "foo "bar)
                = "foo" | "bar"
            }
          `,
        want: /^Error: invalid 'NOT "a", "b", ...' modifier: 'NOT "foo "bar'$/,
      },
    };

    for (const [name, testcase] of Object.entries(testdata)) {
      test(name, () => {
        const { input, want } = testcase;

        assert.throws(() => {
          ohm2arbitrary(input);
        }, want);
      });
    }
  });
});
