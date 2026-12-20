// SPDX-License-Identifier: Apache-2.0

import * as assert from "node:assert/strict";
import { suite, test } from "node:test";

import * as fc from "fast-check";

import * as arbitrary from "./helpers/arbitrary.js";

import { Not } from "../src/constraints.js";
import { optimize } from "../src/optimize.js";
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

suite("optimize", () => {
  const testdata = {
    /* Apply */
    "Apply without constraint": {
      rules: new Map([
        ["Foo", new Apply("Bar")],
        ["Bar", new Terminal("baz")],
      ]),
      want: new Map([
        ["Foo", new Apply("Bar")],
        ["Bar", new Terminal("baz")],
      ]),
    },
    "Apply with constraint": {
      rules: new Map([
        ["Foo", new Apply("Bar").withConstraint(new Not(["baz"]))],
        ["Bar", new Terminal("baz")],
      ]),
      want: new Map([
        ["Foo", new Apply("Bar").withConstraint(new Not(["baz"]))],
        ["Bar", new Terminal("baz")],
      ]),
    },
    "Apply with flattening": {
      rules: new Map([
        ["Foo", new Apply("Bar")],
        ["Bar", new Apply("Baz")],
        ["Baz", new Terminal("foobar")],
      ]),
      want: new Map([
        ["Foo", new Apply("Baz")],
        ["Bar", new Apply("Baz")],
        ["Baz", new Terminal("foobar")],
      ]),
    },

    /* External */
    "External without constraint": {
      rules: new Map([["Answer", new External(42)]]),
      want: new Map([["Answer", new External(42)]]),
    },
    "External with constraint": {
      rules: new Map([
        ["Six", new External(7).withConstraint(new Not(["foobar"]))],
      ]),
      want: new Map([
        ["Six", new External(7).withConstraint(new Not(["foobar"]))],
      ]),
    },

    /* OneOf */
    "OneOf without constraint": {
      rules: new Map([
        ["Foo", new OneOf([new Apply("Bar"), new Apply("Baz")])],
        ["Bar", new Terminal("bar")],
        ["Baz", new Terminal("baz")],
      ]),
      want: new Map([
        ["Foo", new OneOf([new Apply("Bar"), new Apply("Baz")])],
        ["Bar", new Terminal("bar")],
        ["Baz", new Terminal("baz")],
      ]),
    },
    "OneOf with constraint": {
      rules: new Map([
        [
          "Foo",
          new OneOf([new Apply("Bar"), new Apply("Baz")]).withConstraint(
            new Not(["foobar"]),
          ),
        ],
        ["Bar", new Terminal("bar")],
        ["Baz", new Terminal("baz")],
      ]),
      want: new Map([
        [
          "Foo",
          new OneOf([new Apply("Bar"), new Apply("Baz")]).withConstraint(
            new Not(["foobar"]),
          ),
        ],
        ["Bar", new Terminal("bar")],
        ["Baz", new Terminal("baz")],
      ]),
    },
    "OneOf with an optimizable child": {
      rules: new Map([
        [
          "Foo",
          new OneOf([
            new Apply("Bar"),
            new Sequence([new Terminal("foo"), new Terminal("bar")]),
          ]),
        ],
        ["Bar", new Terminal("bar")],
      ]),
      want: new Map([
        ["Foo", new OneOf([new Apply("Bar"), new Terminal("foobar")])],
        ["Bar", new Terminal("bar")],
      ]),
    },
    "OneOf with multiple optimizable children": {
      rules: new Map([
        [
          "Foo",
          new OneOf([
            new Sequence([new Terminal("foo"), new Terminal("bar")]),
            new Sequence([new Terminal("Hello "), new Terminal("world!")]),
          ]),
        ],
      ]),
      want: new Map([
        [
          "Foo",
          new OneOf([new Terminal("foobar"), new Terminal("Hello world!")]),
        ],
      ]),
    },
    "OneOf one-or-more pattern (As = A | A As)": {
      rules: new Map([
        [
          "Digits",
          new OneOf([
            new Apply("Digit"),
            new Sequence([new Apply("Digit"), new Apply("Digits")]),
          ]),
        ],
        ["Digit", new Range(48, 57)],
      ]),
      want: new Map([
        ["Digits", new Repeat(new Apply("Digit"), { min: 1 })],
        ["Digit", new Range(48, 57)],
      ]),
    },

    /* Optional */
    "Optional without constraint": {
      rules: new Map([["Foo", new Optional(new Terminal("bar"))]]),
      want: new Map([["Foo", new Optional(new Terminal("bar"))]]),
    },
    "Optional with constraint": {
      rules: new Map([
        [
          "Foo",
          new Optional(new Terminal("bar")).withConstraint(new Not(["baz"])),
        ],
      ]),
      want: new Map([
        [
          "Foo",
          new Optional(new Terminal("bar")).withConstraint(new Not(["baz"])),
        ],
      ]),
    },
    "Optional with optimizable child": {
      rules: new Map([
        [
          "Foo",
          new Optional(
            new Sequence([new Terminal("bar"), new Terminal("baz")]),
          ),
        ],
      ]),
      want: new Map([["Foo", new Optional(new Terminal("barbaz"))]]),
    },
    "Optional of optional": {
      rules: new Map([
        ["Foo", new Optional(new Optional(new Terminal("bar")))],
      ]),
      want: new Map([["Foo", new Optional(new Terminal("bar"))]]),
    },
    "Optional of optional of optional": {
      rules: new Map([
        ["Foo", new Optional(new Optional(new Optional(new Terminal("bar"))))],
      ]),
      want: new Map([["Foo", new Optional(new Terminal("bar"))]]),
    },
    "Optional of repeat-min-1": {
      rules: new Map([
        ["Henry", new Optional(new Repeat(new Terminal("Enyoy"), { min: 1 }))],
      ]),
      want: new Map([["Henry", new Repeat(new Terminal("Enyoy"), { min: 0 })]]),
    },

    /* Parameter */
    "Parameter without constraint": {
      rules: new Map([["Foo", new Parameter(42)]]),
      want: new Map([["Foo", new Parameter(42)]]),
    },
    "Parameter with constraint": {
      rules: new Map([
        ["Foo", new Parameter(42).withConstraint(new Not(["bar"]))],
      ]),
      want: new Map([
        ["Foo", new Parameter(42).withConstraint(new Not(["bar"]))],
      ]),
    },

    /* Range */
    "Range without constraint": {
      rules: new Map([["Foo", new Range(3, 14)]]),
      want: new Map([["Foo", new Range(3, 14)]]),
    },
    "Range with constraint": {
      rules: new Map([
        ["Foo", new Range(3, 14).withConstraint(new Not(["bar"]))],
      ]),
      want: new Map([
        ["Foo", new Range(3, 14).withConstraint(new Not(["bar"]))],
      ]),
    },

    /* Repeat */
    "Repeat without constraint": {
      rules: new Map([["Foo", new Repeat(new Terminal("bar"), { min: 1 })]]),
      want: new Map([["Foo", new Repeat(new Terminal("bar"), { min: 1 })]]),
    },
    "Repeat with constraint": {
      rules: new Map([
        [
          "Foo",
          new Repeat(new Terminal("bar"), { min: 1 }).withConstraint(
            new Not(["baz"]),
          ),
        ],
      ]),
      want: new Map([
        [
          "Foo",
          new Repeat(new Terminal("bar"), { min: 1 }).withConstraint(
            new Not(["baz"]),
          ),
        ],
      ]),
    },
    "Repeat with optimizable child": {
      rules: new Map([
        [
          "Foo",
          new Repeat(new Sequence([new Terminal("bar"), new Terminal("baz")]), {
            min: 1,
          }),
        ],
      ]),
      want: new Map([["Foo", new Repeat(new Terminal("barbaz"), { min: 1 })]]),
    },
    "Repeat with optimizable child and constraint": {
      rules: new Map([
        [
          "Foo",
          new Repeat(new Sequence([new Terminal("bar"), new Terminal("baz")]), {
            min: 1,
          }).withConstraint(new Not(["baz"])),
        ],
      ]),
      want: new Map([
        [
          "Foo",
          new Repeat(new Terminal("barbaz"), { min: 1 }).withConstraint(
            new Not(["baz"]),
          ),
        ],
      ]),
    },

    /* Sequence */
    "Sequence of one": {
      rules: new Map([["Foo", new Sequence([new Terminal("bar")])]]),
      want: new Map([["Foo", new Terminal("bar")]]),
    },
    "Sequence of sequence of one": {
      rules: new Map([
        ["Foo", new Sequence([new Sequence([new Terminal("bar")])])],
      ]),
      want: new Map([["Foo", new Terminal("bar")]]),
    },
    "Sequence of terminals": {
      rules: new Map([
        [
          "Foobar",
          new Sequence([
            new Terminal("Goodbye"),
            new Terminal(" cruel "),
            new Terminal("world"),
          ]),
        ],
      ]),
      want: new Map([["Foobar", new Terminal("Goodbye cruel world")]]),
    },
    "Sequence of repetitions": {
      rules: new Map([
        [
          "Foo",
          new Sequence([
            new Repeat(new Terminal("bar"), { min: 0 }),
            new Repeat(new Terminal("bar"), { min: 1 }),
          ]),
        ],
      ]),
      want: new Map([["Foo", new Repeat(new Terminal("bar"), { min: 1 })]]),
    },
    "Sequence of sequences": {
      rules: new Map([
        [
          "Foo",
          new Sequence([
            new Sequence([new Apply("Bar"), new Apply("Baz")]),
            new Sequence([new Terminal("Hello"), new Terminal(" world!")]),
          ]),
        ],
        ["Bar", new Range(3, 14)],
        ["Baz", new Range(6, 7)],
      ]),
      want: new Map([
        [
          "Foo",
          new Sequence([
            new Apply("Bar"),
            new Apply("Baz"),
            new Terminal("Hello world!"),
          ]),
        ],
        ["Bar", new Range(3, 14)],
        ["Baz", new Range(6, 7)],
      ]),
    },
    "Sequence of one with constraint": {
      rules: new Map([
        [
          "Foo",
          new Sequence([new Terminal("bar")]).withConstraint(new Not(["baz"])),
        ],
      ]),
      want: new Map([
        ["Foo", new Terminal("bar").withConstraint(new Not(["baz"]))],
      ]),
    },
    "Sequence of multiple with constraint": {
      rules: new Map([
        [
          "Foo",
          new Sequence([new Range(3, 14), new Range(6, 7)]).withConstraint(
            new Not(["baz"]),
          ),
        ],
      ]),
      want: new Map([
        [
          "Foo",
          new Sequence([new Range(3, 14), new Range(6, 7)]).withConstraint(
            new Not(["baz"]),
          ),
        ],
      ]),
    },
    "Sequence of optimizable with constraint": {
      rules: new Map([
        [
          "Foo",
          new Sequence([
            new Terminal("foo"),
            new Terminal("bar"),
          ]).withConstraint(new Not(["baz"])),
        ],
      ]),
      want: new Map([
        ["Foo", new Terminal("foobar").withConstraint(new Not(["baz"]))],
      ]),
    },
    "Sequence of sequence of sequence": {
      rules: new Map([
        [
          "Foobar",
          new Sequence([
            new Terminal("a"),
            new Sequence([
              new Terminal("b"),
              new Sequence([new Terminal("c")]),
              new Terminal("d"),
            ]),
            new Terminal("e"),
          ]),
        ],
      ]),
      want: new Map([["Foobar", new Terminal("abcde")]]),
    },
    "Sequence of constrained and unconstrained repetition": {
      rules: new Map([
        [
          "Foobar",
          new Sequence([
            new Repeat(new Terminal("a"), { min: 0 }).withConstraint(
              new Not(["a"]),
            ),
            new Repeat(new Terminal("a"), { min: 1 }),
          ]),
        ],
      ]),
      want: new Map([
        [
          "Foobar",
          new Sequence([
            new Repeat(new Terminal("a"), { min: 0 }).withConstraint(
              new Not(["a"]),
            ),
            new Repeat(new Terminal("a"), { min: 1 }),
          ]),
        ],
      ]),
    },
    "Sequence of unconstrained and constrained repetition": {
      rules: new Map([
        [
          "Foobar",
          new Sequence([
            new Repeat(new Terminal("a"), { min: 0 }),
            new Repeat(new Terminal("a"), { min: 1 }).withConstraint(
              new Not(["aa"]),
            ),
          ]),
        ],
      ]),
      want: new Map([
        [
          "Foobar",
          new Sequence([
            new Repeat(new Terminal("a"), { min: 0 }),
            new Repeat(new Terminal("a"), { min: 1 }).withConstraint(
              new Not(["aa"]),
            ),
          ]),
        ],
      ]),
    },
    "Sequence of apply of terminal followed by terminal": {
      rules: new Map([
        ["Foobar", new Sequence([new Apply("Foo"), new Terminal("bar")])],
        ["Foo", new Terminal("foo")],
      ]),
      want: new Map([
        ["Foobar", new Terminal("foobar")],
        ["Foo", new Terminal("foo")],
      ]),
    },
    "Sequence of apply of sequence followed by terminal": {
      rules: new Map([
        ["Foobar", new Sequence([new Apply("Pre"), new Terminal("alakazam")])],
        ["Pre", new Sequence([new Terminal("abra"), new Terminal("kadabra")])],
      ]),
      want: new Map([
        ["Foobar", new Terminal("abrakadabraalakazam")],
        ["Pre", new Terminal("abrakadabra")],
      ]),
    },

    /* Terminal */
    "Terminal without constraint": {
      rules: new Map([["Foo", new Terminal("bar")]]),
      want: new Map([["Foo", new Terminal("bar")]]),
    },
    "Terminal with constraint": {
      rules: new Map([
        ["Foo", new Terminal("bar").withConstraint(new Not(["baz"]))],
      ]),
      want: new Map([
        ["Foo", new Terminal("bar").withConstraint(new Not(["baz"]))],
      ]),
    },
  };

  for (const [name, testcase] of Object.entries(testdata)) {
    test(name, () => {
      const { rules, want } = testcase;

      const got = optimize(rules, 2);
      assert.ok(got.keys().every((key) => got.get(key).equals(want.get(key))));
      assert.ok(want.keys().every((key) => got.get(key).equals(want.get(key))));
    });
  }

  test("no optimization", () => {
    fc.assert(
      fc.property(
        fc.array(fc.tuple(fc.string(), arbitrary.term())),
        fc.constantFrom(0, 1),
        (rules, level) => {
          rules = new Map(rules);

          const got = optimize(rules, level);
          assert.ok(
            got.keys().every((key) => got.get(key).equals(rules.get(key))),
          );
          assert.ok(
            rules.keys().every((key) => got.get(key).equals(rules.get(key))),
          );
        },
      ),
    );
  });
});
