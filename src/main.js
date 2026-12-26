// SPDX-License-Identifier: Apache-2.0

import { toModule } from "./codegen.js";
import { ohm2arbitrary } from "./ohm.js";
import { optimize } from "./optimize.js";
import { prune } from "./prune.js";

export function grammer2arbitrary({ baseRules, exportName, level, raw }) {
  let rules = parseGrammar(raw);
  validate({ baseRules, level, rules });
  if (level > 1) rules = optimize(rules);
  if (level > 0) rules = prune({ baseRules, rules });
  const code = toModule({ baseRules, exportName, rules });
  return code;
}

function parseGrammar(raw) {
  return ohm2arbitrary(raw);
}

function validate({ baseRules, level, rules }) {
  if (!baseRules.every((baseRule) => rules.has(baseRule))) {
    throw new Error(`Not all bases are in the grammar.

Available rule(s): ${Array.from(rules.keys()).join(", ")}
Specified base(s): ${baseRules.join(", ")}`);
  }

  if (level < 0 || level > 2 || Number.isNaN(level)) {
    throw new Error(`Optimization level must be 0, 1, or 2 (got ${level})`);
  }
}
