import type { IAutoMovieRecoveryInput } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createRecoveryObservationPolicy } from "./createRecoveryObservationPolicy";

describe("createRecoveryObservationPolicy", (): void => {
  test("preserves observation controls without carrying mesh storage", (): void => {
    const input: IAutoMovieRecoveryInput = {
      verticesMm: [[0, 0, 0]],
      triangles: [[0, 0, 0]],
      axis: [0, 0, 1],
      reference: [1, 0, 0],
      stepMm: 2,
      toleranceMm: 0.1,
      chordToleranceMm: 0.05,
      maxSections: 8,
      maxSpans: 16,
      exactCoordinateAliases: true,
      sourceOrientationSign: -1,
      cornerDegrees: 30,
      criticalPolicy: "boundary-regular-path-v1",
    };
    const {
      verticesMm: _vertices,
      triangles: _triangles,
      ...policy
    }: IAutoMovieRecoveryInput = input;
    assert.deepStrictEqual(
      createRecoveryObservationPolicy(input),
      policy,
      "with a critical policy",
    );
    const { criticalPolicy: _critical, ...plain }: IAutoMovieRecoveryInput =
      input;
    const {
      criticalPolicy: _policy,
      ...plainPolicy
    }: ReturnType<typeof createRecoveryObservationPolicy> = policy;
    assert.deepStrictEqual(
      createRecoveryObservationPolicy(plain),
      plainPolicy,
      "without one",
    );
  });
});
