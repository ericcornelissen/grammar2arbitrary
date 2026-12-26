// SPDX-License-Identifier: Apache-2.0

import { suite, test } from "node:test";

import { toModule } from "../src/codegen.js";
import {
  Apply,
  External,
  OneOf,
  Parameter,
  Repeat,
  Sequence,
  Terminal,
} from "../src/terms.js";

suite("toModule", () => {
  const testdata = {
    "basic example": {
      baseRules: ["Entry"],
      exportName: "arbitrary",
      rules: new Map([
        ["Entry", new Apply("Foo")],
        ["Foo", new Sequence([new Terminal("foo"), new Apply("Bar")])],
        ["Bar", new OneOf([new Terminal("bar"), new Terminal("baz")])],
      ]),
    },
    "with external": {
      baseRules: ["Example"],
      exportName: "example",
      rules: new Map([
        ["Example", new OneOf([new Terminal("Here"), new Terminal("There")])],
        ["Here", new Terminal("foobar")],
        ["There", new External(42)],
      ]),
    },
    "with parameter": {
      baseRules: ["Parametric"],
      exportName: "parametric",
      rules: new Map([
        ["Parametric", new Apply("Repeat", [new Terminal("foobar")])],
        ["Repeat", new Sequence([new Parameter(1), new Parameter(1)])],
      ]),
    },
    "with external and parameter": {
      baseRules: ["Foo", "Bar"],
      exportName: "parametric",
      rules: new Map([
        [
          "Foo",
          new Apply("Quoted", [new Repeat(new Terminal("foobar"), { min: 1 })]),
        ],
        ["Bar", new External(67)],
        [
          "Quoted",
          new Sequence([
            new Terminal("'"),
            new Parameter(1),
            new Terminal("'"),
          ]),
        ],
      ]),
    },
  };

  for (const [name, testcase] of Object.entries(testdata)) {
    test(name, (t) => {
      const got = toModule(testcase);
      t.assert.snapshot(got);
    });
  }
});
