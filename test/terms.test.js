// SPDX-License-Identifier: Apache-2.0

import * as assert from "node:assert/strict";
import { suite, test } from "node:test";

import * as fc from "fast-check";

import * as arbitrary from "./helpers/arbitrary.js";

import { None, Not } from "../src/constraints.js";
import {
  Term,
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

suite("terms", () => {
  suite("clone", () => {
    test("type", async () => {
      await fc.assert(
        fc.property(arbitrary.term(), (term) => {
          const clone = term.clone();
          assert.ok(clone instanceof Term);
        }),
      );
    });

    test("identical", async () => {
      await fc.assert(
        fc.property(arbitrary.term(), (original) => {
          const clone = original.clone();
          assert.ok(clone.equals(original));
        }),
      );
    });
  });

  suite("equals", () => {
    const testdata = {
      /* Apply */
      "Apply and Apply, identical": {
        a: new Apply("Foobar"),
        b: new Apply("Foobar"),
        want: true,
      },
      "Apply and Apply, different": {
        a: new Apply("Foo"),
        b: new Apply("Bar"),
        want: false,
      },
      "Apply with constraint and Apply": {
        a: new Apply("Foo").withConstraint(new Not(["bar"])),
        b: new Apply("Foo"),
        want: false,
      },
      "Apply and Apply with constraint": {
        a: new Apply("Foo"),
        b: new Apply("Foo").withConstraint(new Not(["bar"])),
        want: false,
      },
      "Apply with constraint and Apply with constraint, identical": {
        a: new Apply("Foo").withConstraint(new Not(["bar"])),
        b: new Apply("Foo").withConstraint(new Not(["bar"])),
        want: true,
      },
      "Apply with constraint and Apply with constraint, different": {
        a: new Apply("Foo").withConstraint(new Not(["bar"])),
        b: new Apply("Foo").withConstraint(new Not(["baz"])),
        want: false,
      },
      "Apply and External": {
        a: new Apply("Foobar"),
        b: new External(42),
        want: false,
      },
      "Apply and OneOf": {
        a: new Apply("Foobar"),
        b: new OneOf([new Apply("Foo"), new Apply("Bar")]),
        want: false,
      },
      "Apply and Optional": {
        a: new Apply("Foobar"),
        b: new Optional(new Apply("Foobar")),
        want: false,
      },
      "Apply and Parameter": {
        a: new Apply("Foobar"),
        b: new Parameter(42),
        want: false,
      },
      "Apply and Range": {
        a: new Apply("Foobar"),
        b: new Range(3, 14),
        want: false,
      },
      "Apply and Repeat": {
        a: new Apply("Foobar"),
        b: new Repeat(new Apply("Foobar"), { min: 1 }),
        want: false,
      },
      "Apply and Sequence": {
        a: new Apply("Foobar"),
        b: new Sequence([new Apply("Foo"), new Apply("Bar")]),
        want: false,
      },
      "Apply and Terminal": {
        a: new Apply("Foobar"),
        b: new Terminal("Foobar"),
        want: false,
      },

      /* External */
      "External and External, identical": {
        a: new External(42),
        b: new External(42),
        want: true,
      },
      "External and External, different": {
        a: new External(42),
        b: new External(67),
        want: false,
      },
      "External with constraint and External": {
        a: new External(42).withConstraint(new Not(["bar"])),
        b: new External(42),
        want: false,
      },
      "External and External with constraint": {
        a: new External(42),
        b: new External(42).withConstraint(new Not(["bar"])),
        want: false,
      },
      "External with constraint and External with constraint, identical": {
        a: new External(42).withConstraint(new Not(["bar"])),
        b: new External(42).withConstraint(new Not(["bar"])),
        want: true,
      },
      "External with constraint and External with constraint, different": {
        a: new External(42).withConstraint(new Not(["bar"])),
        b: new External(42).withConstraint(new Not(["baz"])),
        want: false,
      },
      "External and Apply": {
        a: new External(42),
        b: new Apply("Foobar"),
        want: false,
      },
      "External and OneOf": {
        a: new External(42),
        b: new OneOf([new Terminal("Foo"), new Terminal("Bar")]),
        want: false,
      },
      "External and Optional": {
        a: new External(42),
        b: new Optional(new Terminal("Foobar")),
        want: false,
      },
      "External and Parameter": {
        a: new External(6),
        b: new Parameter(7),
        want: false,
      },
      "External and Range": {
        a: new External(42),
        b: new Range(3, 14),
        want: false,
      },
      "External and Repeat": {
        a: new External(42),
        b: new Repeat(new Terminal("Foobar"), { min: 1 }),
        want: false,
      },
      "External and Sequence": {
        a: new External(42),
        b: new Sequence([new Terminal("Foo"), new Terminal("Bar")]),
        want: false,
      },
      "External and Terminal": {
        a: new External(42),
        b: new Terminal("Foobar"),
        want: false,
      },

      /* OneOf */
      "OneOf and OneOf, identical": {
        a: new OneOf([new Terminal("foo"), new Terminal("bar")]),
        b: new OneOf([new Terminal("foo"), new Terminal("bar")]),
        want: true,
      },
      "OneOf and OneOf, different": {
        a: new OneOf([new Terminal("foo"), new Terminal("bar")]),
        b: new OneOf([new Terminal("foo"), new Terminal("baz")]),
        want: false,
      },
      "OneOf with constraint and OneOf": {
        a: new OneOf([new Terminal("foo"), new Terminal("bar")]).withConstraint(
          new Not(["bar"]),
        ),
        b: new OneOf([new Terminal("foo"), new Terminal("bar")]),
        want: false,
      },
      "OneOf and OneOf with constraint": {
        a: new OneOf([new Terminal("foo"), new Terminal("bar")]),
        b: new OneOf([new Terminal("foo"), new Terminal("bar")]).withConstraint(
          new Not(["bar"]),
        ),
        want: false,
      },
      "OneOf with constraint and OneOf with constraint, identical": {
        a: new OneOf([new Terminal("foo"), new Terminal("bar")]).withConstraint(
          new Not(["bar"]),
        ),
        b: new OneOf([new Terminal("foo"), new Terminal("bar")]).withConstraint(
          new Not(["bar"]),
        ),
        want: true,
      },
      "OneOf with constraint and OneOf with constraint, different": {
        a: new OneOf([new Terminal("foo"), new Terminal("bar")]).withConstraint(
          new Not(["bar"]),
        ),
        b: new OneOf([new Terminal("foo"), new Terminal("bar")]).withConstraint(
          new Not(["baz"]),
        ),
        want: false,
      },
      "OneOf and Apply": {
        a: new OneOf([new Terminal("foo"), new Terminal("bar")]),
        b: new Apply("Foobar"),
        want: false,
      },
      "OneOf and External": {
        a: new OneOf([new Terminal("foo"), new Terminal("bar")]),
        b: new External(42),
        want: false,
      },
      "OneOf and Optional": {
        a: new OneOf([new Terminal("foo"), new Terminal("bar")]),
        b: new Optional(new Terminal("foobar")),
        want: false,
      },
      "OneOf and Parameter": {
        a: new OneOf([new Terminal("foo"), new Terminal("bar")]),
        b: new Parameter(42),
        want: false,
      },
      "OneOf and Range": {
        a: new OneOf([new Terminal("foo"), new Terminal("bar")]),
        b: new Range(3, 14),
        want: false,
      },
      "OneOf and Repeat": {
        a: new OneOf([new Terminal("foo"), new Terminal("bar")]),
        b: new Repeat(new Terminal("foobar"), { min: 1 }),
        want: false,
      },
      "OneOf and Sequence": {
        a: new OneOf([new Terminal("foo"), new Terminal("bar")]),
        b: new Sequence([new Terminal("foo"), new Terminal("bar")]),
        want: false,
      },
      "OneOf and Terminal": {
        a: new OneOf([new Terminal("foo"), new Terminal("bar")]),
        b: new Terminal("foobar"),
        want: false,
      },

      /* Optional */
      "Optional and Optional, identical": {
        a: new Optional(new Terminal("foobar")),
        b: new Optional(new Terminal("foobar")),
        want: true,
      },
      "Optional and Optional, different": {
        a: new Optional(new Terminal("foobar")),
        b: new Optional(new Terminal("foobaz")),
        want: false,
      },
      "Optional with constraint and Optional": {
        a: new Optional(new Terminal("foobar")).withConstraint(
          new Not(["bar"]),
        ),
        b: new Optional(new Terminal("foobar")),
        want: false,
      },
      "Optional and Optional with constraint": {
        a: new Optional(new Terminal("foobar")),
        b: new Optional(new Terminal("foobar")).withConstraint(
          new Not(["bar"]),
        ),
        want: false,
      },
      "Optional with constraint and Optional with constraint, identical": {
        a: new Optional(new Terminal("foobar")).withConstraint(
          new Not(["bar"]),
        ),
        b: new Optional(new Terminal("foobar")).withConstraint(
          new Not(["bar"]),
        ),
        want: true,
      },
      "Optional with constraint and Optional with constraint, different": {
        a: new Optional(new Terminal("foobar")).withConstraint(
          new Not(["bar"]),
        ),
        b: new Optional(new Terminal("foobar")).withConstraint(
          new Not(["baz"]),
        ),
        want: false,
      },
      "Optional and Apply": {
        a: new Optional(new Terminal("foobar")),
        b: new Apply("Foobar"),
        want: false,
      },
      "Optional and External": {
        a: new Optional(new Terminal("foobar")),
        b: new External(42),
        want: false,
      },
      "Optional and OneOf": {
        a: new Optional(new Terminal("foobar")),
        b: new OneOf([new Terminal("foo"), new Terminal("bar")]),
        want: false,
      },
      "Optional and Parameter": {
        a: new Optional(new Terminal("foobar")),
        b: new Parameter(42),
        want: false,
      },
      "Optional and Range": {
        a: new Optional(new Terminal("foobar")),
        b: new Range(3, 14),
        want: false,
      },
      "Optional and Repeat": {
        a: new Optional(new Terminal("foobar")),
        b: new Repeat(new Terminal("foobar"), { min: 1 }),
        want: false,
      },
      "Optional and Sequence": {
        a: new Optional(new Terminal("foobar")),
        b: new Sequence([new Terminal("foo"), new Terminal("bar")]),
        want: false,
      },
      "Optional and Terminal": {
        a: new Optional(new Terminal("foobar")),
        b: new Terminal("foobar"),
        want: false,
      },

      /* Optional */
      "Parameter and Parameter, identical": {
        a: new Parameter(42),
        b: new Parameter(42),
        want: true,
      },
      "Parameter and Parameter, different": {
        a: new Parameter(6),
        b: new Parameter(7),
        want: false,
      },
      "Parameter with constraint and Parameter": {
        a: new Parameter(42).withConstraint(new Not(["bar"])),
        b: new Parameter(24),
        want: false,
      },
      "Parameter and Parameter with constraint": {
        a: new Parameter(42),
        b: new Parameter(42).withConstraint(new Not(["bar"])),
        want: false,
      },
      "Parameter with constraint and Parameter with constraint, identical": {
        a: new Parameter(42).withConstraint(new Not(["bar"])),
        b: new Parameter(42).withConstraint(new Not(["bar"])),
        want: true,
      },
      "Parameter with constraint and Parameter with constraint, different": {
        a: new Parameter(42).withConstraint(new Not(["bar"])),
        b: new Parameter(42).withConstraint(new Not(["baz"])),
        want: false,
      },
      "Parameter and Apply": {
        a: new Parameter(42),
        b: new Apply("Foobar"),
        want: false,
      },
      "Parameter and External": {
        a: new Parameter(42),
        b: new External(42),
        want: false,
      },
      "Parameter and OneOf": {
        a: new Parameter(42),
        b: new OneOf([new Terminal("foo"), new Terminal("bar")]),
        want: false,
      },
      "Parameter and Optional": {
        a: new Parameter(42),
        b: new Optional(new Terminal("foobar")),
        want: false,
      },
      "Parameter and Range": {
        a: new Parameter(42),
        b: new Range(3, 14),
        want: false,
      },
      "Parameter and Repeat": {
        a: new Parameter(42),
        b: new Repeat(new Terminal("foobar"), { min: 1 }),
        want: false,
      },
      "Parameter and Sequence": {
        a: new Parameter(42),
        b: new Sequence([new Terminal("foo"), new Terminal("bar")]),
        want: false,
      },
      "Parameter and Terminal": {
        a: new Parameter(42),
        b: new Terminal("foobar"),
        want: false,
      },

      /* Range */
      "Range and Range, identical": {
        a: new Range(3, 14),
        b: new Range(3, 14),
        want: true,
      },
      "Range and Range, different start": {
        a: new Range(3, 14),
        b: new Range(2, 14),
        want: false,
      },
      "Range and Range, different end": {
        a: new Range(3, 14),
        b: new Range(3, 15),
        want: false,
      },
      "Range and Range, different start and end": {
        a: new Range(3, 14),
        b: new Range(6, 7),
        want: false,
      },
      "Range with constraint and Range": {
        a: new Range(3, 14).withConstraint(new Not(["a"])),
        b: new Range(3, 14),
        want: false,
      },
      "Range and Range with constraint": {
        a: new Range(3, 14),
        b: new Range(3, 14).withConstraint(new Not(["b"])),
        want: false,
      },
      "Range with constraint and Range with constraint, identical": {
        a: new Range(3, 14).withConstraint(new Not(["a"])),
        b: new Range(3, 14).withConstraint(new Not(["a"])),
        want: true,
      },
      "Range with constraint and Range with constraint, different": {
        a: new Range(3, 14).withConstraint(new Not(["a"])),
        b: new Range(3, 14).withConstraint(new Not(["b"])),
        want: false,
      },
      "Range and Apply": {
        a: new Range(3, 14),
        b: new Apply("Foobar"),
        want: false,
      },
      "Range and External": {
        a: new Range(3, 14),
        b: new External(42),
        want: false,
      },
      "Range and OneOf": {
        a: new Range(3, 14),
        b: new OneOf([new Terminal("foo"), new Terminal("bar")]),
        want: false,
      },
      "Range and Optional": {
        a: new Range(3, 14),
        b: new Optional(new Terminal("foobar")),
        want: false,
      },
      "Range and Parameter": {
        a: new Range(3, 14),
        b: new Parameter(42),
        want: false,
      },
      "Range and Repeat": {
        a: new Range(3, 14),
        b: new Repeat(new Terminal("foobar"), { min: 0 }),
        want: false,
      },
      "Range and Sequence": {
        a: new Range(3, 14),
        b: new Sequence([new Terminal("foo"), new Terminal("bar")]),
        want: false,
      },
      "Range and Terminal": {
        a: new Range(3, 14),
        b: new Terminal("foobar"),
        want: false,
      },

      /* Repeat */
      "Repeat and Repeat, identical": {
        a: new Repeat(new Terminal("foobar"), { min: 0 }),
        b: new Repeat(new Terminal("foobar"), { min: 0 }),
        want: true,
      },
      "Repeat and Repeat, different subject same parameters": {
        a: new Repeat(new Terminal("foobar"), { min: 0 }),
        b: new Repeat(new Terminal("foobaz"), { min: 0 }),
        want: false,
      },
      "Repeat and Repeat, same subject different parameters": {
        a: new Repeat(new Terminal("foobar"), { min: 0 }),
        b: new Repeat(new Terminal("foobar"), { min: 1 }),
        want: false,
      },
      "Repeat and Repeat, different subject and parameters": {
        a: new Repeat(new Terminal("foobar"), { min: 0 }),
        b: new Repeat(new Terminal("foobaz"), { min: 1 }),
        want: false,
      },
      "Repeat with constraint and Repeat": {
        a: new Repeat(new Terminal("foobar"), { min: 0 }).withConstraint(
          new Not(["bar"]),
        ),
        b: new Repeat(new Terminal("foobar"), { min: 0 }),
        want: false,
      },
      "Repeat and Repeat with constraint": {
        a: new Repeat(new Terminal("foobar"), { min: 0 }),
        b: new Repeat(new Terminal("foobar"), { min: 0 }).withConstraint(
          new Not(["bar"]),
        ),
        want: false,
      },
      "Repeat with constraint and Repeat with constraint, identical": {
        a: new Repeat(new Terminal("foobar"), { min: 0 }).withConstraint(
          new Not(["bar"]),
        ),
        b: new Repeat(new Terminal("foobar"), { min: 0 }).withConstraint(
          new Not(["bar"]),
        ),
        want: true,
      },
      "Repeat with constraint and Repeat with constraint, different": {
        a: new Repeat(new Terminal("foobar"), { min: 0 }).withConstraint(
          new Not(["bar"]),
        ),
        b: new Repeat(new Terminal("foobar"), { min: 0 }).withConstraint(
          new Not(["baz"]),
        ),
        want: false,
      },
      "Repeat and Apply": {
        a: new Repeat(new Terminal("foobar"), { min: 0 }),
        b: new Apply("Foobar"),
        want: false,
      },
      "Repeat and External": {
        a: new Repeat(new Terminal("foobar"), { min: 0 }),
        b: new External(42),
        want: false,
      },
      "Repeat and OneOf": {
        a: new Repeat(new Terminal("foobar"), { min: 0 }),
        b: new OneOf([new Terminal("foo"), new Terminal("bar")]),
        want: false,
      },
      "Repeat and Optional": {
        a: new Repeat(new Terminal("foobar"), { min: 0 }),
        b: new Optional(new Terminal("foobar")),
        want: false,
      },
      "Repeat and Parameter": {
        a: new Repeat(new Terminal("foobar"), { min: 0 }),
        b: new Parameter(42),
        want: false,
      },
      "Repeat and Range": {
        a: new Repeat(new Terminal("foobar"), { min: 0 }),
        b: new Range(3, 14),
        want: false,
      },
      "Repeat and Sequence": {
        a: new Repeat(new Terminal("foobar"), { min: 0 }),
        b: new Sequence([new Terminal("foo"), new Terminal("bar")]),
        want: false,
      },
      "Repeat and Terminal": {
        a: new Repeat(new Terminal("foobar"), { min: 0 }),
        b: new Terminal("foobar"),
        want: false,
      },

      /* Sequence */
      "Sequence and Sequence, identical": {
        a: new Sequence([new Terminal("foo"), new Terminal("bar")]),
        b: new Sequence([new Terminal("foo"), new Terminal("bar")]),
        want: true,
      },
      "Sequence and Sequence, different": {
        a: new Sequence([new Terminal("foo"), new Terminal("bar")]),
        b: new Sequence([new Terminal("foo"), new Terminal("baz")]),
        want: false,
      },
      "Sequence with constraint and Sequence": {
        a: new Sequence([
          new Terminal("foo"),
          new Terminal("bar"),
        ]).withConstraint(new Not(["bar"])),
        b: new Sequence([new Terminal("foo"), new Terminal("bar")]),
        want: false,
      },
      "Sequence and Sequence with constraint": {
        a: new Sequence([new Terminal("foo"), new Terminal("bar")]),
        b: new Sequence([
          new Terminal("foo"),
          new Terminal("bar"),
        ]).withConstraint(new Not(["bar"])),
        want: false,
      },
      "Sequence with constraint and Sequence with constraint, identical": {
        a: new Sequence([
          new Terminal("foo"),
          new Terminal("bar"),
        ]).withConstraint(new Not(["bar"])),
        b: new Sequence([
          new Terminal("foo"),
          new Terminal("bar"),
        ]).withConstraint(new Not(["bar"])),
        want: true,
      },
      "Sequence with constraint and Sequence with constraint, different": {
        a: new Sequence([
          new Terminal("foo"),
          new Terminal("bar"),
        ]).withConstraint(new Not(["bar"])),
        b: new Sequence([
          new Terminal("foo"),
          new Terminal("bar"),
        ]).withConstraint(new Not(["baz"])),
        want: false,
      },
      "Sequence and Apply": {
        a: new Sequence([new Terminal("foo"), new Terminal("bar")]),
        b: new Apply("Foobar"),
        want: false,
      },
      "Sequence and External": {
        a: new Sequence([new Terminal("foo"), new Terminal("bar")]),
        b: new External(42),
        want: false,
      },
      "Sequence and OneOf": {
        a: new Sequence([new Terminal("foo"), new Terminal("bar")]),
        b: new OneOf([new Terminal("foo"), new Terminal("bar")]),
        want: false,
      },
      "Sequence and Optional": {
        a: new Sequence([new Terminal("foo"), new Terminal("bar")]),
        b: new Optional(new Terminal("foobar")),
        want: false,
      },
      "Sequence and Parameter": {
        a: new Sequence([new Terminal("foo"), new Terminal("bar")]),
        b: new Parameter(42),
        want: false,
      },
      "Sequence and Range": {
        a: new Sequence([new Terminal("foo"), new Terminal("bar")]),
        b: new Range(3, 14),
        want: false,
      },
      "Sequence and Repeat": {
        a: new Sequence([new Terminal("foo"), new Terminal("bar")]),
        b: new Repeat(new Terminal("foobar"), { min: 1 }),
        want: false,
      },
      "Sequence and Terminal": {
        a: new Sequence([new Terminal("foo"), new Terminal("bar")]),
        b: new Terminal("foobar"),
        want: false,
      },

      /* Terminal */
      "Terminal and Terminal, identical": {
        a: new Terminal("foobar"),
        b: new Terminal("foobar"),
        want: true,
      },
      "Terminal and Terminal, different": {
        a: new Terminal("foobar"),
        b: new Terminal("foobaz"),
        want: false,
      },
      "Terminal with constraint and Terminal": {
        a: new Terminal("foobar").withConstraint(new Not(["bar"])),
        b: new Terminal("foobar"),
        want: false,
      },
      "Terminal and Terminal with constraint": {
        a: new Terminal("foobar"),
        b: new Terminal("foobar").withConstraint(new Not(["bar"])),
        want: false,
      },
      "Terminal with constraint and Terminal with constraint, identical": {
        a: new Terminal("foobar").withConstraint(new Not(["bar"])),
        b: new Terminal("foobar").withConstraint(new Not(["bar"])),
        want: true,
      },
      "Terminal with constraint and Terminal with constraint, different": {
        a: new Terminal("foobar").withConstraint(new Not(["bar"])),
        b: new Terminal("foobar").withConstraint(new Not(["baz"])),
        want: false,
      },
      "Terminal and Apply": {
        a: new Terminal("foobar"),
        b: new Apply("Foobar"),
        want: false,
      },
      "Terminal and External": {
        a: new Terminal("foobar"),
        b: new External(42),
        want: false,
      },
      "Terminal and OneOf": {
        a: new Terminal("foobar"),
        b: new OneOf([new Terminal("foo"), new Terminal("bar")]),
        want: false,
      },
      "Terminal and Optional": {
        a: new Terminal("foobar"),
        b: new Optional(new Terminal("foobar")),
        want: false,
      },
      "Terminal and Parameter": {
        a: new Terminal("foobar"),
        b: new Parameter(42),
        want: false,
      },
      "Terminal and Range": {
        a: new Terminal("foobar"),
        b: new Range(3, 14),
        want: false,
      },
      "Terminal and Repeat": {
        a: new Terminal("foobar"),
        b: new Repeat(new Terminal("foobar"), { min: 1 }),
        want: false,
      },
      "Terminal and Sequence": {
        a: new Terminal("foobar"),
        b: new Sequence([new Terminal("foo"), new Terminal("bar")]),
        want: false,
      },
    };

    for (const [name, testcase] of Object.entries(testdata)) {
      test(name, () => {
        const { a, b, want } = testcase;
        assert.equal(a.equals(b), want);
      });
    }

    test("return type", async () => {
      await fc.assert(
        fc.property(
          fc.tuple(arbitrary.term(), arbitrary.term()),
          ([term1, term2]) => {
            const result = term1.equals(term2);
            assert.equal(typeof result, "boolean");
          },
        ),
      );
    });

    test("symmetric", async () => {
      await fc.assert(
        fc.property(
          fc.oneof(
            fc.tuple(arbitrary.term(), arbitrary.term()),
            arbitrary.term().map((term) => [term, term]),
          ),
          ([term1, term2]) => {
            assert.equal(term1.equals(term2), term2.equals(term1));
          },
        ),
      );
    });
  });

  suite("properties", () => {
    suite("get", () => {
      const testdata = {
        /* Apply */
        "Apply#constraint, default": {
          subject: new Apply("Foobar"),
          property: "constraint",
          assert: (got) => assert.ok(got.equals(new None())),
        },
        "Apply#constraint, set": {
          subject: new Apply("Foobar").withConstraint(new Not(["foobar"])),
          property: "constraint",
          assert: (got) => assert.ok(got.equals(new Not(["foobar"]))),
        },
        "Apply#identifier": {
          subject: new Apply("Foobar"),
          property: "identifier",
          assert: (got) => assert.equal(got, "Foobar"),
        },

        /* External */
        "External#constraint, default": {
          subject: new External(42),
          property: "constraint",
          assert: (got) => assert.ok(got.equals(new None())),
        },
        "External#constraint, set": {
          subject: new External(67).withConstraint(new Not(["foobar"])),
          property: "constraint",
          assert: (got) => assert.ok(got.equals(new Not(["foobar"]))),
        },
        "External#identifier": {
          subject: new External(3.14),
          property: "identifier",
          assert: (got) => assert.equal(got, 3.14),
        },

        /* OneOf */
        "OneOf#constraint, default": {
          subject: new OneOf([new Terminal("foo"), new Terminal("bar")]),
          property: "constraint",
          assert: (got) => assert.ok(got.equals(new None())),
        },
        "OneOf#constraint, set": {
          subject: new OneOf([
            new Terminal("foo"),
            new Terminal("bar"),
          ]).withConstraint(new Not(["foobar"])),
          property: "constraint",
          assert: (got) => assert.ok(got.equals(new Not(["foobar"]))),
        },
        "OneOf#constants": {
          subject: new OneOf([new Terminal("foo"), new Terminal("bar")]),
          property: "options",
          assert: (got) => {
            assert.equal(got.length, 2);
            assert.ok(got[0].equals(new Terminal("foo")));
            assert.ok(got[1].equals(new Terminal("bar")));
          },
        },

        /* Optional */
        "Optional#constraint, default": {
          subject: new Optional(new Terminal("foobar")),
          property: "constraint",
          assert: (got) => assert.ok(got.equals(new None())),
        },
        "Optional#constraint, default": {
          subject: new Optional(new Terminal("foobar")).withConstraint(
            new Not(["foobar"]),
          ),
          property: "constraint",
          assert: (got) => assert.ok(got.equals(new Not(["foobar"]))),
        },
        "Optional#constant": {
          subject: new Optional(new Terminal("foobar")),
          property: "option",
          assert: (got) => assert.ok(got.equals(new Terminal("foobar"))),
        },

        /* Parameter */
        "Parameter#constraint, default": {
          subject: new Parameter(42),
          property: "constraint",
          assert: (got) => assert.ok(got.equals(new None())),
        },
        "Parameter#constraint, default": {
          subject: new Parameter(42).withConstraint(new Not(["foobar"])),
          property: "constraint",
          assert: (got) => assert.ok(got.equals(new Not(["foobar"]))),
        },
        "Parameter#constant": {
          subject: new Parameter(42),
          property: "index",
          assert: (got) => assert.equal(got, 42),
        },

        /* Range */
        "Range#constraint, default": {
          subject: new Range(3, 14),
          property: "constraint",
          assert: (got) => assert.ok(got.equals(new None())),
        },
        "Range#constraint, set": {
          subject: new Range(3, 14).withConstraint(new Not(["a"])),
          property: "constraint",
          assert: (got) => assert.ok(got.equals(new Not(["a"]))),
        },
        "Range#range": {
          subject: new Range(3, 14),
          property: "range",
          assert: (got) => assert.deepEqual(got, { start: 3, end: 14 }),
        },

        /* Repeat */
        "Repeat#constraint, default": {
          subject: new Repeat(new Terminal("foobar"), { min: 0 }),
          property: "constraint",
          assert: (got) => assert.ok(got.equals(new None())),
        },
        "Repeat#constraint, set": {
          subject: new Repeat(new Terminal("foobar"), {
            min: 0,
          }).withConstraint(new Not(["foobar"])),
          property: "constraint",
          assert: (got) => assert.ok(got.equals(new Not(["foobar"]))),
        },
        "Repeat#parameters": {
          subject: new Repeat(new Terminal("foobar"), { min: 1 }),
          property: "parameters",
          assert: (got) => assert.deepEqual(got, { min: 1 }),
        },
        "Repeat#subject": {
          subject: new Repeat(new Terminal("foobar"), { min: 2 }),
          property: "subject",
          assert: (got) => assert.ok(got.equals(new Terminal("foobar"))),
        },

        /* Sequence */
        "Sequence#constraint, default": {
          subject: new Sequence([new Terminal("foo"), new Terminal("bar")]),
          property: "constraint",
          assert: (got) => assert.ok(got.equals(new None())),
        },
        "Sequence#constraint, set": {
          subject: new Sequence([
            new Terminal("foo"),
            new Terminal("bar"),
          ]).withConstraint(new Not(["foobar"])),
          property: "constraint",
          assert: (got) => assert.ok(got.equals(new Not(["foobar"]))),
        },
        "Sequence#subjects": {
          subject: new Sequence([new Terminal("foo"), new Terminal("bar")]),
          property: "subjects",
          assert: (got) => {
            assert.equal(got.length, 2);
            assert.ok(got[0].equals(new Terminal("foo")));
            assert.ok(got[1].equals(new Terminal("bar")));
          },
        },

        /* Terminal */
        "Terminal#constraint, default": {
          subject: new Terminal("foobar"),
          property: "constraint",
          assert: (got) => assert.ok(got.equals(new None())),
        },
        "Terminal#constraint, set": {
          subject: new Terminal("foobar").withConstraint(new Not(["foobar"])),
          property: "constraint",
          assert: (got) => assert.ok(got.equals(new Not(["foobar"]))),
        },
        "Terminal#subjects": {
          subject: new Terminal("foobar"),
          property: "term",
          assert: (got) => assert.equal(got, "foobar"),
        },
      };

      for (const [name, testcase] of Object.entries(testdata)) {
        // eslint-disable-next-line test/require-assertion
        test(name, () => {
          const { assert, property, subject } = testcase;
          assert(subject[property]);
        });
      }
    });

    suite("set", () => {
      const testdata = {
        /* Apply */
        "Apply#constraint": {
          subject: new Apply("Foobar"),
          property: "constraint",
          value: new None(),
          want: /^TypeError: Cannot set property constraint /,
        },
        "Apply#identifier": {
          subject: new Apply("Foobar"),
          property: "identifier",
          value: "Foobaz",
          want: /^TypeError: Cannot set property identifier /,
        },

        /* External */
        "External#constraint": {
          subject: new External(42),
          property: "constraint",
          value: new None(),
          want: /^TypeError: Cannot set property constraint /,
        },
        "External#identifier": {
          subject: new External(67),
          property: "identifier",
          value: "Foobaz",
          want: /^TypeError: Cannot set property identifier /,
        },

        /* OneOf */
        "OneOf#constraint": {
          subject: new OneOf([new Terminal("foo"), new Terminal("bar")]),
          property: "constraint",
          value: new None(),
          want: /^TypeError: Cannot set property constraint /,
        },
        "OneOf#options": {
          subject: new OneOf([new Terminal("foo"), new Terminal("bar")]),
          property: "options",
          value: [new Terminal("foo"), new Terminal("baz")],
          want: /^TypeError: Cannot set property options /,
        },

        /* Optional */
        "Optional#constraint": {
          subject: new Optional(new Terminal("foobar")),
          property: "constraint",
          value: new None(),
          want: /^TypeError: Cannot set property constraint /,
        },
        "Optional#option": {
          subject: new Optional(new Terminal("foobar")),
          property: "option",
          value: new Terminal("foobaz"),
          want: /^TypeError: Cannot set property option /,
        },

        /* Parameter */
        "Parameter#constraint": {
          subject: new Parameter(42).withConstraint(new Not(["foobar"])),
          property: "constraint",
          value: new None(),
          want: /^TypeError: Cannot set property constraint /,
        },
        "Parameter#constant": {
          subject: new Parameter(6),
          property: "index",
          value: 7,
          want: /^TypeError: Cannot set property index /,
        },

        /* Range */
        "Range#constraint": {
          subject: new Range(3, 14),
          property: "constraint",
          value: new None(),
          want: /^TypeError: Cannot set property constraint /,
        },
        "Range#range": {
          subject: new Range(3, 14),
          property: "range",
          value: { start: 6, end: 7 },
          want: /^TypeError: Cannot set property range /,
        },

        /* Repeat */
        "Repeat#constraint": {
          subject: new Repeat(new Terminal("foobar"), { min: 0 }),
          property: "constraint",
          value: new None(),
          want: /^TypeError: Cannot set property constraint /,
        },
        "Repeat#parameters": {
          subject: new Repeat(new Terminal("foobar"), { min: 1 }),
          property: "parameters",
          value: { min: 0 },
          want: /^TypeError: Cannot set property parameters /,
        },
        "Repeat#subject": {
          subject: new Repeat(new Terminal("foobar"), { min: 2 }),
          property: "subject",
          value: new Terminal("foobaz"),
          want: /^TypeError: Cannot set property subject /,
        },

        /* Sequence */
        "Sequence#constraint": {
          subject: new Sequence([new Terminal("foobar")]),
          property: "constraint",
          value: new None(),
          want: /^TypeError: Cannot set property constraint /,
        },
        "Sequence#subjects": {
          subject: new Sequence([new Terminal("foobar")]),
          property: "subjects",
          value: [new Terminal("foobaz")],
          want: /^TypeError: Cannot set property subjects /,
        },

        /* Terminal */
        "Terminal#constraint": {
          subject: new Terminal("foobar"),
          property: "constraint",
          value: new None(),
          want: /^TypeError: Cannot set property constraint /,
        },
        "Terminal#term": {
          subject: new Terminal("foobar"),
          property: "term",
          value: "foobaz",
          want: /^TypeError: Cannot set property term /,
        },
      };

      for (const [name, testcase] of Object.entries(testdata)) {
        test(name, () => {
          const { property, subject, value, want } = testcase;
          assert.throws(() => {
            subject[property] = value;
          }, want);
        });
      }
    });
  });
});
