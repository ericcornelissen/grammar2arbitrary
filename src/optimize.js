// SPDX-License-Identifier: Apache-2.0

import assert from "node:assert";

import { None } from "./constraints.js";
import {
  Apply,
  External,
  OneOf,
  Optional,
  Range,
  Repeat,
  Sequence,
  Terminal,
} from "./terms.js";

export function optimize(rule, all) {
  switch (true) {
    case rule instanceof Apply: {
      return rule;
    }
    case rule instanceof External: {
      return rule;
    }
    case rule instanceof OneOf: {
      const constraint = rule.constraint;
      const subjects = rule.options.map((option) => optimize(option, all));
      return new OneOf(subjects).withConstraint(constraint);
    }
    case rule instanceof Optional: {
      const constraint = rule.constraint;

      let subject = rule.option;
      while (subject instanceof Optional) {
        subject = subject.option;
      }
      subject = optimize(subject, all);

      return new Optional(subject).withConstraint(constraint);
    }
    case rule instanceof Range: {
      return rule;
    }
    case rule instanceof Repeat: {
      const constraint = rule.constraint;
      const parameters = rule.parameters;
      const subject = optimize(rule.subject, all);
      return new Repeat(subject, parameters).withConstraint(constraint);
    }
    case rule instanceof Sequence: {
      if (rule.subjects.length === 1) {
        return optimize(rule.subjects[0], all);
      }

      const flattened = [];
      for (const subject of rule.subjects) {
        if (
          subject instanceof Apply &&
          all.get(subject.identifier) instanceof Sequence
        ) {
          flattened.push(...all.get(subject.identifier).subjects);
        } else if (subject instanceof Sequence) {
          flattened.push(...subject.subjects);
        } else {
          flattened.push(subject);
        }
      }

      const subjects = [];
      let [previous, current] = [];
      for (current of flattened) {
        if (previous) {
          const merged = merge(
            previous instanceof Apply ? all.get(previous.identifier) : previous,
            current,
          );
          if (merged) {
            current = merged;
          } else {
            subjects.push(previous);
          }
        }

        previous = current;
      }
      subjects.push(current);

      const optimized = new Sequence(subjects);
      if (rule.equals(optimized)) {
        return rule;
      } else {
        return optimize(optimized, all);
      }
    }
    case rule instanceof Terminal: {
      return rule;
    }
    default:
      assert(false);
  }
}

function merge(a, b) {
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
    default:
      assert(false);
  }
}
