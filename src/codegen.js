// SPDX-License-Identifier: Apache-2.0

import assert from "node:assert";

import { toArbitrary } from "./arbitraries.js";
import { External, isParametric, Term } from "./terms.js";

export function toModule({ baseRules, exportName, rules }) {
  assert(Array.isArray(baseRules));
  assert(baseRules.every((rule) => typeof rule === "string"));
  assert(typeof exportName === "string");
  assert(rules instanceof Map);
  assert(rules.keys().every((key) => typeof key === "string"));
  assert(rules.values().every((value) => value instanceof Term));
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
  assert(Array.isArray(bases));
  assert(bases.every((entry) => typeof entry === "string"));
  assert(typeof name === "string");
  assert(Array.isArray(plains));
  assert(plains.every((entry) => typeof entry === "string"));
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
  assert(Array.isArray(bases));
  assert(bases.every((entry) => typeof entry === "string"));
  assert(typeof name === "string");
  assert(Array.isArray(parametrics));
  assert(parametrics.every((entry) => typeof entry === "string"));
  assert(Array.isArray(plains));
  assert(plains.every((entry) => typeof entry === "string"));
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
  assert(Array.isArray(bases));
  assert(bases.every((entry) => typeof entry === "string"));
  assert(Array.isArray(externals));
  assert(externals.every((entry) => typeof entry === "string"));
  assert(Array.isArray(externalMap));
  assert(externalMap.every((entry) => typeof entry === "string"));
  assert(typeof name === "string");
  assert(Array.isArray(plains));
  assert(plains.every((entry) => typeof entry === "string"));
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
  assert(Array.isArray(bases));
  assert(bases.every((entry) => typeof entry === "string"));
  assert(Array.isArray(externals));
  assert(externals.every((entry) => typeof entry === "string"));
  assert(Array.isArray(externalMap));
  assert(externalMap.every((entry) => typeof entry === "string"));
  assert(typeof name === "string");
  assert(Array.isArray(parametrics));
  assert(parametrics.every((entry) => typeof entry === "string"));
  assert(Array.isArray(plains));
  assert(plains.every((entry) => typeof entry === "string"));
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
