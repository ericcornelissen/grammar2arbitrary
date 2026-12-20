// SPDX-License-Identifier: Apache-2.0

import assert from "node:assert";

import { None } from "./constraints.js";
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
  isParametric,
} from "./terms.js";

export function flatten(rules) {
  assert(arguments.length === 1);
  assert(rules instanceof Map);
  assert(rules.keys().every((key) => typeof key === "string"));
  assert(rules.values().every((value) => value instanceof Term));
  const inline = inliner(rules);
  const result = new Map();
  for (let [name, rule] of rules.entries()) {
    result.set(name, inline(rule, [name]));
  }

  return result;
}

function inliner(rules) {
  assert(arguments.length === 1);
  assert(rules instanceof Map);
  assert(rules.keys().every((key) => typeof key === "string"));
  assert(rules.values().every((value) => value instanceof Term));
  function flatten(rule, seen) {
    assert(arguments.length === 2);
    assert(rule instanceof Term);
    assert(Array.isArray(seen));
    assert(seen.length > 0);
    assert(seen.every((entry) => typeof entry === "string"));
    switch (true) {
      case rule instanceof Apply: {
        const constraint = rule.constraint;
        const identifier = rule.identifier;
        if (seen.includes(identifier)) {
          return rule;
        }

        const target = rules.get(identifier);
        if (isParametric(target)) {
          return rule;
        }

        const flattened = flatten(target, [identifier, ...seen]);
        if (flattened instanceof External) {
          return rule;
        }

        if (constraint instanceof None) {
          return flattened;
        } else if (flattened.constraint instanceof None) {
          return flattened.clone().withConstraint(constraint);
        } else {
          return rule;
        }
      }
      case rule instanceof External: {
        return rule;
      }
      case rule instanceof OneOf: {
        const constraint = rule.constraint;
        const options = rule.options.map((rule) => flatten(rule, seen));
        return new OneOf(options).withConstraint(constraint);
      }
      case rule instanceof Optional: {
        const constraint = rule.constraint;
        const option = flatten(rule.option, seen);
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
        const subject = flatten(rule.subject, seen);
        return new Repeat(subject, parameters).withConstraint(constraint);
      }
      case rule instanceof Sequence: {
        const constraint = rule.constraint;
        const subjects = rule.subjects.map((rule) => flatten(rule, seen));
        return new Sequence(subjects).withConstraint(constraint);
      }
      case rule instanceof Terminal: {
        return rule;
      }
    }
    assert(false);
  }

  function nameFor(query) {
    assert(arguments.length === 1);
    assert(query instanceof Term);
    for (const [name, rule] of rules.entries()) {
      if (rule.equals(query)) {
        return name;
      }
    }
    assert(false);
  }

  return (rule) => flatten(rule, [nameFor(rule)]);
}
