// SPDX-License-Identifier: Apache-2.0

import { toArbitrary } from "./arbitraries.js";
import { flatten } from "./flatten.js";
import { ohm2arbitrary } from "./ohm.js";
import { optimize } from "./optimize.js";
import { prune } from "./prune.js";
import { External, isParametric } from "./terms.js";

export function grammer2arbitrary({ baseRules, exportName, level, raw }) {
  let rules = parseGrammar(raw);
  validate({ baseRules, level, rules });
  if (level > 1) rules = optimize(flatten(rules));
  if (level > 0) rules = prune({ baseRules, rules });
  const code = generateSourceCode({ baseRules, exportName, rules });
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

function generateSourceCode({ baseRules, exportName, rules }) {
  const internalRules = Array.from(rules.entries()).filter(
    ([, rule]) => !(rule instanceof External),
  );
  const plainRules = internalRules.filter(([, rule]) => !isParametric(rule));
  const parametricRules = internalRules.filter(([, rule]) =>
    isParametric(rule),
  );
  const externalRules = Array.from(rules.entries()).filter(
    ([, rule]) => rule instanceof External,
  );

  const options = {
    bases: baseRules.map((baseRule) => `tie("${baseRule}")`),
    externals: externalRules.map(
      ([name, rule]) => `["${name}"]: ext[${rule.identifier}]`,
    ),
    externalMap: externalRules.map(
      ([name, rule]) => `[${rule.identifier}]: externals["${name}"]`,
    ),
    name: exportName,
    parametrics: parametricRules
      .map(([name, rule]) => [name, toArbitrary(rule)])
      .map(([name, arbitrary]) => `["${name}"]: (args) => ${arbitrary}`),
    plains: plainRules
      .map(([name, rule]) => [name, toArbitrary(rule)])
      .map(([name, arbitrary]) => `["${name}"]: ${arbitrary}`),
  };

  let arbitrary;
  switch (true) {
    case options.parametrics.length === 0 && options.externals.length === 0:
      arbitrary = plainOnly(options);
      break;
    case options.parametrics.length === 0 && options.externals.length !== 0:
      arbitrary = plainAndExternal(options);
      break;
    case options.parametrics.length !== 0 && options.externals.length === 0:
      arbitrary = plainAndParametric(options);
      break;
    case options.parametrics.length !== 0 && options.externals.length !== 0:
      arbitrary = plainParametricAndExternal(options);
      break;
  }

  return `import * as fc from "fast-check";

var DEFAULT_OPTS = { size: "small" };
var arbitrary = Symbol();

${arbitrary}
`;
}

function plainOnly({ bases, name, plains }) {
  return `export function ${name}(opts=DEFAULT_OPTS) {
	return fc.letrec((tie) => {
		return {
			[arbitrary]: fc.oneof(
				{ depthSize: opts.size || DEFAULT_OPTS.size },
				${bases.join(",\n\t\t\t\t")}
			),
			${plains.join(",\n\t\t\t")}
		};
	})[arbitrary];
}`;
}

function plainAndParametric({ bases, name, parametrics, plains }) {
  return `export function ${name}(opts=DEFAULT_OPTS) {
	return fc.letrec((tie) => {
		var par = {
			${parametrics.join(",\n\t\t\t")}
		};
		return {
			[arbitrary]: fc.oneof(
				{ depthSize: opts.size || DEFAULT_OPTS.size },
				${bases.join(",\n\t\t\t\t")}
			),
			${plains.join(",\n\t\t\t")}
		};
	})[arbitrary];
}`;
}

function plainAndExternal({ bases, externals, externalMap, name, plains }) {
  return `export function ${name}(opts=DEFAULT_OPTS, externals) {
	var ext = {
		${externalMap.join(",\n\t\t")}
	};
	return fc.letrec((tie) => {
		return {
			[arbitrary]: fc.oneof(
				{ depthSize: opts.size || DEFAULT_OPTS.size },
				${bases.join(",\n\t\t\t\t")}
			),
			${plains.join(",\n\t\t\t")},
			${externals.join(",\n\t\t\t")}
		};
	})[arbitrary];
}`;
}

function plainParametricAndExternal({
  bases,
  externals,
  externalMap,
  name,
  parametrics,
  plains,
}) {
  return `export function ${name}(opts=DEFAULT_OPTS, externals) {
	var ext = {
		${externalMap.join(",\n\t\t")}
	};
	return fc.letrec((tie) => {
		var par = {
			${parametrics.join(",\n\t\t\t")}
		};
		return {
			[arbitrary]: fc.oneof(
				{ depthSize: opts.size || DEFAULT_OPTS.size },
				${bases.join(",\n\t\t\t\t")}
			),
			${plains.join(",\n\t\t\t")},
			${externals.join(",\n\t\t\t")}
		};
	})[arbitrary];
}`;
}
