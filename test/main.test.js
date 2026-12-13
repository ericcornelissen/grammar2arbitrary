// SPDX-License-Identifier: Apache-2.0

import * as assert from "node:assert/strict";
import * as fs from "node:fs/promises";
import { before, suite, test } from "node:test";

import { grammer2arbitrary } from "../src/main.js";

suite("grammer2arbitrary", () => {
  const exportName = "Example";
  const level = 2;

  let raw;

  before(async () => {
    raw = await fs.readFile("./testdata/example.ohm");
  });

  test("valid", () => {
    const baseRules = ["Expression"];
    const exportName = "Example";

    const options = { baseRules, exportName, raw, level };

    const script = grammer2arbitrary(options);
    assert.match(script, /export function Example\(/);
    assert.match(script, /tie\("Expression"\)\s*\)/);
  });

  suite("invalid", () => {
    test("non-existent base rule", () => {
      const baseRules = ["not actually rule"];

      const options = { baseRules, exportName, raw, level };

      assert.throws(() => {
        grammer2arbitrary(options);
      }, /^Error: Not all bases are in the grammar\.\n/);
    });

    test("non-existent level", () => {
      const baseRules = ["Expression"];
      const level = 67;

      const options = { baseRules, exportName, raw, level };

      assert.throws(() => {
        grammer2arbitrary(options);
      }, /^Error: Optimization level must be 0, 1, or 2 \(got 67\)/);
    });
  });
});
