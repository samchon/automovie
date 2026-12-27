import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareInspectionPatterns } from "./prepareInspectionPatterns";

test("compiles each pattern once for all paths, and none that no path asks", (): void => {
  // Compiling a pattern has to read it, so its reads bound its compilations.
  const compiled: string[] = [];
  const patterns: string[] = [];
  for (const [at, pattern] of ["hero/arm", "lamp", ""].entries())
    Object.defineProperty(patterns, at, {
      get: (): string => {
        compiled.push(pattern);
        return pattern;
      },
    });
  const selects = prepareInspectionPatterns(patterns);
  assert.deepEqual(compiled, []);
  const paths: readonly [string, string][] = [
    ["hero/arm/hand", "hero/arm/hand"],
    // By the identity that a display name replaced.
    ["set/bulb", "set/lamp"],
    ["hero/arm", "hero/arm"],
  ];
  for (const [path, identity] of paths) assert.equal(selects(path, identity), true);
  assert.deepEqual(compiled, ["hero/arm", "lamp"]);
  // A mixture of the two names is neither path, so the empty pattern is asked too.
  assert.throws((): boolean => selects("set/bulb"), /cannot be empty/u);
});
