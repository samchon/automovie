import { nclose, ulps } from "@automovie/config";
import type {
  AutoMovieVector3Tuple,
} from "@automovie/interface";
import type { IAutoMovieRecoveryRegisteredInput } from "../contracts";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { prepareRecoveryMeshInput } from "./prepareRecoveryMeshInput";

describe("prepareRecoveryMeshInput", (): void => {
  const metres: AutoMovieVector3Tuple[] = [[0, 0, 0], [0.254, 0, 0], [0, 0.508, 0], [0, 0, -1.27]];
  function input(metresPerUnit: number, vertices: AutoMovieVector3Tuple[]): IAutoMovieRecoveryRegisteredInput {
    return {
      vertices,
      triangles: [[0, 2, 1], [0, 1, 3], [1, 2, 3], [2, 0, 3]],
      registration: {
        metresPerUnit, frame: "table", handedness: "right-handed",
        componentPolicy: "all-evaluated", evaluatedPose: "rest", uncertainty: [],
        sourceToRegistered: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1],
      },
      policy: {
        axis: [0, 1, 0], reference: [1, 0, 0], stepMm: 3, toleranceMm: 0.25,
        chordToleranceMm: 0.1, maxSections: 64, maxSpans: 16,
        exactCoordinateAliases: false, sourceOrientationSign: 1, cornerDegrees: 45,
      },
    };
  }

  test("observes one mesh in millimetres, whatever unit states it", (): void => {
    for (const [unit, vertices] of [
      [0.001, [[0, 0, 0], [254, 0, 0], [0, 508, 0], [0, 0, -1270]]],
      [0.0254, [[0, 0, 0], [10, 0, 0], [0, 20, 0], [0, 0, -50]]],
      [1, metres],
    ] as [number, AutoMovieVector3Tuple[]][]) {
      const prepared = prepareRecoveryMeshInput(input(unit, vertices));
      assert.ok(prepared.success && prepared.type === "complete");
      assert.equal(prepared.value.registration.metresPerUnit, unit);
      for (const [index, point] of prepared.value.observation.verticesMm.entries()) {
        const expected: number[] = metres[index]!.map((value: number): number => value * 1000);
        for (const axis of [0, 1, 2] as const)
          assert.ok(nclose(point[axis], expected[axis]!, ulps(1270, 2)), `${unit}: ${point}`);
      }
    }
  });

  test("reads a unit without a length as millimetres and tells it", (): void => {
    for (const unit of [0, -1, Infinity]) {
      const prepared = prepareRecoveryMeshInput(input(unit, metres));
      assert.ok(prepared.value);
      assert.deepEqual(prepared.value.observation.verticesMm, metres);
      assert.ok(!prepared.success);
      assert.deepEqual(
        prepared.errors.map(({ path, value }): unknown[] => [path, value]),
        [["$input.registration.metresPerUnit", unit]],
      );
    }
  });
});
