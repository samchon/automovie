import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { AutoMovieRenderInspectionPath } from "../../scene/inspection/AutoMovieRenderInspectionPath";

import { readInspectionSelection } from "./readInspectionSelection";
import { selectInspectionPath } from "./selectInspectionPath";

describe("readInspectionSelection", (): void => {
  test("reads back every selection of one path", (): void => {
    for (const path of ["", "hero", "stage/pipe*2", "bolt, left", "50%/a=b"])
      for (const descendants of [false, true])
        assert.deepEqual(
          readInspectionSelection(selectInspectionPath(path, descendants)),
          { path, descendants },
        );
  });

  test("reads a pattern without the mark only when it names one path", (): void => {
    const cases: [string, AutoMovieRenderInspectionPath.ISelection | null][] = [
      ["hero/**", { path: "hero", descendants: true }],
      ["hero/torso", { path: "hero/torso", descendants: true }],
      ["hero", null],
      ["*", null],
      ["**/torso", null],
      ["hero/*", null],
      ["hero/*/hand", null],
    ];
    for (const [pattern, expected] of cases)
      assert.deepEqual(readInspectionSelection(pattern), expected, pattern);
  });
});
