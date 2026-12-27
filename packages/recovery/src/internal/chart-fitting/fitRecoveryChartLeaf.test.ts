import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  AutoMovieVector3Tuple,
} from "@automovie/interface";
import type { IAutoMovieRecoveryChartLeafFit } from "../contracts";

import { fitRecoveryBezierPolyline } from "../polyline-fitting/fitRecoveryBezierPolyline";
import { requireRecoveryValue } from "../test/requireRecoveryValue";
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
      requireRecoveryValue(fitRecoveryBezierPolyline({
        name: `square.boundary.${k}`,
        pointsMm: side.map((id: number): AutoMovieVector3Tuple => verticesMm[id]),
        closed: false,
        corners: [],
        toleranceMm: 1e-4,
        maxSpans: 4,
        parameterization: "chord",
      }))),
    knots: [[0, 1], [0, 1], [0, 1], [0, 1]],
    toleranceMm: 1e-4,
    maxPatches: 9,
    maxIterations: 1000,
    maxObservationRows: 250_000,
    maxRefinements: 0,
  };

  test("reproduces the plane with a qualified collar of four patches and its exact area", (): void => {
    const result = fitRecoveryChartLeaf(input);
    assert.ok(result.success);
    const fitted = result.value;
    assert.ok(fitted.qualified, fitted.joint.diagnostics.join("\n"));
    assert.equal(fitted.patches.length, 4);
    // A bicubic surface reproduces an affine map exactly: every control stays on z = 0.
    for (const control of fitted.controlsMm) assert.ok(Math.abs(control[2]) <= 1e-9);
    assert.equal(fitted.areaObservation.sourceAreaMm2, 10_000);
    assert.ok(fitted.joint.maximumMm <= input.toleranceMm);
    assert.equal(fitted.refinement.rounds, 0);
  });

  test("refuses a collar larger than the patch budget", (): void => {
    const result = fitRecoveryChartLeaf({ ...input, maxPatches: 3 });
    assert.ok(!result.success);
    assert.equal(result.value, null);
    assert.equal(result.errors[0]?.path, "$input.maxPatches");
    assert.match(result.errors[0]!.reason, /exceeds maxLeaves/u);
  });

  test("rests the cells whose data determine no more controls and names them", (): void => {
    // The data reach 60 mm of the 100 mm square and fold at 55 mm. Halved cells
    // beyond 75 mm would hold no observation at all.
    const count: number = 12;
    const line: number[] = Array.from({ length: count + 1 }, (_, i) => i);
    const id = (i: number, j: number): number => j * (count + 1) + i;
    const place = (i: number, j: number): [number, number] => [(60 * i) / count, (100 * j) / count];
    const result = fitRecoveryChartLeaf({
      ...input,
      verticesMm: line.flatMap((j) => line.map((i): AutoMovieVector3Tuple => {
        const [x, y] = place(i, j);
        return [x, y, Math.max(0, x - 55) * Math.sin((Math.PI * y) / 100)];
      })),
      parameters: line.flatMap((j) => line.map((i) => place(i, j).map((x) => x / 100))),
      triangles: line.slice(1).flatMap((j) => line.slice(1).flatMap((i): [number, number, number][] => [
        [id(i - 1, j - 1), id(i, j - 1), id(i, j)],
        [id(i - 1, j - 1), id(i, j), id(i - 1, j)],
      ])),
      toleranceMm: 0.2,
      maxPatches: 200,
      maxIterations: 20_000,
      maxObservationRows: undefined,
      maxRefinements: undefined,
    });
    assert.ok(result.success);
    const { joint, refinement, qualified } = result.value;
    assert.equal(qualified, false);
    assert.equal(joint.observationRank, joint.unknownControls);
    assert.deepEqual(
      refinement.unresolved.map(({ leaf, reason }) => [leaf, reason]).sort(),
      [["corner.bottom-right", "observations"], ["corner.top-right", "observations"]],
    );
  });

  test("retains a point fit and the observed area when the quadrature budget refuses", (): void => {
    const result = fitRecoveryChartLeaf({ ...input, maxObservationRows: 49 });
    assert.ok(!result.success && result.value !== null);
    assert.equal(result.value.qualified, false);
    assert.equal(result.value.areaObservation.qualified, false);
    assert.ok((result.value.areaObservation.integratedAreaMm2 ?? 0) > 0);
    assert.equal(result.errors[0]?.path, "$input.maxObservations");
    assert.equal(result.value.areaObservation.findings?.[0], result.errors[0]);
  });
});
