import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { prepareInspectionPathMatcher } from "./prepareInspectionPathMatcher";

/** Original 2D-table DP reference for glob/path matching. */
function referenceMatch(pattern: string, path: string): boolean {
  const written: string[] = pattern.split("/");
  const segments: string[] = [...written, "**"];
  const tests: (RegExp | null)[] = segments.map((segment: string): RegExp | null =>
    segment === "**"
      ? null
      : new RegExp(
          `^${segment
            .split("*")
            .map((literal: string): string =>
              literal.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
            )
            .join(".*")}$`,
          "s",
        ),
  );
  const names: string[] = path === "" ? [] : path.split("/");
  const reach: boolean[][] = Array.from(
    { length: names.length + 1 },
    (): boolean[] => new Array<boolean>(segments.length + 1).fill(false),
  );
  reach[names.length]![segments.length] = true;
  for (let i: number = names.length; i >= 0; --i)
    for (let j: number = segments.length - 1; j >= 0; --j) {
      const test: RegExp | null = tests[j]!;
      reach[i]![j] =
        test === null
          ? reach[i]![j + 1]! || (i < names.length && reach[i + 1]![j]!)
          : i < names.length && test.test(names[i]!) && reach[i + 1]![j + 1]!;
    }
  return reach[0]![0]!;
}

describe("prepareInspectionPathMatcher", (): void => {
  test("matches multi-segment globs identically to the 2D table across repeated calls", (): void => {
    const patterns: readonly string[] = [
      "actor/hand",
      "actor/**/finger*",
      "**/arm/*/tip",
      "a/**/b/**/c",
      "scene/*/**",
    ];
    const paths: readonly string[] = [
      "",
      "actor",
      "actor/hand",
      "actor/hand/thumb",
      "actor/arm/hand/finger1",
      "actor/arm/hand/finger2/nail",
      "root/arm/left/tip",
      "root/arm/left/middle/tip",
      "a/x/y/b/z/c/tail",
      "a/b/d",
      "scene/prop/mesh",
    ];
    for (const pattern of patterns) {
      const matcher = prepareInspectionPathMatcher(pattern);
      for (let pass: number = 0; pass < 3; ++pass) {
        for (const path of paths)
          assert.equal(
            matcher(path),
            referenceMatch(pattern, path),
            `pattern=${pattern} path=${path} pass=${pass}`,
          );
      }
    }
  });

  test("handles exact, descendant and single-segment patterns", (): void => {
    const exact = prepareInspectionPathMatcher("!actor/head");
    assert.equal(exact("actor/head"), true);
    assert.equal(exact("actor/head/eye"), false);

    const subtree = prepareInspectionPathMatcher("!actor/head/**");
    assert.equal(subtree("actor/head"), true);
    assert.equal(subtree("actor/head/eye"), true);
    assert.equal(subtree("actor/headband"), false);

    const single = prepareInspectionPathMatcher("hand*");
    assert.equal(single("actor/handLeft/palm"), true);
    assert.equal(single("actor/foot"), false);
  });
});
