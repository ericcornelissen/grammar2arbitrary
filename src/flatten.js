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
  const depth = depther(rules);

  const result = new Map();
  for (let [name, rule] of rules.entries()) {
    result.set(name, inline(rule, depth(rule)));
  }

  return result;
}

export function inliner(rules) {
  assert(arguments.length === 1);
  assert(rules instanceof Map);
  assert(rules.keys().every((key) => typeof key === "string"));
  assert(rules.values().every((value) => value instanceof Term));
  function flatten(rule, seen, n) {
    assert(arguments.length === 3);
    assert(rule instanceof Term);
    assert(Array.isArray(seen));
    assert(seen.length >= 0);
    assert(seen.every((entry) => typeof entry === "string"));
    assert(Number.isFinite(n));
    assert(n >= 0);
    if (n === 0) return rule;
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

        const flattened = flatten(target, [identifier, ...seen], n - 1);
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
        const options = rule.options.map((rule) => flatten(rule, seen, n));
        return new OneOf(options).withConstraint(constraint);
      }
      case rule instanceof Optional: {
        const constraint = rule.constraint;
        const option = flatten(rule.option, seen, n);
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
        const subject = flatten(rule.subject, seen, n);
        return new Repeat(subject, parameters).withConstraint(constraint);
      }
      case rule instanceof Sequence: {
        const constraint = rule.constraint;
        const subjects = rule.subjects.map((rule) => flatten(rule, seen, n));
        return new Sequence(subjects).withConstraint(constraint);
      }
      case rule instanceof Terminal: {
        return rule;
      }
    }
    assert(false);
  }

  function seenFor(query) {
    assert(arguments.length === 1);
    assert(query instanceof Term);
    for (const [name, rule] of rules.entries()) {
      if (rule.equals(query)) {
        return [name];
      }
    }
    return [];
  }

  return (rule, n) => flatten(rule, seenFor(rule), n);
}

export function depther(rules) {
  assert(arguments.length === 1);
  assert(rules instanceof Map);
  assert(rules.keys().every((key) => typeof key === "string"));
  assert(rules.values().every((value) => value instanceof Term));
  function depth(rule, seen) {
    assert(arguments.length === 2);
    assert(rule instanceof Term);
    assert(Array.isArray(seen));
    assert(seen.length >= 0);
    assert(seen.every((entry) => typeof entry === "string"));
    switch (true) {
      case rule instanceof Apply: {
        const identifier = rule.identifier;
        if (seen.includes(identifier)) {
          return 0;
        }

        const target = rules.get(identifier);
        const result = 1 + depth(target, [identifier, ...seen]);
        return result;
      }
      case rule instanceof External: {
        return 0;
      }
      case rule instanceof OneOf: {
        const results = rule.options.map((rule) => depth(rule, seen));
        const result = Math.max(...results);
        return result;
      }
      case rule instanceof Optional: {
        const result = depth(rule.option, seen);
        return result;
      }
      case rule instanceof Parameter: {
        return 0;
      }
      case rule instanceof Range: {
        return 0;
      }
      case rule instanceof Repeat: {
        const result = depth(rule.subject, seen);
        return result;
      }
      case rule instanceof Sequence: {
        const results = rule.subjects.map((rule) => depth(rule, seen));
        const result = Math.max(...results);
        return result;
      }
      case rule instanceof Terminal: {
        return 0;
      }
    }
    assert(false);
  }

  function seenFor(query) {
    assert(arguments.length === 1);
    assert(query instanceof Term);
    for (const [name, rule] of rules.entries()) {
      if (rule.equals(query)) {
        return [name];
      }
    }
    return [];
  }

  return (rule) => depth(rule, seenFor(rule));
}
