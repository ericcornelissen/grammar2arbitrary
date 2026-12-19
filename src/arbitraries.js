// SPDX-License-Identifier: Apache-2.0

import assert from "node:assert";

import { Constraint, None, Not } from "./constraints.js";
import {
  Apply,
  OneOf,
  Optional,
  Parameter,
  Range,
  Repeat,
  Sequence,
  Term,
  Terminal,
} from "./terms.js";

export function toArbitrary(rule) {
  assert(rule instanceof Term);
  const arbitrary = ruleToArbitrary(rule);
  const constraint = constraintToArbitrary(rule.constraint);
  return `${arbitrary}${constraint}`;
}

function ruleToArbitrary(rule) {
  assert(rule instanceof Term);
  switch (true) {
    case rule instanceof Apply: {
      const identifier = rule.identifier;
      const args = rule.arguments.map(ruleToArbitrary);
      if (args.length === 0) {
        return `tie("${identifier}")`;
      }

      return `fc.tuple(${args.join(",")}).chain(par["${identifier}"])`;
    }
    case rule instanceof OneOf: {
      if (rule.options.every((option) => option instanceof Terminal)) {
        const options = rule.options
          .map((terminal) => terminal.term)
          .map(escapeTerminal)
          .join('","');
        return `fc.constantFrom("${options}")`;
      } else {
        const options = rule.options
          .map((option) => toArbitrary(option))
          .join(",");
        return `fc.oneof(${options})`;
      }
    }
    case rule instanceof Optional: {
      const option = toArbitrary(rule.option);
      return `fc.option(${option},{nil:""})`;
    }
    case rule instanceof Parameter: {
      const index = rule.index;
      return `fc.constant(args[${index}])`;
    }
    case rule instanceof Range: {
      const { start, end } = rule.range;
      return `fc.integer({min:${start},max:${end}}).map(String.fromCharCode)`;
    }
    case rule instanceof Repeat: {
      const { min } = rule.parameters;
      const subject = toArbitrary(rule.subject);
      return `fc.array(${subject},{minLength:${min}}).map(array=>array.join(""))`;
    }
    case rule instanceof Sequence: {
      const subjects = rule.subjects
        .map((subject) => toArbitrary(subject))
        .join(",");
      return `fc.tuple(${subjects}).map(array=>array.join(""))`;
    }
    case rule instanceof Terminal: {
      const value = escapeTerminal(rule.term);
      return `fc.constant("${value}")`;
    }
    default: {
      assert(false);
    }
  }
}

function constraintToArbitrary(constraint) {
  assert(constraint instanceof Constraint);
  switch (true) {
    case constraint instanceof None: {
      return "";
    }
    case constraint instanceof Not: {
      const exclusions = constraint.exclusions;
      const array = `["${exclusions.join('","')}"]`;
      return `.filter(string=>!${array}.includes(string))`;
    }
    default: {
      assert(false);
    }
  }
}

function escapeTerminal(term) {
  assert(typeof term === "string");
  return term
    .replaceAll(/(["\\])/g, "\\$1")
    .replaceAll(/\n/g, "\\n")
    .replaceAll(/\r/g, "\\r");
}
