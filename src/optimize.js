// SPDX-License-Identifier: Apache-2.0

import assert from "node:assert";

import { None } from "./constraints.js";
import { depther, inliner } from "./flatten.js";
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

export function optimize(rules) {
  assert(rules instanceof Map);
  assert(rules.keys().every((key) => typeof key === "string"));
  assert(rules.values().every((value) => value instanceof Term));
  const optimize = optimizer(rules);
  const result = new Map();
  for (let [name, rule] of rules.entries()) {
    result.set(name, optimize(rule));
  }

  return result;
}

function optimizer(rules) {
  assert(rules instanceof Map);
  assert(rules.keys().every((key) => typeof key === "string"));
  assert(rules.values().every((value) => value instanceof Term));
  const inline = inliner(rules);
  const depth = depther(rules);

  function optimize(rule) {
    assert(rule instanceof Term);
    switch (true) {
      case rule instanceof Apply: {
        return rule;
      }
      case rule instanceof External: {
        return rule;
      }
      case rule instanceof OneOf: {
        for (let i = 0; i < depth(rule); i++) {
          const tmp = inline(rule, i);
          const constraint = tmp.constraint;
          const subjects = tmp.options.map(optimize);
          if (
            subjects.length === 2 &&
            subjects[0] instanceof Apply &&
            subjects[1] instanceof Sequence
          ) {
            const apply = subjects[0];
            const sequence = subjects[1].subjects;
            if (
              sequence.length === 2 &&
              sequence[0].equals(apply) &&
              sequence[1] instanceof Apply &&
              rule.equals(rules.get(sequence[1].identifier))
            ) {
              return new Repeat(apply, { min: 1 }).withConstraint(constraint);
            }
          }
        }

        const constraint = rule.constraint;
        const subjects = rule.options.map(optimize);
        return new OneOf(subjects).withConstraint(constraint);
      }
      case rule instanceof Optional: {
        const constraint = rule.constraint;

        let subject = rule.option;
        while (subject instanceof Optional) {
          subject = subject.option;
        }
        subject = optimize(subject);

        if (
          subject.constraint instanceof None &&
          subject instanceof Repeat &&
          subject.parameters.min === 1
        ) {
          return new Repeat(subject.subject, {
            ...subject.parameters,
            min: 0,
          }).withConstraint(constraint);
        }

        return new Optional(subject).withConstraint(constraint);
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
        const subject = optimize(rule.subject);
        return new Repeat(subject, parameters).withConstraint(constraint);
      }
      case rule instanceof Sequence: {
        const constraint = rule.constraint;
        if (rule.subjects.length === 1) {
          return optimize(rule.subjects[0]).withConstraint(constraint);
        }

        const flattened = [];
        for (const subject of rule.subjects) {
          if (subject instanceof Sequence) {
            flattened.push(...subject.subjects);
          } else {
            flattened.push(subject);
          }
        }

        const subjects = [];
        let [previous, current] = [];
        for (current of flattened) {
          if (previous) {
            const merged = merge(previous, current);
            if (merged) {
              current = merged;
            } else {
              subjects.push(previous);
            }
          }

          previous = current;
        }
        subjects.push(current);

        const optimized = new Sequence(subjects).withConstraint(constraint);
        if (rule.equals(optimized)) {
          return rule;
        } else {
          return optimize(optimized);
        }
      }
      case rule instanceof Terminal: {
        return rule;
      }
    }
    assert(false);
  }

  return (rule) => optimize(rule);
}

function merge(a, b) {
  assert(a instanceof Term);
  assert(b instanceof Term);
  if (!(a.constraint instanceof None) || !(b.constraint instanceof None)) {
    return null;
  }

  switch (true) {
    case a instanceof Apply: {
      return null;
    }
    case a instanceof OneOf: {
      return null;
    }
    case a instanceof Optional: {
      return null;
    }
    case a instanceof Parameter: {
      return null;
    }
    case a instanceof Range: {
      return null;
    }
    case a instanceof Repeat: {
      if (b instanceof Repeat && a.subject.equals(b.subject)) {
        const parameters = {
          min: a.parameters.min + b.parameters.min,
        };
        return new Repeat(a.subject, parameters);
      }

      return null;
    }
    case a instanceof Sequence: {
      return null;
    }
    case a instanceof Terminal: {
      if (b instanceof Terminal) {
        return new Terminal(a.term + b.term);
      }

      return null;
    }
  }
  assert(false);
}
