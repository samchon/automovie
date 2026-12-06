import type { IAutoMovieRecoveryAtlasObservationInput } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { computeRecoveryAtlasObservationNormals } from "./computeRecoveryAtlasObservationNormals";

describe("computeRecoveryAtlasObservationNormals", (): void => {
  const input: IAutoMovieRecoveryAtlasObservationInput = {
    verticesMm: [[0, 0, 0], [0, 4, 0], [4, 0, 0], [0, 0, 4]],
    triangles: [[0, 2, 1], [0, 1, 3], [0, 1, 2]],
    axis: [0, 1, 0],
    levelsMm: [0, 4],
    exactCoordinateAliases: false,
    toleranceMm: 0.01,
    maxSpans: 16,
    cornerDegrees: 45,
    maxPatchesPerChart: 64,
    maxIterations: 1000,
    maxIntervals: 8,
    maxCharts: 8,
    topologyDomain: "hinge",
    tessellation: { toleranceMm: 0.01, maxCells: 256, maxVertices: 4096 },
  };

  test("returns each face's unnormalized cross product in original order and winding", (): void => {
    // (b-a)x(c-a): legs of 4 mm give twice the 8 mm^2 area along each normal.
    assert.deepEqual(computeRecoveryAtlasObservationNormals(input), [
      [0, 0, 16],
      [16, 0, 0],
      [0, 0, -16],
    ]);
  });
});
