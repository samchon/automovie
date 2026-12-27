import assert from "node:assert/strict";
import { test, vi } from "vitest";

import { prepareInspectionPathMatcher } from "./prepareInspectionPathMatcher";
import { prepareInspectionPatterns } from "./prepareInspectionPatterns";

vi.mock("./prepareInspectionPathMatcher", async (load) => {
  const actual: typeof import("./prepareInspectionPathMatcher") = await load();
  return {
    prepareInspectionPathMatcher: vi.fn(actual.prepareInspectionPathMatcher),
  };
});

test("compiles each pattern once for all paths, and none that no path asks", (): void => {
  const compile = vi.mocked(prepareInspectionPathMatcher);
  const selects = prepareInspectionPatterns(["hero/arm", "lamp", ""]);
  assert.equal(compile.mock.calls.length, 0);
  const paths: readonly [string, string][] = [
    ["hero/arm/hand", "hero/arm/hand"],
    // By the identity that a display name replaced.
    ["set/bulb", "set/lamp"],
    ["hero/arm", "hero/arm"],
  ];
  for (const [path, identity] of paths) assert.equal(selects(path, identity), true);
  assert.deepEqual(compile.mock.calls, [["hero/arm"], ["lamp"]]);
  // A mixture of the two names is neither path, so the empty pattern is asked too.
  assert.throws((): boolean => selects("set/bulb"), /cannot be empty/u);
});
