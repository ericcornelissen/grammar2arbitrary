// SPDX-License-Identifier: Apache-2.0

import * as assert from "node:assert/strict";
import { suite, test } from "node:test";

import { Not } from "../src/constraints.js";
import {
  Apply,
  External,
  OneOf,
  Optional,
  Range,
  Repeat,
  Sequence,
  Terminal,
} from "../src/terms.js";

import { optimize } from "../src/optimize.js";

suite("optimize", () => {
  const testdata = {
    /* Apply */
    "Apply without constraint": {
      term: new Apply("Foobar"),
      want: new Apply("Foobar"),
    },
    "Apply with constraint": {
      term: new Apply("Foo").withConstraint(new Not(["bar"])),
      want: new Apply("Foo").withConstraint(new Not(["bar"])),
    },

    /* External */
    "External without constraint": {
      term: new External(42),
      want: new External(42),
    },
    "External with constraint": {
      term: new External(67).withConstraint(new Not(["bar"])),
      want: new External(67).withConstraint(new Not(["bar"])),
    },

    /* OneOf */
    "OneOf without constraint": {
      term: new OneOf([new Apply("Foo"), new Apply("Bar")]),
      want: new OneOf([new Apply("Foo"), new Apply("Bar")]),
    },
    "OneOf with constraint": {
      term: new OneOf([new Apply("Foo"), new Apply("Bar")]).withConstraint(
        new Not(["y"]),
      ),
      want: new OneOf([new Apply("Foo"), new Apply("Bar")]).withConstraint(
        new Not(["y"]),
      ),
    },
    "OneOf with an optimizable child": {
      term: new OneOf([
        new Apply("Foobar"),
        new Sequence([new Terminal("foo"), new Terminal("bar")]),
      ]),
      want: new OneOf([new Apply("Foobar"), new Terminal("foobar")]),
    },
    "OneOf with multiple optimizable children": {
      term: new OneOf([
        new Sequence([new Terminal("foo"), new Terminal("bar")]),
        new Sequence([new Terminal("Hello "), new Terminal("world!")]),
      ]),
      want: new OneOf([new Terminal("foobar"), new Terminal("Hello world!")]),
    },

    /* Optional */
    "Optional without constraint": {
      term: new Optional(new Terminal("foobar")),
      want: new Optional(new Terminal("foobar")),
    },
    "Optional with constraint": {
      term: new Optional(new Terminal("foo")).withConstraint(new Not(["bar"])),
      want: new Optional(new Terminal("foo")).withConstraint(new Not(["bar"])),
    },
    "Optional with optimizable child": {
      term: new Optional(
        new Sequence([new Terminal("foo"), new Terminal("bar")]),
      ),
      want: new Optional(new Terminal("foobar")),
    },
    "Optional of Optional": {
      term: new Optional(new Optional(new Terminal("foobar"))),
      want: new Optional(new Terminal("foobar")),
    },

    /* Range */
    "Range without constraint": {
      term: new Range(3, 14),
      want: new Range(3, 14),
    },
    "Range with constraint": {
      term: new Range(3, 14).withConstraint(new Not(["a"])),
      want: new Range(3, 14).withConstraint(new Not(["a"])),
    },

    /* Repeat */
    "Repeat without constraint": {
      term: new Repeat(new Terminal("x"), { min: 1 }),
      want: new Repeat(new Terminal("x"), { min: 1 }),
    },
    "Repeat with constraint": {
      term: new Repeat(new Terminal("x"), { min: 1 }).withConstraint(
        new Not(["y"]),
      ),
      want: new Repeat(new Terminal("x"), { min: 1 }).withConstraint(
        new Not(["y"]),
      ),
    },
    "Repeat with optimizable child": {
      term: new Repeat(
        new Sequence([new Terminal("foo"), new Terminal("bar")]),
        { min: 1 },
      ),
      want: new Repeat(new Terminal("foobar"), { min: 1 }),
    },

    /* Sequence */
    "Sequence of one": {
      term: new Sequence([new Terminal("foobar")]),
      want: new Terminal("foobar"),
    },
    "Sequence of sequence of one": {
      term: new Sequence([new Sequence([new Terminal("foobar")])]),
      want: new Terminal("foobar"),
    },
    "Sequence of terminals": {
      term: new Sequence([
        new Terminal("Goodbye"),
        new Terminal(" cruel "),
        new Terminal("world"),
      ]),
      want: new Terminal("Goodbye cruel world"),
    },
    "Sequence of repetitions": {
      term: new Sequence([
        new Repeat(new Terminal("foobar"), { min: 0 }),
        new Repeat(new Terminal("foobar"), { min: 1 }),
      ]),
      want: new Repeat(new Terminal("foobar"), { min: 1 }),
    },
    "Sequence of sequences": {
      term: new Sequence([
        new Sequence([new Apply("ruleFoo"), new Apply("ruleBar")]),
        new Sequence([new Terminal("Hello"), new Terminal(" world!")]),
      ]),
      want: new Sequence([
        new Apply("ruleFoo"),
        new Apply("ruleBar"),
        new Terminal("Hello world!"),
      ]),
      rules: new Map([
        ["ruleFoo", new Apply("ruleFoo")],
        ["ruleBar", new Apply("ruleBar")],
      ]),
    },
    "Sequence of sequence of sequence": {
      term: new Sequence([
        new Terminal("a"),
        new Sequence([
          new Terminal("b"),
          new Sequence([new Terminal("c")]),
          new Terminal("d"),
        ]),
        new Terminal("e"),
      ]),
      want: new Terminal("abcde"),
    },
    "Sequence with Apply->Terminal": {
      term: new Sequence([new Apply("Foo"), new Terminal("bar")]),
      want: new Terminal("foobar"),
      rules: new Map([["Foo", new Terminal("foo")]]),
    },
    "Sequence with Apply->Sequence": {
      term: new Sequence([new Apply("Pre"), new Terminal("alakazam")]),
      want: new Terminal("abrakadabraalakazam"),
      rules: new Map([
        ["Pre", new Sequence([new Terminal("abra"), new Terminal("kadabra")])],
      ]),
    },
    "Sequence of constrained and unconstrained repetition": {
      term: new Sequence([
        new Repeat(new Terminal("a"), { min: 0 }).withConstraint(
          new Not(["a"]),
        ),
        new Repeat(new Terminal("a"), { min: 1 }),
      ]),
      want: new Sequence([
        new Repeat(new Terminal("a"), { min: 0 }).withConstraint(
          new Not(["a"]),
        ),
        new Repeat(new Terminal("a"), { min: 1 }),
      ]),
    },
    "Sequence of unconstrained and constrained repetition": {
      term: new Sequence([
        new Repeat(new Terminal("a"), { min: 0 }),
        new Repeat(new Terminal("a"), { min: 1 }).withConstraint(
          new Not(["aa"]),
        ),
      ]),
      want: new Sequence([
        new Repeat(new Terminal("a"), { min: 0 }),
        new Repeat(new Terminal("a"), { min: 1 }).withConstraint(
          new Not(["aa"]),
        ),
      ]),
    },

    /* Terminal */
    "Terminal without constraint": {
      term: new Terminal("foobar"),
      want: new Terminal("foobar"),
    },
    "Terminal with constraint": {
      term: new Terminal("foo").withConstraint(new Not(["bar"])),
      want: new Terminal("foo").withConstraint(new Not(["bar"])),
    },
  };

  for (const [name, testcase] of Object.entries(testdata)) {
    test(name, () => {
      const { term, want } = testcase;

      const all = testcase.rules ?? new Map();

      const got = optimize(term, all);
      assert.ok(got.equals(want));
    });
  }
});
