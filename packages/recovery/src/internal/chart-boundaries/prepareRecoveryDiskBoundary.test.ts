import type { IAutoMovieRecoveryDiskChart } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareRecoveryDiskBoundary } from "./prepareRecoveryDiskBoundary";

describe("prepareRecoveryDiskBoundary", (): void => {
  const disk: IAutoMovieRecoveryDiskChart.IInput = {
    verticesMm: [[0, 0, 0], [4, 0, 0], [4, 4, 0], [0, 4, 0]],
    triangles: [[0, 1, 2], [0, 2, 3]],
    vertexKeys: ["a", "b", "c", "d"],
    boundaryCycle: [0, 1, 2, 3],
    cornerDegrees: 45,
  };
  function fail(reason: string): never {
    throw new Error(reason);
  }

  test("measures the square's perimeter in four equal quarters with four right-angle features", (): void => {
    const boundary = prepareRecoveryDiskBoundary(disk, fail);
    assert.equal(boundary.perimeterMm, 16);
    assert.equal(boundary.quarterMm, 4);
    assert.equal(boundary.features.length, 4);
    assert.deepEqual([...boundary.cycle].sort(), [0, 1, 2, 3]);
    // Exact integer edge units partition the total.
    assert.equal(boundary.units.reduce((sum: bigint, unit: bigint): bigint => sum + unit, 0n), boundary.total);
  });

  test("calls the failure handler for a collapsed boundary edge", (): void => {
    assert.throws(
      () => prepareRecoveryDiskBoundary({ ...disk, verticesMm: [[0, 0, 0], [0, 0, 0], [4, 4, 0], [0, 4, 0]] }, fail),
      /collapsed or unrepresentable/u,
    );
  });
});
