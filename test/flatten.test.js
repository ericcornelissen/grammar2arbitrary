// SPDX-License-Identifier: Apache-2.0

import * as assert from "node:assert/strict";
import { suite, test } from "node:test";

import { flatten } from "../src/flatten.js";
import { Apply, Terminal } from "../src/terms.js";

suite("flatten", () => {
  const testdata = {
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
