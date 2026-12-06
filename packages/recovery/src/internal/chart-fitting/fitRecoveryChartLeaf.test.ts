import type { AutoMovieVector3Tuple, IAutoMovieRecoveryChartLeafFit } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { fitRecoveryBezierPolyline } from "../polyline-fitting/fitRecoveryBezierPolyline";
import { fitRecoveryChartLeaf } from "./fitRecoveryChartLeaf";

describe("fitRecoveryChartLeaf", (): void => {
  // A planar 100 mm square fanned about its centre, with its harmonic unit-square map.
  const verticesMm: AutoMovieVector3Tuple[] = [[0, 0, 0], [100, 0, 0], [100, 100, 0], [0, 100, 0], [50, 50, 0]];
  const sides: number[][] = [[0, 1], [1, 2], [3, 2], [0, 3]];
  const input: IAutoMovieRecoveryChartLeafFit.IInput = {
    name: "square",
    verticesMm,
    triangles: [[0, 1, 4], [1, 2, 4], [2, 3, 4], [3, 0, 4]],
    parameters: [[0, 0], [1, 0], [1, 1], [0, 1], [0.5, 0.5]],
    curves: sides.map((side: number[], k: number) =>
      fitRecoveryBezierPolyline({
        name: `square.boundary.${k}`,
        pointsMm: side.map((id: number): AutoMovieVector3Tuple => verticesMm[id]),
        closed: false,
        corners: [],
        toleranceMm: 1e-4,
        maxSpans: 4,
        parameterization: "chord",
      })),
    knots: [[0, 1], [0, 1], [0, 1], [0, 1]],
    toleranceMm: 1e-4,
    maxPatches: 9,
    maxIterations: 1000,
    maxObservationRows: 250_000,
    maxRefinements: 0,
  };

  test("reproduces the plane with a qualified collar of nine patches and its exact area", (): void => {
    const fitted = fitRecoveryChartLeaf(input);
    assert.ok(fitted.qualified, fitted.joint.diagnostics.join("\n"));
    assert.equal(fitted.patches.length, 9);
    // A bicubic surface reproduces an affine map exactly: every control stays on z = 0.
    for (const control of fitted.controlsMm) assert.ok(Math.abs(control[2]) <= 1e-9);
    assert.equal(fitted.areaObservation.sourceAreaMm2, 10_000);
    assert.ok(fitted.joint.maximumMm <= input.toleranceMm);
    assert.equal(fitted.refinement.rounds, 0);
  });

  test("refuses a collar larger than the patch budget", (): void => {
    assert.throws(() => fitRecoveryChartLeaf({ ...input, maxPatches: 8 }), /exceeds maxLeaves/u);
  });
});
