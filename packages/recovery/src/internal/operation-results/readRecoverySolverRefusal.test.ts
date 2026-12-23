import { AutoMovieGeometryMath, AutoMovieGeometryMatrix3 } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { RecoverySolverRefusal } from "./RecoverySolverRefusal";
import { readRecoverySolverRefusal } from "./readRecoverySolverRefusal";

describe("readRecoverySolverRefusal", (): void => {
  test("keeps the refusal of a recovery kernel", (): void => {
    const refusal: RecoverySolverRefusal = new RecoverySolverRefusal("singular", "no span");
    assert.equal(readRecoverySolverRefusal(refusal), refusal);
  });

  test("reads the stops of the matrix operations", (): void => {
    const huge: number = Number.MAX_VALUE;
    const cases: readonly [() => unknown, RecoverySolverRefusal["termination"]][] = [
      [() => AutoMovieGeometryMatrix3.apply([huge, huge, 0, 0, 1, 0, 0, 0, 1], [1, 1, 1]), "nonfinite"],
      [
        () => AutoMovieGeometryMath.decomposeSingularMatrix([[1, 1], [0, 1]], {
          maxEntries: 4, maxSweeps: 1, orthogonalityTolerance: 1e-12,
        }),
        "exhausted",
      ],
      [
        () => AutoMovieGeometryMath.decomposeSingularMatrix([[1, 1], [0, 1]], {
          maxEntries: 1, maxSweeps: 30, orthogonalityTolerance: 1e-12,
        }),
        "exhausted",
      ],
    ];
    for (const [run, termination] of cases) {
      const error: unknown = capture(run);
      const refusal: RecoverySolverRefusal | null = readRecoverySolverRefusal(error);
      assert.equal(refusal?.termination, termination);
      assert.equal(refusal?.cause, error);
    }
  });

  test("leaves broken contracts, programming errors and callback failures to the caller", (): void => {
    for (const error of [
      new Error("camera-map: identity first-camera gauge required"),
      new Error("matrix3: product is not representable, said a callback"),
      new TypeError("matrix3: product is not representable"),
      "matrix3: product is not representable",
      null,
    ])
      assert.equal(readRecoverySolverRefusal(error), null);
  });
});

function capture(run: () => unknown): unknown {
  try {
    run();
  } catch (error: unknown) {
    return error;
  }
  return null;
}
