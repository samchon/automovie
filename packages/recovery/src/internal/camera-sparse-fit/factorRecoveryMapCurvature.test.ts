import type { IAutoMovieRecoveryMapCurvatureBlocks, IAutoMovieRecoveryMapCurvatureFit } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { factorRecoveryMapCurvature } from "./factorRecoveryMapCurvature";

describe("factorRecoveryMapCurvature", (): void => {
  /** One camera column, then one landmark; each point row carries its camera coupling last. */
  function blocks(camera: number, point: [number, number, number], coupling: number): IAutoMovieRecoveryMapCurvatureBlocks {
    return {
      camera: [[camera]],
      points: [
        [
          [point[0], 0, 0, coupling],
          [0, point[1], 0, 0],
          [0, 0, point[2], 0],
        ],
      ],
    };
  }
  function rows(fit: IAutoMovieRecoveryMapCurvatureFit): NonNullable<IAutoMovieRecoveryMapCurvatureFit["rows"]> {
    assert.ok(fit.rows !== null && fit.rows !== undefined, `${fit.reason}`);
    return fit.rows;
  }
  function squared(fit: IAutoMovieRecoveryMapCurvatureFit): number {
    return rows(fit)[0].values.reduce((sum: number, value: number): number => sum + value ** 2, 0);
  }

  test("whitens a physical covector by its column scales and the scaled curvature", (): void => {
    // The covector divided by its scales is (1, 1, 1, 1): length 2 in the unit
    // curvature and 1 in four times the unit curvature.
    const row = { indices: [0, 1, 2, 3], values: [5, 2, 3, 4], offset: 7 };
    const cases: [number, number][] = [
      [1, 2],
      [4, 1],
    ];
    for (const [diagonal, length] of cases) {
      const fit: IAutoMovieRecoveryMapCurvatureFit = factorRecoveryMapCurvature(
        blocks(diagonal, [diagonal, diagonal, diagonal], 0),
        [5],
        [[2, 3, 4]],
        [row],
      );
      assert.deepEqual([fit.reason, rows(fit)[0].indices, rows(fit)[0].offset], [null, [0, 1, 2, 3], 7]);
      assert.ok(Math.abs(Math.sqrt(squared(fit)) - length) <= 8 * Number.EPSILON, `curvature ${diagonal}`);
    }
  });

  test("reproduces the inverse quadratic form of a coupled camera and point", (): void => {
    // H = [[26, 2], [2, 4]] on (camera, x) with y and z at 9 and 16. The camera
    // entry of H^-1 is 1 / (26 - 4 / 4) and the x entry is 1 / (4 - 4 / 26).
    const camera: IAutoMovieRecoveryMapCurvatureFit = factorRecoveryMapCurvature(blocks(26, [4, 9, 16], 2), [1], [[1, 1, 1]], [
      { indices: [0], values: [1], offset: 0 },
    ]);
    assert.ok(Math.abs(squared(camera) - 1 / 25) <= 16 * Number.EPSILON, `${squared(camera)}`);
    const point: IAutoMovieRecoveryMapCurvatureFit = factorRecoveryMapCurvature(blocks(26, [4, 9, 16], 2), [1], [[1, 1, 1]], [
      { indices: [1], values: [1], offset: 0 },
    ]);
    assert.ok(Math.abs(squared(point) - 26 / 100) <= 16 * Number.EPSILON, `${squared(point)}`);
  });

  test("names the first nonpositive pivot without a metric", (): void => {
    assert.deepEqual(factorRecoveryMapCurvature(blocks(1, [0, 1, 1], 0), [1], [[1, 1, 1]], []), {
      metric: null,
      rows: null,
      reason: "point-pivot",
    });
    // The coupling 2 against the point pivot 4 removes the whole camera pivot 1.
    assert.deepEqual(factorRecoveryMapCurvature(blocks(1, [4, 1, 1], 2), [1], [[1, 1, 1]], []), {
      metric: null,
      rows: null,
      reason: "camera-pivot",
    });
  });

  test("refuses blocks that do not match the scale arrowhead", (): void => {
    const wide: IAutoMovieRecoveryMapCurvatureBlocks = { ...blocks(1, [1, 1, 1], 0), camera: [[1, 0]] };
    assert.throws(() => factorRecoveryMapCurvature(wide, [1], [[1, 1, 1]], []), /matching owned arrowhead shapes required/u);
    assert.throws(() => factorRecoveryMapCurvature(blocks(1, [1, 1, 1], 0), [1], [], []), /matching owned arrowhead shapes required/u);
  });
});
