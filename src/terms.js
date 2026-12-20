// SPDX-License-Identifier: Apache-2.0

import assert from "node:assert";

import { Constraint, None } from "./constraints.js";

const secret = Symbol();

export class Term {
  #constraint;

  constructor(password) {
    assert(password === secret);

    this.#constraint = new None();
  }

  get constraint() {
    return this.#constraint;
  }

  equals(that) {
    assert(arguments.length === 1);
    return this.#constraint.equals(that.#constraint);
  }

  withConstraint(constraint) {
    assert(constraint instanceof Constraint);
    assert(this.#constraint instanceof None);

    this.#constraint = constraint;
    return this;
  }
}

export class Apply extends Term {
  #arguments;
  #identifier;

  constructor(identifier, args = []) {
    super(secret);

    assert(typeof identifier === "string");
    assert(Array.isArray(args));
    assert(args.every((t) => t instanceof Term));

    this.#arguments = args;
    this.#identifier = identifier;
  }

  get arguments() {
    return this.#arguments;
  }

  get identifier() {
    return this.#identifier;
  }

  clone() {
    assert(arguments.length === 0);
    return new Apply(this.#identifier, this.#arguments).withConstraint(
      this.constraint,
    );
  }

  equals(that) {
    assert(arguments.length === 1);
    return (
      that instanceof Apply &&
      this.#arguments.every((t, i) => t.equals(that.arguments[i])) &&
      this.#identifier === that.#identifier &&
      super.equals(that)
    );
  }
}

export class External extends Term {
  #identifier;

  constructor(identifier) {
    super(secret);

    assert(typeof identifier === "number" && Number.isFinite(identifier));

    this.#identifier = identifier;
  }

  get identifier() {
    return this.#identifier;
  }

  clone() {
    assert(arguments.length === 0);
    return new External(this.#identifier).withConstraint(this.constraint);
  }

  equals(that) {
    assert(arguments.length === 1);
    return (
      that instanceof External &&
      this.#identifier === that.#identifier &&
      super.equals(that)
    );
  }
}

export class OneOf extends Term {
  #options;

  constructor(options) {
    super(secret);

    assert(Array.isArray(options));
    assert(options.length > 0);
    assert(options.every((option) => option instanceof Term));

    this.#options = options;
  }

  get options() {
    return this.#options;
  }

  clone() {
    assert(arguments.length === 0);
    return new OneOf(this.#options).withConstraint(this.constraint);
  }

  equals(that) {
    assert(arguments.length === 1);
    return (
      that instanceof OneOf &&
      this.#options.length === that.#options.length &&
      this.#options.every((option, index) =>
        option.equals(that.#options[index]),
      ) &&
      super.equals(that)
    );
  }
}

export class Optional extends Term {
  #option;

  constructor(option) {
    super(secret);

    assert(option instanceof Term);

    this.#option = option;
  }

  get option() {
    return this.#option;
  }

  clone() {
    assert(arguments.length === 0);
    return new Optional(this.#option).withConstraint(this.constraint);
  }

  equals(that) {
    assert(arguments.length === 1);
    return (
      that instanceof Optional &&
      this.#option.equals(that.#option) &&
      super.equals(that)
    );
  }
}

export class Parameter extends Term {
  #index;

  constructor(index) {
    super(secret);

    assert(arguments.length === 1);
    assert(Number.isFinite(index));

    this.#index = index;
  }

  get index() {
    return this.#index;
  }

  clone() {
    assert(arguments.length === 0);
    return new Parameter(this.#index).withConstraint(this.constraint);
  }

  equals(that) {
    assert(arguments.length === 1);
    return (
      that instanceof Parameter &&
      this.#index === that.#index &&
      super.equals(that)
    );
  }
}

export class Range extends Term {
  #start;
  #end;

  constructor(start, end) {
    super(secret);

    assert(typeof start === "number" && Number.isFinite(start));
    assert(typeof end === "number" && Number.isFinite(end));
    assert(start < end);

    this.#start = start;
    this.#end = end;
  }

  get range() {
    return {
      start: this.#start,
      end: this.#end,
    };
  }

  clone() {
    assert(arguments.length === 0);
    return new Range(this.#start, this.#end).withConstraint(this.constraint);
  }

  equals(that) {
    assert(arguments.length === 1);
    return (
      that instanceof Range &&
      this.#start === that.#start &&
      this.#end === that.#end &&
      super.equals(that)
    );
  }
}

export class Repeat extends Term {
  #min;
  #subject;

  constructor(subject, { min }) {
    super(secret);

    assert(subject instanceof Term);
    assert(typeof min === "number" && Number.isFinite(min));

    this.#min = min;
    this.#subject = subject;
  }

  get parameters() {
    return { min: this.#min };
  }

  get subject() {
    return this.#subject;
  }

  clone() {
    assert(arguments.length === 0);
    return new Repeat(this.#subject, this.parameters).withConstraint(
      this.constraint,
    );
  }

  equals(that) {
    assert(arguments.length === 1);
    return (
      that instanceof Repeat &&
      this.#min === that.#min &&
      this.#subject.equals(that.#subject) &&
      super.equals(that)
    );
  }
}

export class Sequence extends Term {
  #subjects;

  constructor(subjects) {
    super(secret);

    assert(Array.isArray(subjects));
    assert(subjects.length > 0);
    assert(subjects.every((subject) => subject instanceof Term));

    this.#subjects = subjects;
  }

  get subjects() {
    return this.#subjects;
  }

  clone() {
    assert(arguments.length === 0);
    return new Sequence(this.#subjects).withConstraint(this.constraint);
  }

  equals(that) {
    assert(arguments.length === 1);
    return (
      that instanceof Sequence &&
      this.#subjects.length === that.#subjects.length &&
      this.#subjects.every((option, index) =>
        option.equals(that.#subjects[index]),
      ) &&
      super.equals(that)
    );
  }
}

export class Terminal extends Term {
  #term;

  constructor(term) {
    super(secret);

    assert(typeof term === "string");

    this.#term = term;
  }

  get term() {
    return this.#term;
  }

  clone() {
    assert(arguments.length === 0);
    return new Terminal(this.#term).withConstraint(this.constraint);
  }

  equals(that) {
    assert(arguments.length === 1);
    return (
      that instanceof Terminal &&
      this.#term === that.#term &&
      super.equals(that)
    );
  }
}

export function isParametric(term) {
  assert(term instanceof Term);
  switch (true) {
    case term instanceof Apply:
      return term.arguments.some(isParametric);
    case term instanceof External:
      return false;
    case term instanceof OneOf:
      return term.options.some(isParametric);
    case term instanceof Optional:
      return isParametric(term.option);
    case term instanceof Parameter:
      return true;
    case term instanceof Range:
      return false;
    case term instanceof Repeat:
      return isParametric(term.subject);
    case term instanceof Sequence:
      return term.subjects.some(isParametric);
    case term instanceof Terminal:
      return false;
  }
  assert(false);
}
