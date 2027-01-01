// SPDX-License-Identifier: Apache-2.0

import * as assert from "node:assert/strict";
import { suite, test } from "node:test";

import { Not } from "../src/constraints.js";
import { flatten } from "../src/flatten.js";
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

suite("flatten", () => {
  const testdata = {
    /* Apply */
    "Apply basic": {
      rules: new Map([
        ["Foo", new Apply("Bar")],
        ["Bar", new Terminal("foobar")],
      ]),
      want: new Map([
        ["Foo", new Terminal("foobar")],
        ["Bar", new Terminal("foobar")],
      ]),
    },
    "Apply with constraint flattening without constraint": {
      rules: new Map([
        ["Foo", new Apply("Bar").withConstraint(new Not(["foo"]))],
        ["Bar", new Terminal("bar")],
      ]),
      want: new Map([
        ["Foo", new Terminal("bar").withConstraint(new Not(["foo"]))],
        ["Bar", new Terminal("bar")],
      ]),
    },
    "Apply without constraint flattening with constraint": {
      rules: new Map([
        ["Foo", new Apply("Bar")],
        ["Bar", new Terminal("foo").withConstraint(new Not(["bar"]))],
      ]),
      want: new Map([
        ["Foo", new Terminal("foo").withConstraint(new Not(["bar"]))],
        ["Bar", new Terminal("foo").withConstraint(new Not(["bar"]))],
      ]),
    },
    "Apply with constraint flattening with constraint": {
      rules: new Map([
        ["Foo", new Apply("Bar").withConstraint(new Not(["foo"]))],
        ["Bar", new Terminal("bar").withConstraint(new Not(["baz"]))],
      ]),
      want: new Map([
        ["Foo", new Apply("Bar").withConstraint(new Not(["foo"]))],
        ["Bar", new Terminal("bar").withConstraint(new Not(["baz"]))],
      ]),
    },
    "Apply two layers": {
      rules: new Map([
        ["Foo", new Apply("Bar")],
        ["Bar", new Apply("Baz")],
        ["Baz", new Terminal("foobar")],
      ]),
      want: new Map([
        ["Foo", new Terminal("foobar")],
        ["Bar", new Terminal("foobar")],
        ["Baz", new Terminal("foobar")],
      ]),
    },
    "Apply cycle": {
      rules: new Map([
        [
          "A",
          new OneOf([
            new Apply("B"),
            new Sequence([new Apply("A"), new Apply("B")]),
          ]),
        ],
        ["B", new Terminal("b")],
      ]),
      want: new Map([
        [
          "A",
          new OneOf([
            new Terminal("b"),
            new Sequence([new Apply("A"), new Terminal("b")]),
          ]),
        ],
        ["B", new Terminal("b")],
      ]),
    },

    /* External */
    "External without flattening": {
      rules: new Map([["Example", new External(42)]]),
      want: new Map([["Example", new External(42)]]),
    },

    /* OneOf */
    "OneOf without flattening": {
      rules: new Map([
        ["Example", new OneOf([new Terminal("foo"), new Terminal("bar")])],
      ]),
      want: new Map([
        ["Example", new OneOf([new Terminal("foo"), new Terminal("bar")])],
      ]),
    },
    "OneOf with flattening": {
      rules: new Map([
        ["Example", new OneOf([new Apply("Foo"), new Terminal("bar")])],
        ["Foo", new Terminal("foo")],
      ]),
      want: new Map([
        ["Example", new OneOf([new Terminal("foo"), new Terminal("bar")])],
        ["Foo", new Terminal("foo")],
      ]),
    },

    /* Optional */
    "Optional without flattening": {
      rules: new Map([["Example", new Optional(new Terminal("foobar"))]]),
      want: new Map([["Example", new Optional(new Terminal("foobar"))]]),
    },
    "Optional with flattening": {
      rules: new Map([
        ["Example", new Optional(new Apply("Foo"))],
        ["Foo", new Terminal("bar")],
      ]),
      want: new Map([
        ["Example", new Optional(new Terminal("bar"))],
        ["Foo", new Terminal("bar")],
      ]),
    },

    /* Parameter */
    "Parameter without flattening": {
      rules: new Map([["Example", new Parameter(42)]]),
      want: new Map([["Example", new Parameter(42)]]),
    },

    /* Range */
    "Range without flattening": {
      rules: new Map([["Example", new Range(6, 7)]]),
      want: new Map([["Example", new Range(6, 7)]]),
    },

    /* Repeat */
    "Repeat without flattening": {
      rules: new Map([
        ["Example", new Repeat(new Terminal("foobar"), { min: 1 })],
      ]),
      want: new Map([
        ["Example", new Repeat(new Terminal("foobar"), { min: 1 })],
      ]),
    },
    "Repeat with flattening": {
      rules: new Map([
        ["Example", new Repeat(new Apply("Foo"), { min: 1 })],
        ["Foo", new Terminal("bar")],
      ]),
      want: new Map([
        ["Example", new Repeat(new Terminal("bar"), { min: 1 })],
        ["Foo", new Terminal("bar")],
      ]),
    },

    /* Terminal */
    "Terminal without flattening": {
      rules: new Map([["Example", new Terminal("foobar")]]),
      want: new Map([["Example", new Terminal("foobar")]]),
    },
  };

  for (const [name, testcase] of Object.entries(testdata)) {
    test(name, () => {
      const { rules, want } = testcase;

      const got = flatten(rules);
      assert.ok(got.keys().every((key) => got.get(key).equals(want.get(key))));
      assert.ok(want.keys().every((key) => got.get(key).equals(want.get(key))));
    });
  }
});
