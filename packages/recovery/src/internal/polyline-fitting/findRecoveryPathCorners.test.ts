import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { findRecoveryPathCorners } from "./findRecoveryPathCorners";

describe("findRecoveryPathCorners", (): void => {
  const square: AutoMovieVector3Tuple[] = [[0, 0, 0], [2, 0, 0], [4, 0, 0], [4, 4, 0], [0, 4, 0]];

  test("finds the inner corners of an open path and all corners of a closed one", (): void => {
    assert.deepEqual(findRecoveryPathCorners(square, false, 89), { corners: [2, 3], unresolved: [] });
    assert.deepEqual(findRecoveryPathCorners(square, true, 89), { corners: [0, 2, 3, 4], unresolved: [] });
    assert.deepEqual(findRecoveryPathCorners(square, true, 91), { corners: [], unresolved: [] });
  });

  test("lists the points beside a step without a usable length", (): void => {
    const repeated: AutoMovieVector3Tuple[] = [[0, 0, 0], [1, 0, 0], [1, 0, 0], [1, 5, 0]];
    assert.deepEqual(findRecoveryPathCorners(repeated, false, 30), { corners: [], unresolved: [1, 2] });
    const far: AutoMovieVector3Tuple[] = [[0, 0, 0], [1e200, 0, 0], [1e200, 1e200, 0]];
    assert.deepEqual(findRecoveryPathCorners(far, false, 30), { corners: [], unresolved: [1] });
  });
});
