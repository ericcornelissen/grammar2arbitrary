// SPDX-License-Identifier: Apache-2.0

import assert from "node:assert";

import {
  Apply,
  External,
  OneOf,
  Optional,
  Parameter,
  Range,
  Repeat,
  Sequence,
  Term,
  Terminal,
} from "./terms.js";

export function flatten(rules) {
  assert(rules instanceof Map);
  assert(rules.keys().every((key) => typeof key === "string"));
  assert(rules.values().every((value) => value instanceof Term));
  function flatten(rule) {
    assert(rule instanceof Term);
    switch (true) {
      case rule instanceof Apply: {
        const constraint = rule.constraint;
        const identifier = rule.identifier;
        if (rules.get(identifier) instanceof Apply) {
          return rules.get(identifier).withConstraint(constraint);
        }

        return rule;
      }
      case rule instanceof External: {
        return rule;
      }
      case rule instanceof OneOf: {
        const constraint = rule.constraint;
        const options = rule.options.map(flatten);
        return new OneOf(options).withConstraint(constraint);
      }
      case rule instanceof Optional: {
        const constraint = rule.constraint;
        const option = flatten(rule.option);
        return new Optional(option).withConstraint(constraint);
      }
      case rule instanceof Parameter: {
        return rule;
      }
      case rule instanceof Range: {
        return rule;
      }
      case rule instanceof Repeat: {
        const constraint = rule.constraint;
        const parameters = rule.parameters;
        const subject = flatten(rule.subject);
        return new Repeat(subject, parameters).withConstraint(constraint);
      }
      case rule instanceof Sequence: {
        const constraint = rule.constraint;
        const subjects = rule.subjects.map(flatten);
        return new Sequence(subjects).withConstraint(constraint);
      }
      case rule instanceof Terminal: {
        return rule;
      }
    }
    assert(false);
  }

  const result = new Map();
  for (let [name, rule] of rules.entries()) {
    result.set(name, flatten(rule));
  }

  return result;
}
