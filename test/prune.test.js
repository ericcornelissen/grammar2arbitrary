// SPDX-License-Identifier: Apache-2.0

import * as assert from "node:assert/strict";
import { suite, test } from "node:test";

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

import { prune } from "../src/prune.js";

suite("prune", () => {
  const testdata = {
    "Direct Apply": {
      baseRules: ["Foo"],
      rules: new Map([
        ["Foo", new Apply("Bar")],
        ["Bar", new Terminal("baz")],
        ["tomb", new Terminal("stony")],
      ]),
      want: new Map([
        ["Foo", new Apply("Bar")],
        ["Bar", new Terminal("baz")],
      ]),
    },
    "Indirect Apply, OneOf": {
      baseRules: ["Foo"],
      rules: new Map([
        ["Foo", new OneOf([new Apply("Bar"), new Apply("Baz")])],
        ["Bar", new Terminal("bar")],
        ["Baz", new Terminal("baz")],
        ["tomb", new Terminal("stony")],
      ]),
      want: new Map([
        ["Foo", new OneOf([new Apply("Bar"), new Apply("Baz")])],
        ["Bar", new Terminal("bar")],
        ["Baz", new Terminal("baz")],
      ]),
    },
    "Indirect Apply, Optional": {
      baseRules: ["Foo"],
      rules: new Map([
        ["Foo", new Optional(new Apply("Bar"))],
        ["Bar", new Terminal("baz")],
        ["tomb", new Terminal("stony")],
      ]),
      want: new Map([
        ["Foo", new Optional(new Apply("Bar"))],
        ["Bar", new Terminal("baz")],
      ]),
    },
    "Indirect Apply, Repeat": {
      baseRules: ["Foo"],
      rules: new Map([
        ["Foo", new Repeat(new Apply("Bar"), { min: 0 })],
        ["Bar", new Terminal("baz")],
        ["tomb", new Terminal("stony")],
      ]),
      want: new Map([
        ["Foo", new Repeat(new Apply("Bar"), { min: 0 })],
        ["Bar", new Terminal("baz")],
      ]),
    },
    "Indirect Apply, Sequence": {
      baseRules: ["Foo"],
      rules: new Map([
        ["Foo", new Sequence([new Apply("Bar"), new Apply("Baz")])],
        ["Bar", new Terminal("bar")],
        ["Baz", new Terminal("baz")],
        ["tomb", new Terminal("stony")],
      ]),
      want: new Map([
        ["Foo", new Sequence([new Apply("Bar"), new Apply("Baz")])],
        ["Bar", new Terminal("bar")],
        ["Baz", new Terminal("baz")],
      ]),
    },
    External: {
      baseRules: ["Foo"],
      rules: new Map([
        ["Foo", new Apply("Bar")],
        ["Bar", new External(42)],
      ]),
      want: new Map([
        ["Foo", new Apply("Bar")],
        ["Bar", new External(42)],
      ]),
    },
    Range: {
      baseRules: ["Foo"],
      rules: new Map([
        ["Foo", new Apply("Bar")],
        ["Bar", new Range(3, 14)],
      ]),
      want: new Map([
        ["Foo", new Apply("Bar")],
        ["Bar", new Range(3, 14)],
      ]),
    },
    Parameter: {
      baseRules: ["Foo"],
      rules: new Map([
        ["Foo", new Apply("Bar")],
        ["Bar", new Parameter(42)],
      ]),
      want: new Map([
        ["Foo", new Apply("Bar")],
        ["Bar", new Parameter(42)],
      ]),
    },
    Terminal: {
      baseRules: ["Foo"],
      rules: new Map([
        ["Foo", new Apply("Bar")],
        ["Bar", new Terminal("baz")],
      ]),
      want: new Map([
        ["Foo", new Apply("Bar")],
        ["Bar", new Terminal("baz")],
      ]),
    },
    "Multiple base rules": {
      baseRules: ["Foo", "Bar"],
      rules: new Map([
        ["Foo", new Terminal("foo")],
        ["Bar", new Terminal("bar")],
        ["tomb", new Terminal("stony")],
      ]),
      want: new Map([
        ["Foo", new Terminal("foo")],
        ["Bar", new Terminal("bar")],
      ]),
    },
    "No base rules": {
      baseRules: [],
      rules: new Map([
        ["Foo", new Apply("Bar")],
        ["Bar", new Terminal("bar")],
      ]),
      want: new Map(),
    },
    "Cyclic apply": {
      baseRules: ["Foo"],
      rules: new Map([
        ["Foo", new OneOf([new Terminal("foo"), new Apply("Bar")])],
        ["Bar", new OneOf([new Terminal("bar"), new Apply("Foo")])],
      ]),
      want: new Map([
        ["Foo", new OneOf([new Terminal("foo"), new Apply("Bar")])],
        ["Bar", new OneOf([new Terminal("bar"), new Apply("Foo")])],
      ]),
    },
  };

  for (const [name, testcase] of Object.entries(testdata)) {
    test(name, () => {
      const { baseRules, rules, want } = testcase;

      const got = prune({ baseRules, rules });
      assert.ok(got.keys().every((key) => got.get(key).equals(want.get(key))));
      assert.ok(want.keys().every((key) => got.get(key).equals(want.get(key))));
    });
  }
});
