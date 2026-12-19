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

export function prune({ baseRules, rules }) {
  assert(Array.isArray(baseRules));
  assert(baseRules.every((value) => typeof value === "string"));
  assert(rules instanceof Map);
  assert(rules.keys().every((key) => typeof key === "string"));
  assert(rules.values().every((value) => value instanceof Term));
  function observe(rule) {
    assert(rule instanceof Term);
    switch (true) {
      case rule instanceof Apply: {
        return [rule.identifier];
      }
      case rule instanceof OneOf: {
        return rule.options.flatMap(observe);
      }
      case rule instanceof Optional: {
        return observe(rule.option);
      }
      case rule instanceof Repeat: {
        return observe(rule.subject);
      }
      case rule instanceof Sequence: {
        return rule.subjects.flatMap(observe);
      }
      case rule instanceof External:
      case rule instanceof Parameter:
      case rule instanceof Range:
      case rule instanceof Terminal: {
        return [];
      }
    }
    assert(false);
  }

  const result = new Map();
  for (const name of baseRules) {
    result.set(name, rules.get(name));
  }

  const queue = [...baseRules];
  while (queue.length > 0) {
    const name = queue.pop();
    const rule = rules.get(name);
    for (const observation of observe(rule)) {
      if (result.has(observation)) {
        continue;
      }

      queue.push(observation);
      result.set(observation, rules.get(observation));
    }
  }

  return result;
}
