import assert from "node:assert/strict";
import { test } from "vitest";

import * as motions from "../../../index";
import { AutoMovieMotionHumanGrammar } from "./AutoMovieMotionHumanGrammar";

test("every surface of this package that the grammar names is exported, with the member it names", () => {
  const exported: Readonly<Record<string, unknown>> = { ...motions };
  const entries = [...AutoMovieMotionHumanGrammar.axes, ...AutoMovieMotionHumanGrammar.operators];
  const missing: string[] = entries.flatMap(({ name, carriedBy }) =>
    [...carriedBy.matchAll(/\b(AutoMovie\w+)(?:\.(\w+))?/gu)].flatMap(([surface, owner, member]) => {
      const value: unknown = exported[owner!];
      if (value === undefined) return [`${name}: ${surface}`];
      if (member === undefined) return [];
      // A method of a class stands on its prototype.
      const holders: readonly unknown[] = [value, typeof value === "function" ? value.prototype : undefined];
      return holders.some((holder) => holder !== undefined && member in Object(holder)) ? [] : [`${name}: ${surface}`];
    }));
  assert.deepEqual(missing, []);
  for (const entry of entries) assert.ok(entry.carriedBy.length > 0 && entry.says.length > 0, entry.name);
});

test("the grammar names each axis and each operator once", () => {
  for (const list of [AutoMovieMotionHumanGrammar.axes, AutoMovieMotionHumanGrammar.operators])
    assert.equal(new Set(list.map(({ name }) => name)).size, list.length);
});
