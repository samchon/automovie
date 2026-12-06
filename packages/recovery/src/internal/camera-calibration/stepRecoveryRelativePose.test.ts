import type { IAutoMovieRecoveryMapPose } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { stepRecoveryRelativePose } from "./stepRecoveryRelativePose";

describe("stepRecoveryRelativePose", (): void => {
  const seed: IAutoMovieRecoveryMapPose = {
    rotation: [1, 0, 0, 0, 1, 0, 0, 0, 1], translation: [1, 0, 0],
  };
  const tangent: [number, number, number][] = [[0, 1, 0], [0, 0, 1]];

  test("retracts two translation coordinates to a unit relative baseline", (): void => {
    // Vector [1, 2, 2] has length three.
    assert.deepEqual(stepRecoveryRelativePose(seed, tangent, [0, 0, 0, 2, 2]).translation, [1 / 3, 2 / 3, 2 / 3]);
    assert.deepEqual(seed.translation, [1, 0, 0]);
  });

  test("refuses a step without two tangent directions", (): void => {
    assert.throws(() => stepRecoveryRelativePose(seed, [], [0, 0, 0, 2, 2]), /five-coordinate step/u);
  });

  test("applies a left rotation and renormalizes relative translation", (): void => {
    const rotation: number[] = [1, 0, 0, 0, 1, 0, 0, 0, 1];
    const basis: [number, number, number][] = [[1, 0, 0], [0, 1, 0]];
    const stepped: IAutoMovieRecoveryMapPose = stepRecoveryRelativePose({ rotation, translation: [0, 0, 1] }, basis, [0, 0, Math.PI / 2, 3, 4]);
    const turn: number[] = [0, -1, 0, 1, 0, 0, 0, 0, 1];
    // The retracted translation (3, 4, 1) has length √26.
    const norm: number = Math.sqrt(26);
    const place: number[] = [3 / norm, 4 / norm, 1 / norm];
    assert.ok(stepped.rotation.every((value: number, at: number): boolean => Math.abs(value - turn[at]!) <= 1e-12), "a quarter turn about z");
    assert.ok(stepped.translation.every((value: number, at: number): boolean => Math.abs(value - place[at]!) <= 1e-12), "renormalized");
  });

  test("refuses a four-coordinate step and a cancelled translation", (): void => {
    const rotation: number[] = [1, 0, 0, 0, 1, 0, 0, 0, 1];
    assert.throws(() => stepRecoveryRelativePose({ rotation, translation: [0, 0, 1] }, [[1, 0, 0], [0, 1, 0]], [0, 0, 1, 0]));
    assert.throws(() =>
      stepRecoveryRelativePose({ rotation, translation: [1, 0, 0] }, [[-1, 0, 0], [0, 1, 0]], [0, 0, Math.PI / 2, 1, 0]),
    );
  });

  test("keeps the unit diagonal of equal maximal tangent components", (): void => {
    const rotation: number[] = [1, 0, 0, 0, 1, 0, 0, 0, 1];
    const large: IAutoMovieRecoveryMapPose = stepRecoveryRelativePose(
      { rotation, translation: [0, 0, 1] },
      [[1, 0, 0], [0, 1, 0]],
      [0, 0, 0, Number.MAX_VALUE, Number.MAX_VALUE],
    );
    assert.ok(Math.abs(large.translation[0]! - Math.SQRT1_2) <= 1e-15);
    assert.ok(Math.abs(large.translation[1]! - Math.SQRT1_2) <= 1e-15);
    assert.ok(Math.abs(Math.hypot(...large.translation) - 1) <= 1e-15);
  });
});
