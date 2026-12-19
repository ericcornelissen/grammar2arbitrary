// SPDX-License-Identifier: Apache-2.0

import * as fc from "fast-check";

import { None, Not } from "../../src/constraints.js";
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
} from "../../src/terms.js";

export function constraint() {
  return fc.oneof(
    fc.constant(null).map(() => new None()),
    fc
      .array(fc.string(), { minLength: 1 })
      .map((exclusions) => new Not(exclusions)),
  );
}

export function term() {
  const OUTER = "Outer";
  const INNER = "Inner";

  const APPLY = "Apply";
  const EXTERNAL = "External";
  const ONE_OF = "OneOf";
  const OPTIONAL = "Optional";
  const PARAMETER = "Parameter";
  const RANGE = "Range";
  const REPEAT = "Repeat";
  const SEQUENCE = "Sequence";
  const TERMINAL = "Terminal";

  const withConstraint = (arbitrary) =>
    fc.oneof(
      arbitrary,
      fc
        .tuple(arbitrary, constraint())
        .map(([term, constraint]) => term.withConstraint(constraint)),
    );

  return fc.letrec((tie) => ({
    [OUTER]: fc.oneof(tie(INNER), withConstraint(tie(EXTERNAL))),
    [INNER]: withConstraint(
      fc.oneof(
        tie(APPLY),
        tie(ONE_OF),
        tie(OPTIONAL),
        tie(PARAMETER),
        tie(RANGE),
        tie(REPEAT),
        tie(SEQUENCE),
        tie(TERMINAL),
      ),
    ),

    [APPLY]: fc.string().map((identifier) => new Apply(identifier)),
    [EXTERNAL]: fc.integer().map((identifier) => new External(identifier)),
    [ONE_OF]: fc
      .array(tie(INNER), { minLength: 1 })
      .map((options) => new OneOf(options)),
    [OPTIONAL]: tie(INNER).map((option) => new Optional(option)),
    [PARAMETER]: fc.integer().map((index) => new Parameter(index)),
    [RANGE]: fc
      .tuple(fc.integer(), fc.integer())
      .filter(([a, b]) => a !== b)
      .map(([a, b]) => [Math.min(a, b), Math.max(a, b)])
      .map(([start, end]) => new Range(start, end)),
    [REPEAT]: fc
      .record({
        subject: tie(INNER),
        parameters: fc.record({ min: fc.integer() }),
      })
      .map(({ subject, parameters }) => new Repeat(subject, parameters)),
    [SEQUENCE]: fc
      .array(tie(INNER), { minLength: 1 })
      .map((subjects) => new Sequence(subjects)),
    [TERMINAL]: fc.string().map((term) => new Terminal(term)),
  }))[OUTER];
}
