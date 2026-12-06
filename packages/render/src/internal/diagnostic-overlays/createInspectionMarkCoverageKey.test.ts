import type { IAutoMovieInspectionDiagnostics as Diagnostics } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createInspectionMarkCoverageKey } from "./createInspectionMarkCoverageKey";

describe("createInspectionMarkCoverageKey", (): void => {
  test("keys a coverage row by its check and key", (): void => {
    assert.equal(createInspectionMarkCoverageKey({ check: "collision", key: "a|b" }), '["collision","a|b"]');
  });

  test("keeps rows apart whose joined text would coincide", (): void => {
    assert.notEqual(
      createInspectionMarkCoverageKey({ check: "a,b", key: "c" }),
      createInspectionMarkCoverageKey({ check: "a", key: "b,c" }),
    );
  });

  test("keeps separators, quotes and control characters within their own field", (): void => {
    // Each pair moves one character across the field boundary of another.
    const pairs: readonly (readonly [string, string])[] = [
      ["a,b", "c"],
      ["a", "b,c"],
      ["a:b", "c"],
      ["a", "b:c"],
      ['a"', "b"],
      ["a", '"b'],
      ["a\u0000", "b"],
      ["a", "\u0000b"],
      ["", "ab"],
      ["ab", ""],
    ];
    const keys: Set<string> = new Set(
      pairs.map(([check, key]): string => createInspectionMarkCoverageKey({ check, key })),
    );
    assert.equal(keys.size, pairs.length);
  });

  test("gives a checked obligation and its finding one identity", (): void => {
    const coverage: Diagnostics.ICoverage = { check: "contact", key: "hand/left+cup", required: true, success: true };
    const finding: Diagnostics.IFinding = {
      check: "contact",
      key: "hand/left+cup",
      code: "scene.contact",
      paths: ["hand/left", "cup"],
      category: "error",
      confidence: "confirmed",
      message: "The hand misses the cup.",
      witness: { rank: 1 },
    };
    assert.equal(createInspectionMarkCoverageKey(coverage), createInspectionMarkCoverageKey(finding));
  });
});
