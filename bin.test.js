// SPDX-License-Identifier: Apache-2.0

import * as assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { rmSync as rm } from "node:fs";
import { suite, test } from "node:test";

import * as fc from "fast-check";

suite("interface", () => {
  test("--help", () => {
    const { status, stdout, stderr } = run(["--help"]);
    assert.equal(status, 0);
    assert.notEqual(stdout, "");
    assert.equal(stderr, "");
  });

  test("--version", () => {
    const { status, stdout, stderr } = run(["--version"]);
    assert.equal(status, 0);
    assert.match(stdout, /^grammar2arbitrary\s+:\s+v[\d.]+$/m);
    assert.match(stdout, /^Node.js\s+:\s+v[\d.]+$/m);
    assert.equal(stderr, "");
  });

  suite("--optimize", () => {
    const baseArgs = [
      "--base",
      "Expression",
      "--export",
      "example",
      "--inFile",
      "testdata/example.ohm",
      "--outFile",
      "testdata/example.js",
    ];

    test("invalid, non-number", () => {
      const { status, stderr } = run([...baseArgs, "--optimize", "eevee"]);
      assert.equal(status, 1);
      assert.ok(
        stderr.includes("Optimization level must be 0, 1, or 2 (got NaN)"),
      );
    });

    test("invalid, number", () => {
      const { status, stderr } = run([...baseArgs, "--optimize", "42"]);
      assert.equal(status, 1);
      assert.ok(
        stderr.includes("Optimization level must be 0, 1, or 2 (got 42)"),
      );
    });
  });

  test("unexpected positional", () => {
    const { status, stdout, stderr } = run(["pikachu"]);
    assert.equal(status, 1);
    assert.equal(stdout, "");
    assert.ok(stderr.includes("Unexpected argument 'pikachu'"));
  });

  test("unknown flag", () => {
    const { status, stdout, stderr } = run(["--pogchamp"]);
    assert.equal(status, 1);
    assert.equal(stdout, "");
    assert.ok(stderr.includes("Unknown option '--pogchamp'"));
  });
});

suite("usage", () => {
  test("testdata/example.ohm", async () => {
    rm("testdata/example.js", { force: true });

    const { status } = run([
      oneof("-b", "--base"),
      "Expression",
      oneof("-e", "--export"),
      "example",
      oneof("-i", "--inFile"),
      "testdata/example.ohm",
      oneof("-o", "--outFile"),
      "testdata/example.js",
      oneof("-O", "--optimize"),
      oneof("0", "1", "2"),
    ]);
    assert.equal(status, 0);

    const { example } = await import("./testdata/example.js");
    fc.assert(
      fc.property(example(), (expression) => {
        assert.equal(typeof eval(expression), "number");
      }),
    );
  });

  test("testdata/externals.ohm", async () => {
    rm("testdata/externals.js", { force: true });

    const { status } = run([
      oneof("-b", "--base"),
      "LocalOrExternal",
      oneof("-e", "--export"),
      "example",
      oneof("-i", "--inFile"),
      "testdata/externals.ohm",
      oneof("-o", "--outFile"),
      "testdata/externals.js",
      oneof("-O", "--optimize"),
      oneof("0", "1", "2"),
    ]);
    assert.equal(status, 0);

    const opts = {};
    const externals = {
      External: fc.constant("baz"),
    };

    const { example } = await import("./testdata/externals.js");
    fc.assert(
      fc.property(example(opts, externals), (value) => {
        assert.ok(["foo", "bar", "baz"].includes(value));
      }),
    );
  });

  test("testdata/json.ohm", async () => {
    rm("testdata/json.js", { force: true });

    const { status } = run([
      oneof("-b", "--base"),
      "Json",
      oneof("-e", "--export"),
      "example",
      oneof("-i", "--inFile"),
      "testdata/json.ohm",
      oneof("-o", "--outFile"),
      "testdata/json.js",
      oneof("-O", "--optimize"),
      oneof("0", "1", "2"),
    ]);
    assert.equal(status, 0);

    const { example } = await import("./testdata/json.js");
    fc.assert(
      fc.property(example(), (value) => {
        console.log(value);
        assert.doesNotThrow(() => {
          JSON.parse(value);
        });
      }),
    );
  });
});

function run(args) {
  return spawnSync("./bin.js", args, { encoding: "utf-8" });
}

function oneof(...options) {
  const n = Math.floor(Math.random() * options.length);
  return options[n];
}
