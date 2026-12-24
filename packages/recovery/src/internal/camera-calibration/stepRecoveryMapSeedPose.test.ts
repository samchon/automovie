import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieRecoveryMapPose } from "@automovie/interface";

import { stepRecoveryMapSeedPose } from "./stepRecoveryMapSeedPose";

describe("stepRecoveryMapSeedPose", (): void => {
  const seed: IAutoMovieRecoveryMapPose = {
    rotation: [1, 0, 0, 0, 1, 0, 0, 0, 1], translation: [1, 0, 0],
  };
  const tangent: [number, number, number][] = [[0, 1, 0], [0, 0, 1]];
  const step: number[] = [0, 0, 0, 2, 2];

  test("retracts two translation coordinates to a unit seed baseline", (): void => {
    // Vector [1, 2, 2] has length three.
    const expected: number[] = [1 / 3, 2 / 3, 2 / 3];
    const map: IAutoMovieRecoveryMapPose = stepRecoveryMapSeedPose(seed, tangent, step);
    assert.ok(map.translation.every((value, at) => Math.abs(value - expected[at]!) <= 1e-14));
    assert.deepEqual(seed.translation, [1, 0, 0]);
  });

  test("preserves the seed radius while updating its unit pose chart", (): void => {
    const pose: IAutoMovieRecoveryMapPose = { rotation: [1, 0, 0, 0, 1, 0, 0, 0, 1], translation: [0, 0, 1] };
    const stepped: IAutoMovieRecoveryMapPose = stepRecoveryMapSeedPose(pose, [[1, 0, 0], [0, 1, 0]], [0, 0, Math.PI / 2, 3, 4]);
    // The retracted translation (3, 4, 1) has length √26.
    const norm: number = Math.sqrt(26);
    const place: number[] = [3 / norm, 4 / norm, 1 / norm];
    assert.ok(stepped.translation.every((value: number, at: number): boolean => Math.abs(value - place[at]!) <= 1e-12), "the unit translation");
    assert.ok(Math.abs(stepped.rotation[1]! + 1) <= 1e-12 && Math.abs(stepped.rotation[3]! - 1) <= 1e-12, "the quarter turn");
  });

  test("keeps the length of any baseline and refuses the zero one", (): void => {
    // The moved direction is (2, 2, 2), so each coordinate is 2 / sqrt(3).
    const { translation }: IAutoMovieRecoveryMapPose = stepRecoveryMapSeedPose({ ...seed, translation: [2, 0, 0] }, tangent, step);
    assert.ok(translation.every((value: number): boolean => Math.abs(value - 2 / Math.sqrt(3)) <= 1e-14), translation.join());
    assert.throws(
      () => stepRecoveryMapSeedPose({ ...seed, translation: [0, 0, 0] }, tangent, step),
      { termination: "singular" },
    );
  });
});
